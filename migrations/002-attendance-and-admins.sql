-- Migration 002 (run ONCE on the existing comicatlas project):
-- event codes -> attendance entered by admins; admin accounts; public member count.
-- Paste the whole file into SQL Editor > New query > Run.

-- 1. Remove the event-code system and the 4 sample events
drop function if exists public.claim_code(text);
drop table if exists public.claims, public.claim_attempts cascade;
drop table if exists public.events cascade;

-- 2. Give every account a student number and an admin flag
alter table public.profiles add column if not exists student_no text;
alter table public.profiles add column if not exists is_admin boolean not null default false;
update public.profiles p set student_no = lower(split_part(u.email, '@', 1))
  from auth.users u where u.id = p.id and p.student_no is null;
alter table public.profiles alter column student_no set not null;
alter table public.profiles drop constraint if exists profiles_student_no_key;
alter table public.profiles add constraint profiles_student_no_key unique (student_no);

-- 3. Everything else: the current full setup (same as supabase.sql)
-- Full database setup for a NEW Supabase project.
-- Dashboard > SQL Editor > New query > paste > Run. Safe to re-run.
-- (An existing project upgrades with the files in migrations/ instead.)

-- ---------- Tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  student_no text not null unique,
  display_name text not null check (char_length(display_name) between 1 and 30),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- The schedule shown on the site. Admins add and edit these from the Admin tab.
create table if not exists public.events (
  id serial primary key,
  date date not null,
  time text check (char_length(time) <= 20),
  title_en text not null check (char_length(title_en) between 1 and 120),
  title_tr text not null check (char_length(title_tr) between 1 and 120),
  place_en text check (char_length(place_en) <= 120),
  place_tr text check (char_length(place_tr) <= 120),
  desc_en text check (char_length(desc_en) <= 500),
  desc_tr text check (char_length(desc_tr) <= 500),
  points int not null default 10 check (points >= 0),
  created_at timestamptz not null default now()
);

-- Who came to which event, by student number. Points follow from this, even for
-- students who make their account later.
create table if not exists public.attendance (
  event_id int not null references public.events(id) on delete cascade,
  student_no text not null check (student_no ~ '^[0-9a-z]{4,20}$'),
  created_at timestamptz not null default now(),
  primary key (event_id, student_no)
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
  fulfilled boolean not null default false, -- ticked by an admin when the prize is handed over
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

-- ---------- Helpers ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false);
$$;

create or replace function public.my_student_no() returns text
language sql stable security definer set search_path = public as $$
  select student_no from profiles where id = auth.uid();
$$;

-- Points = event points attended - prize costs redeemed
create or replace function public.points_of(p_student text) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select sum(e.points) from attendance a join events e on e.id = a.event_id where a.student_no = p_student), 0)::int
       - coalesce((select sum(r.cost) from redemptions r join profiles p on p.id = r.user_id where p.student_no = p_student), 0)::int;
$$;

-- ---------- Row level security ----------
alter table public.profiles      enable row level security;
alter table public.events        enable row level security;
alter table public.attendance    enable row level security;
alter table public.prizes        enable row level security;
alter table public.redemptions   enable row level security;
alter table public.join_requests enable row level security;

drop policy if exists "own profile read"      on public.profiles;
drop policy if exists "own profile update"    on public.profiles;
drop policy if exists "events are public"     on public.events;
drop policy if exists "admins add events"     on public.events;
drop policy if exists "admins edit events"    on public.events;
drop policy if exists "admins delete events"  on public.events;
drop policy if exists "own attendance read"   on public.attendance;
drop policy if exists "admins add attendance" on public.attendance;
drop policy if exists "admins remove attendance" on public.attendance;
drop policy if exists "prizes are public"     on public.prizes;
drop policy if exists "admins add prizes"     on public.prizes;
drop policy if exists "admins edit prizes"    on public.prizes;
drop policy if exists "admins delete prizes"  on public.prizes;
drop policy if exists "own redemptions"       on public.redemptions;
drop policy if exists "admins mark redemptions" on public.redemptions;
drop policy if exists "anyone can apply"      on public.join_requests;
drop policy if exists "admins read applications"   on public.join_requests;
drop policy if exists "admins delete applications" on public.join_requests;

create policy "own profile read"      on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "own profile update"    on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "events are public"     on public.events for select using (true);
create policy "admins add events"     on public.events for insert with check (public.is_admin());
create policy "admins edit events"    on public.events for update using (public.is_admin()) with check (public.is_admin());
create policy "admins delete events"  on public.events for delete using (public.is_admin());
create policy "own attendance read"   on public.attendance for select using (student_no = public.my_student_no() or public.is_admin());
create policy "admins add attendance" on public.attendance for insert with check (public.is_admin());
create policy "admins remove attendance" on public.attendance for delete using (public.is_admin());
create policy "prizes are public"     on public.prizes for select using (active or public.is_admin());
create policy "admins add prizes"     on public.prizes for insert with check (public.is_admin());
create policy "admins edit prizes"    on public.prizes for update using (public.is_admin()) with check (public.is_admin());
create policy "admins delete prizes"  on public.prizes for delete using (public.is_admin());
create policy "own redemptions"       on public.redemptions for select using (user_id = auth.uid() or public.is_admin());
create policy "admins mark redemptions" on public.redemptions for update using (public.is_admin()) with check (public.is_admin());
create policy "anyone can apply"      on public.join_requests for insert to anon, authenticated with check (true);
create policy "admins read applications"   on public.join_requests for select using (public.is_admin());
create policy "admins delete applications" on public.join_requests for delete using (public.is_admin());

-- Newer Supabase projects grant nothing by default; the policies above still decide which rows.
grant select                 on public.events        to anon, authenticated;
grant insert, update, delete on public.events        to authenticated;
grant select, insert, delete on public.attendance    to authenticated;
grant select                 on public.prizes        to anon, authenticated;
grant insert, update, delete on public.prizes        to authenticated;
grant select                 on public.profiles      to authenticated;
revoke update                on public.profiles      from authenticated;
grant update (display_name)  on public.profiles      to authenticated;   -- never is_admin or student_no
grant select                 on public.redemptions   to authenticated;
grant update (fulfilled)     on public.redemptions   to authenticated;
grant insert                 on public.join_requests to anon, authenticated;
grant select, delete         on public.join_requests to authenticated;
grant usage on sequence public.events_id_seq, public.prizes_id_seq to authenticated;
grant usage on sequence public.join_requests_id_seq to anon, authenticated;

-- ---------- Accounts ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, student_no, display_name)
  values (new.id, lower(split_part(new.email, '@', 1)),
          left(coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1)), 30));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts are <student number>@st.atlas.edu.tr; refuse anything else
create or replace function public.school_email_only() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email is null or lower(new.email) !~ '^[0-9a-z]{4,20}@st\.atlas\.edu\.tr$' then
    raise exception 'Only student numbers can sign up';
  end if;
  return new;
end $$;

drop trigger if exists school_email_only on auth.users;
create trigger school_email_only before insert or update of email on auth.users
  for each row execute function public.school_email_only();

-- Officer password reset. Run in the SQL Editor:
--   select public.admin_set_password('2023001234', 'temporary-pass');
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

-- ---------- Site functions ----------
create or replace function public.member_count() returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from profiles;
$$;

create or replace function public.my_points() returns int
language sql stable security definer set search_path = public as $$
  select public.points_of(public.my_student_no());
$$;

create or replace function public.redeem_prize(p_prize_id int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  me profiles%rowtype;
  pr prizes%rowtype;
begin
  select * into me from profiles where id = auth.uid() for update;   -- one redemption at a time per member
  if not found then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  select * into pr from prizes where id = p_prize_id and active;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_prize'); end if;
  if public.points_of(me.student_no) < pr.cost then return jsonb_build_object('ok', false, 'reason', 'poor'); end if;
  insert into redemptions (user_id, prize_id, cost) values (me.id, pr.id, pr.cost);
  return jsonb_build_object('ok', true);
end $$;

-- ---------- Admin functions (each checks is_admin itself) ----------
create or replace function public.admin_members()
returns table (student_no text, display_name text, points int, is_admin boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  return query
    select p.student_no, p.display_name, public.points_of(p.student_no), p.is_admin, p.created_at
    from profiles p order by p.created_at desc;
end $$;

create or replace function public.admin_redemptions()
returns table (id int, student_no text, display_name text, prize text, cost int, fulfilled boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  return query
    select r.id, p.student_no, p.display_name, pr.icon || ' ' || pr.name_en, r.cost, r.fulfilled, r.created_at
    from redemptions r join profiles p on p.id = r.user_id join prizes pr on pr.id = r.prize_id
    order by r.fulfilled, r.created_at desc;
end $$;

-- Who may call what. Postgres lets everyone run functions by default, so lock it down.
revoke all on function public.points_of(text), public.admin_set_password(text, text) from public, anon, authenticated;
revoke all on function public.my_points(), public.redeem_prize(int),
                       public.admin_members(), public.admin_redemptions() from public, anon;
grant execute on function public.my_points(), public.redeem_prize(int),
                          public.admin_members(), public.admin_redemptions() to authenticated;
grant execute on function public.member_count() to anon, authenticated;

-- ---------- Make someone an admin (run with their student number) ----------
--   update public.profiles set is_admin = true where student_no = '2023001234';

-- 4. The December schedule (edit points, times and places from the Admin tab)
insert into public.events (date, title_en, title_tr, place_en, place_tr, desc_en, desc_tr, points) values
  ('2026-12-04', 'How to Train Your Dragon Screening', 'Ejderhanı Nasıl Eğitirsin Gösterimi', 'Location TBA', 'Yer yakında',
   'Plus a How to Train Your Dragon style drawing workshop.', 'Ardından Ejderhanı Nasıl Eğitirsin tarzı çizim atölyesi.', 10),
  ('2026-12-11', 'Pokémon Movie Screening', 'Pokémon Film Gösterimi', 'Location TBA', 'Yer yakında',
   'Plus a Pokémon style drawing workshop.', 'Ardından Pokémon tarzı çizim atölyesi.', 10),
  ('2026-12-12', 'Drink, Read & Draw', 'İç, Oku & Çiz', 'Location TBA', 'Yer yakında', null, null, 10),
  ('2026-12-18', 'The Nightmare Before Christmas Screening', 'Noel Gecesi Kabusu Gösterimi', 'Location TBA', 'Yer yakında',
   'Plus a Nightmare Before Christmas style drawing workshop.', 'Ardından Noel Gecesi Kabusu tarzı çizim atölyesi.', 10),
  ('2026-12-25', 'New Year''s Party', 'Yılbaşı Partisi', 'Location TBA', 'Yer yakında', null, null, 10);
