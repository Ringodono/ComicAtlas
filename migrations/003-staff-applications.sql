-- Migration 003 (run ONCE on the existing comicatlas project): the Join the Staff form.
-- Paste into SQL Editor > New query > Run.

-- People who want to help run the club (the "Join the Staff" form)
create table if not exists public.staff_applications (
  id serial primary key,
  name text not null check (char_length(name) between 1 and 80),
  student_no text not null check (student_no ~ '^[0-9a-z]{4,20}$'),
  email text not null check (char_length(email) between 3 and 120),
  department text check (char_length(department) <= 80),
  areas text[] not null check (cardinality(areas) between 1 and 7
    and areas <@ array['socials','design','events','sponsors','photo','writing','other']),
  other text check (char_length(other) <= 200),
  help text not null check (char_length(help) between 1 and 1000),
  created_at timestamptz not null default now()
);
alter table public.staff_applications enable row level security;
drop policy if exists "anyone can apply to staff" on public.staff_applications;
drop policy if exists "admins read staff applications" on public.staff_applications;
drop policy if exists "admins delete staff applications" on public.staff_applications;
create policy "anyone can apply to staff" on public.staff_applications for insert to anon, authenticated with check (true);
create policy "admins read staff applications" on public.staff_applications for select using (public.is_admin());
create policy "admins delete staff applications" on public.staff_applications for delete using (public.is_admin());
grant insert on public.staff_applications to anon, authenticated;
grant select, delete on public.staff_applications to authenticated;
grant usage on sequence public.staff_applications_id_seq to anon, authenticated;
