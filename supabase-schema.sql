-- =============================================================================
-- SAE CAS COLLEGIATE CLUB WEBSITE — COMPLETE SUPABASE SETUP
-- Run this script in the SQL Editor of a NEW, dedicated SAE CAS Supabase project.
--
-- BEFORE RUNNING:
-- 1. Create your first login in Supabase Dashboard > Authentication > Users
--    > Add user. Use your own email and a strong password.
-- 2. Replace YOUR_ADMIN_EMAIL below with that exact email address.
-- 3. Run this entire script once in the SAE CAS project (NOT CampusVerse).
--
-- This creates the website tables, access policies, admin helper, and media
-- bucket. It grants admin access only to the Auth account matching the email
-- you enter below. Never put a service-role key in website/browser code.
-- =============================================================================

begin;

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Admin allow-list and secure role check
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_sae_cas_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users au
    where au.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_sae_cas_admin() from public;
grant execute on function public.is_sae_cas_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Website content tables
-- ---------------------------------------------------------------------------
create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text default 'CLUB UPDATE',
  body text default '',
  published_at date,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date date,
  time text,
  venue text,
  description text default '',
  registration_url text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  domain text,
  summary text default '',
  image_url text,
  project_url text,
  status text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null,
  branch_year text,
  bio text,
  photo_url text,
  linkedin_url text,
  sort_order integer default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  logo_url text,
  website_url text,
  sort_order integer default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.domains (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  eyebrow text,
  description text not null,
  icon text,
  sort_order integer default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_content (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  value text default '',
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  value text default '',
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.music_tracks (
  id uuid primary key default gen_random_uuid(),
  track_number integer unique not null
    check (track_number between 1 and 35),
  title text not null,
  artist text,
  file_url text not null,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. Enable RLS, grant only required table privileges, reset policies
-- ---------------------------------------------------------------------------
alter table public.notices enable row level security;
alter table public.events enable row level security;
alter table public.projects enable row level security;
alter table public.team_members enable row level security;
alter table public.partners enable row level security;
alter table public.domains enable row level security;
alter table public.site_content enable row level security;
alter table public.site_settings enable row level security;
alter table public.music_tracks enable row level security;

grant select on public.notices, public.events, public.projects,
  public.team_members, public.partners, public.domains,
  public.site_content, public.site_settings, public.music_tracks
  to anon, authenticated;

grant insert, update, delete on public.notices, public.events, public.projects,
  public.team_members, public.partners, public.domains,
  public.site_content, public.site_settings, public.music_tracks
  to authenticated;

grant select on public.admin_users to authenticated;
grant insert, delete on public.admin_users to authenticated;

-- Drop/recreate named policies so this script can be run again safely.
do $$
declare
  tbl text;
  pol text;
begin
  foreach tbl in array array[
    'notices','events','projects','team_members','partners','domains',
    'site_content','site_settings','music_tracks','admin_users'
  ] loop
    for pol in
      select policyname
      from pg_policies
      where schemaname = 'public' and tablename = tbl
    loop
      execute format('drop policy if exists %I on public.%I', pol, tbl);
    end loop;
  end loop;
end $$;

create policy "Public read published notices"
on public.notices for select to anon, authenticated
using (is_published = true or (select public.is_sae_cas_admin()));
create policy "Admins manage notices"
on public.notices for all to authenticated
using ((select public.is_sae_cas_admin()))
with check ((select public.is_sae_cas_admin()));

create policy "Public read published events"
on public.events for select to anon, authenticated
using (is_published = true or (select public.is_sae_cas_admin()));
create policy "Admins manage events"
on public.events for all to authenticated
using ((select public.is_sae_cas_admin()))
with check ((select public.is_sae_cas_admin()));

create policy "Public read published projects"
on public.projects for select to anon, authenticated
using (is_published = true or (select public.is_sae_cas_admin()));
create policy "Admins manage projects"
on public.projects for all to authenticated
using ((select public.is_sae_cas_admin()))
with check ((select public.is_sae_cas_admin()));

create policy "Public read published team"
on public.team_members for select to anon, authenticated
using (is_published = true or (select public.is_sae_cas_admin()));
create policy "Admins manage team"
on public.team_members for all to authenticated
using ((select public.is_sae_cas_admin()))
with check ((select public.is_sae_cas_admin()));

create policy "Public read published partners"
on public.partners for select to anon, authenticated
using (is_published = true or (select public.is_sae_cas_admin()));
create policy "Admins manage partners"
on public.partners for all to authenticated
using ((select public.is_sae_cas_admin()))
with check ((select public.is_sae_cas_admin()));

create policy "Public read published domains"
on public.domains for select to anon, authenticated
using (is_published = true or (select public.is_sae_cas_admin()));
create policy "Admins manage domains"
on public.domains for all to authenticated
using ((select public.is_sae_cas_admin()))
with check ((select public.is_sae_cas_admin()));

create policy "Public read site content"
on public.site_content for select to anon, authenticated
using (true);
create policy "Admins manage site content"
on public.site_content for all to authenticated
using ((select public.is_sae_cas_admin()))
with check ((select public.is_sae_cas_admin()));

create policy "Public read site settings"
on public.site_settings for select to anon, authenticated
using (true);
create policy "Admins manage site settings"
on public.site_settings for all to authenticated
using ((select public.is_sae_cas_admin()))
with check ((select public.is_sae_cas_admin()));

create policy "Public read enabled tracks"
on public.music_tracks for select to anon, authenticated
using (is_enabled = true or (select public.is_sae_cas_admin()));
create policy "Admins manage tracks"
on public.music_tracks for all to authenticated
using ((select public.is_sae_cas_admin()))
with check ((select public.is_sae_cas_admin()));

-- Users cannot enumerate or grant themselves admin status.
create policy "Admins read own admin record"
on public.admin_users for select to authenticated
using (user_id = (select auth.uid()));
create policy "Admins manage admin roster"
on public.admin_users for all to authenticated
using ((select public.is_sae_cas_admin()))
with check ((select public.is_sae_cas_admin()));

-- ---------------------------------------------------------------------------
-- 4. Public media bucket + admin-only upload/update/delete
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('sae-cas-media', 'sae-cas-media', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Public can view SAE CAS media" on storage.objects;
drop policy if exists "SAE CAS admins can upload media" on storage.objects;
drop policy if exists "SAE CAS admins can update media" on storage.objects;
drop policy if exists "SAE CAS admins can delete media" on storage.objects;

create policy "Public can view SAE CAS media"
on storage.objects for select to anon, authenticated
using (bucket_id = 'sae-cas-media');

create policy "SAE CAS admins can upload media"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'sae-cas-media'
  and (select public.is_sae_cas_admin())
);

create policy "SAE CAS admins can update media"
on storage.objects for update to authenticated
using (
  bucket_id = 'sae-cas-media'
  and (select public.is_sae_cas_admin())
)
with check (
  bucket_id = 'sae-cas-media'
  and (select public.is_sae_cas_admin())
);

create policy "SAE CAS admins can delete media"
on storage.objects for delete to authenticated
using (
  bucket_id = 'sae-cas-media'
  and (select public.is_sae_cas_admin())
);

-- ---------------------------------------------------------------------------
-- 5. Bootstrap your first administrator account
-- ---------------------------------------------------------------------------
-- IMPORTANT: Replace the email below with the exact email used to create
-- your account in Supabase Authentication > Users.
-- If no matching Auth user exists, this inserts zero rows; create the user
-- first, then rerun just this INSERT block.
insert into public.admin_users (user_id)
select id
from auth.users
where lower(email) = lower('YOUR_ADMIN_EMAIL')
on conflict (user_id) do nothing;

commit;

-- ---------------------------------------------------------------------------
-- 6. Verify that the admin account was added
-- ---------------------------------------------------------------------------
select
  au.user_id,
  u.email,
  au.created_at,
  'ADMIN ACCESS GRANTED' as status
from public.admin_users au
join auth.users u on u.id = au.user_id
where lower(u.email) = lower('YOUR_ADMIN_EMAIL');

-- Expected: one row with your email and ADMIN ACCESS GRANTED.
-- If no row appears, check that:
-- 1. You created the Auth user first.
-- 2. YOUR_ADMIN_EMAIL was replaced exactly.
-- 3. You ran this in the separate SAE CAS Supabase project.
--
-- Never add a service_role/secret key to config.js or any frontend file.
