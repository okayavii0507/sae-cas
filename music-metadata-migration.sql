-- SAE CAS music player metadata, album artwork and playlist order.
-- Run once in the existing SAE CAS Supabase project.
alter table public.music_tracks add column if not exists album text;
alter table public.music_tracks add column if not exists cover_url text;
alter table public.music_tracks add column if not exists sort_order integer;
update public.music_tracks set sort_order = track_number where sort_order is null;
