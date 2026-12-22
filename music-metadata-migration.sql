-- Run once in the existing SAE CAS Supabase project to enable album artwork and metadata.
-- Existing audio records are preserved. Fill title/artist/album/cover_url in Admin > Music playlist.
alter table public.music_tracks add column if not exists album text;
alter table public.music_tracks add column if not exists cover_url text;
