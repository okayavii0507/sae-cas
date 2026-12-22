-- SAE CAS v13: researched music information and administrator-controlled default volume.
-- Run once in the existing SAE CAS Supabase project.

ALTER TABLE public.music_tracks
  ADD COLUMN IF NOT EXISTS song_fact TEXT,
  ADD COLUMN IF NOT EXISTS song_story TEXT,
  ADD COLUMN IF NOT EXISTS artist_bio TEXT,
  ADD COLUMN IF NOT EXISTS fact_source TEXT,
  ADD COLUMN IF NOT EXISTS artist_source TEXT,
  ADD COLUMN IF NOT EXISTS album TEXT,
  ADD COLUMN IF NOT EXISTS cover_url TEXT,
  ADD COLUMN IF NOT EXISTS sort_order INTEGER;

UPDATE public.music_tracks
SET sort_order = track_number
WHERE sort_order IS NULL;

CREATE INDEX IF NOT EXISTS idx_music_tracks_sort_order
  ON public.music_tracks (sort_order);

-- Default visitor volume: 35% (stored as a decimal between 0 and 1).
INSERT INTO public.site_settings (key, value, description)
VALUES ('music_volume', '0.35', 'Default volume for the public SAE CAS music player')
ON CONFLICT (key) DO NOTHING;
