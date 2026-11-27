-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Safe to re-run.

-- ---------- Tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 30),
  created_at timestamptz not null default now()
);

-- Event codes live ONLY here. Clients can never read this table.
create table if not exists public.events (
  id serial primary key,
  title text not null,
  code text not null unique,
  points int not null check (points > 0),
  active boolean not null default true
);

create table if not exists public.claims (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id int not null references public.events(id) on delete cascade,
  points int not null,                      -- copied at claim time
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)           -- this is the "scan once" rule
);

create table if not exists public.prizes (
  id serial primary key,
  icon text not null default '🎁',
  name_en text not null,
  name_tr text not null,
  cost int not null check (cost > 0),
  active boolean not null default true
);

create table if not exists public.redemptions (
  id serial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  prize_id int not null references public.prizes(id),
  cost int not null,
  fulfilled boolean not null default false, -- tick this when you hand over the prize
  created_at timestamptz not null default now()
);

create table if not exists public.claim_attempts (   -- failed code guesses, for throttling
  user_id uuid not null,
  created_at timestamptz not null default now()
);

create table if not exists public.join_requests (
  id serial primary key,
  name text not null check (char_length(name) between 1 and 80),
  grade text check (char_length(grade) <= 40),
  department text check (char_length(department) <= 80),
  email text not null check (char_length(email) between 3 and 120),
  favorite text check (char_length(favorite) <= 120),
  why text check (char_length(why) <= 1000),
  created_at timestamptz not null default now()
);

-- ---------- Row level security ----------
alter table public.profiles       enable row level security;
alter table public.events         enable row level security;
alter table public.claims         enable row level security;
alter table public.prizes         enable row level security;
alter table public.redemptions    enable row level security;
alter table public.claim_attempts enable row level security;
alter table public.join_requests  enable row level security;

drop policy if exists "own profile read"   on public.profiles;
drop policy if exists "own profile update" on public.profiles;
drop policy if exists "own claims read"    on public.claims;
drop policy if exists "prizes are public"  on public.prizes;
drop policy if exists "own redemptions"    on public.redemptions;
drop policy if exists "anyone can apply"   on public.join_requests;

create policy "own profile read"   on public.profiles for select using (id = auth.uid());
create policy "own profile update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "own claims read"    on public.claims for select using (user_id = auth.uid());
create policy "prizes are public"  on public.prizes for select using (active);
create policy "own redemptions"    on public.redemptions for select using (user_id = auth.uid());
create policy "anyone can apply"   on public.join_requests for insert to anon, authenticated with check (true);
-- events, claim_attempts: no policies = no client access. Points can only change via the functions below.

-- Newer Supabase projects grant nothing by default; the policies above still filter rows.
grant select         on public.prizes        to anon, authenticated;
grant select, update on public.profiles      to authenticated;
grant select         on public.claims        to authenticated;
grant select         on public.redemptions   to authenticated;
grant insert         on public.join_requests to anon, authenticated;
grant usage on sequence public.join_requests_id_seq to anon, authenticated;

-- ---------- Create a profile when someone signs up ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1)), 30));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- School emails only ----------
create or replace function public.school_email_only() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email is null or lower(new.email) !~ '^[^@[:space:]]+@st\.atlas\.edu\.tr$' then
    raise exception 'Only @st.atlas.edu.tr emails can sign up';
  end if;
  return new;
end $$;

drop trigger if exists school_email_only on auth.users;
create trigger school_email_only before insert or update of email on auth.users
  for each row execute function public.school_email_only();

-- ---------- Officer password reset ----------
-- Run in the SQL Editor:  select public.admin_set_password('2023001234', 'temporary-pass');
-- Then tell the member to log in and use "Change password".
create or replace function public.admin_set_password(p_student text, p_password text) returns text
language plpgsql security definer set search_path = public, extensions as $$
begin
  if char_length(p_password) < 8 then return 'password must be 8+ characters'; end if;
  update auth.users
     set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now()
   where email = lower(trim(p_student)) || '@st.atlas.edu.tr';
  if not found then return 'no account for that student number'; end if;
  return 'ok';
end $$;
revoke all on function public.admin_set_password(text, text) from public, anon, authenticated;

-- ---------- Points ----------
create or replace function public.my_points() returns int
language sql stable security invoker set search_path = public as $$
  select coalesce((select sum(points) from claims      where user_id = auth.uid()), 0)
       - coalesce((select sum(cost)   from redemptions where user_id = auth.uid()), 0);
$$;

create or replace function public.claim_code(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  ev events%rowtype;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;

  if (select count(*) from claim_attempts
      where user_id = uid and created_at > now() - interval '10 minutes') >= 8 then
    return jsonb_build_object('ok', false, 'reason', 'throttled');
  end if;

  select * into ev from events where upper(code) = upper(trim(p_code)) and active;
  if not found then
    insert into claim_attempts (user_id) values (uid);
    return jsonb_build_object('ok', false, 'reason', 'bad_code');
  end if;

  insert into claims (user_id, event_id, points) values (uid, ev.id, ev.points)
  on conflict do nothing;
  if not found then return jsonb_build_object('ok', false, 'reason', 'used'); end if;

  return jsonb_build_object('ok', true, 'points', ev.points);
end $$;

create or replace function public.redeem_prize(p_prize_id int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  pr prizes%rowtype;
  bal int;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  perform 1 from profiles where id = uid for update;   -- serialize this user's redemptions
  select * into pr from prizes where id = p_prize_id and active;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_prize'); end if;

  select coalesce((select sum(points) from claims where user_id = uid), 0)
       - coalesce((select sum(cost) from redemptions where user_id = uid), 0) into bal;
  if bal < pr.cost then return jsonb_build_object('ok', false, 'reason', 'poor'); end if;

  insert into redemptions (user_id, prize_id, cost) values (uid, pr.id, pr.cost);
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.claim_code(text), public.redeem_prize(int) from public, anon;
grant execute on function public.claim_code(text), public.redeem_prize(int), public.my_points() to authenticated;

-- ---------- Starting events ----------
-- Each gets a random code, so none is written in this public file.
-- See or change the codes in Table Editor > events.
insert into public.events (title, code, points)
select v.title, upper(substr(md5(random()::text), 1, 8)), v.points
from (values
  ('Kickoff Party',          10),
  ('Manga Drawing Workshop', 15),
  ('Anime Watch Night',      10),
  ('Manhwa vs Manga Debate', 20)
) as v(title, points)
where not exists (select 1 from public.events e where e.title = v.title);
