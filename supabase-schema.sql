-- SAE CAS website database setup
-- Run this entire script in Supabase SQL Editor for a NEW dedicated SAE CAS project.
-- Create an administrator user in Supabase Authentication first, then insert their UUID
-- into public.admin_users using the final INSERT statement below.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_sae_cas_admin()
returns boolean language sql stable security definer
set search_path = public
as $$ select exists (select 1 from public.admin_users where user_id = auth.uid()); $$;

create table if not exists public.notices (
 id uuid primary key default gen_random_uuid(), title text not null, category text default 'CLUB UPDATE',
 body text default '', pdf_url text, published_at date, is_published boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.events (
 id uuid primary key default gen_random_uuid(), title text not null, date date, time text, venue text,
 description text default '', registration_url text, is_published boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.projects (
 id uuid primary key default gen_random_uuid(), title text not null, domain text, summary text default '',
 image_url text, project_url text, status text, is_published boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.team_members (
 id uuid primary key default gen_random_uuid(), name text not null, role text not null, branch_year text,
 bio text, photo_url text, linkedin_url text, sort_order integer default 0,
 is_published boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.partners (
 id uuid primary key default gen_random_uuid(), name text not null, description text, logo_url text,
 website_url text, sort_order integer default 0, is_published boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.domains (
 id uuid primary key default gen_random_uuid(), title text not null, eyebrow text, description text not null,
 icon text, sort_order integer default 0, is_published boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.site_content (
 id uuid primary key default gen_random_uuid(), key text unique not null, value text default '', description text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.site_settings (
 id uuid primary key default gen_random_uuid(), key text unique not null, value text default '', description text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.music_tracks (
 id uuid primary key default gen_random_uuid(), track_number integer unique not null check (track_number between 1 and 35),
 title text not null, artist text, album text, cover_url text, file_url text not null, song_fact text, song_story text, artist_bio text, fact_source text, artist_source text, sort_order integer, is_enabled boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- Public visitors can read published website content. Only authorised admins can write.
do $$ declare t text; begin
 foreach t in array array['notices','events','projects','team_members','partners','domains','site_content','site_settings','music_tracks','admin_users'] loop
   execute format('alter table public.%I enable row level security',t);
 end loop;
end $$;

create policy "Public read published notices" on public.notices for select using (is_published = true or public.is_sae_cas_admin());
create policy "Admins manage notices" on public.notices for all using (public.is_sae_cas_admin()) with check (public.is_sae_cas_admin());
create policy "Public read published events" on public.events for select using (is_published = true or public.is_sae_cas_admin());
create policy "Admins manage events" on public.events for all using (public.is_sae_cas_admin()) with check (public.is_sae_cas_admin());
create policy "Public read published projects" on public.projects for select using (is_published = true or public.is_sae_cas_admin());
create policy "Admins manage projects" on public.projects for all using (public.is_sae_cas_admin()) with check (public.is_sae_cas_admin());
create policy "Public read published team" on public.team_members for select using (is_published = true or public.is_sae_cas_admin());
create policy "Admins manage team" on public.team_members for all using (public.is_sae_cas_admin()) with check (public.is_sae_cas_admin());
create policy "Public read published partners" on public.partners for select using (is_published = true or public.is_sae_cas_admin());
create policy "Admins manage partners" on public.partners for all using (public.is_sae_cas_admin()) with check (public.is_sae_cas_admin());
create policy "Public read published domains" on public.domains for select using (is_published = true or public.is_sae_cas_admin());
create policy "Admins manage domains" on public.domains for all using (public.is_sae_cas_admin()) with check (public.is_sae_cas_admin());
create policy "Public read site content" on public.site_content for select using (true);
create policy "Admins manage site content" on public.site_content for all using (public.is_sae_cas_admin()) with check (public.is_sae_cas_admin());
create policy "Public read site settings" on public.site_settings for select using (true);
create policy "Admins manage site settings" on public.site_settings for all using (public.is_sae_cas_admin()) with check (public.is_sae_cas_admin());
create policy "Public read enabled tracks" on public.music_tracks for select using (is_enabled = true or public.is_sae_cas_admin());
create policy "Admins manage tracks" on public.music_tracks for all using (public.is_sae_cas_admin()) with check (public.is_sae_cas_admin());
create policy "Admins read admin roster" on public.admin_users for select using (user_id = auth.uid());
create policy "Admins manage admin roster" on public.admin_users for all using (public.is_sae_cas_admin()) with check (public.is_sae_cas_admin());


-- Public media bucket for club photos, logos and the 35-track soundtrack.
insert into storage.buckets (id, name, public)
values ('sae-cas-media', 'sae-cas-media', true)
on conflict (id) do update set public = true;

create policy "Public can view SAE CAS media"
on storage.objects for select
using (bucket_id = 'sae-cas-media');

create policy "SAE CAS admins can upload media"
on storage.objects for insert to authenticated
with check (bucket_id = 'sae-cas-media' and public.is_sae_cas_admin());

create policy "SAE CAS admins can update media"
on storage.objects for update to authenticated
using (bucket_id = 'sae-cas-media' and public.is_sae_cas_admin())
with check (bucket_id = 'sae-cas-media' and public.is_sae_cas_admin());

create policy "SAE CAS admins can delete media"
on storage.objects for delete to authenticated
using (bucket_id = 'sae-cas-media' and public.is_sae_cas_admin());


-- Add your first admin only AFTER creating the user in Supabase Authentication:
-- insert into public.admin_users (user_id) values ('PASTE-AUTH-USER-UUID-HERE');
