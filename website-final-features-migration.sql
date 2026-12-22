-- SAE CAS final website features
-- Run once in the existing SAE CAS Supabase project.

-- Optional PDF attachment for notices and announcements.
ALTER TABLE public.notices
ADD COLUMN IF NOT EXISTS pdf_url TEXT;

-- These settings rows are optional defaults; the desktop image is added
-- automatically by the admin panel when an image is uploaded.
INSERT INTO public.site_settings (key, value, description)
VALUES ('desktop_background_url', '', 'Desktop homepage hero background image')
ON CONFLICT (key) DO NOTHING;

-- Team roster already supports photo_url, bio, role, branch_year and sort_order.
-- Cropped team portraits are uploaded to the existing sae-cas-media bucket.
