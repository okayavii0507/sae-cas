# SAE CAS Collegiate Club Website

A responsive public-facing club website plus a Supabase-backed administrator console.

## Files
- `index.html`, `styles.css`, `app.js`: public website.
- `admin.html`, `admin.css`, `admin.js`: private content-management interface.
- `assets/cas-mark.svg`: original minimal CAS club mark.
- `supabase-schema.sql`: database tables and Row Level Security policies.
- `config.example.js`: Supabase browser configuration template.
- `music/`: place the club's 35 licensed audio tracks here if hosting audio with the site.

## Set up the backend
1. Create a **new, dedicated Supabase project** for SAE CAS (keep it separate from CampusVerse).
2. In Supabase SQL Editor, run all of `supabase-schema.sql`. For an existing SAE CAS project, also run `music-metadata-migration.sql` once (adds album art metadata and sortable playlist order).
3. In Supabase Authentication, create the first admin user (email + strong password).
4. Copy that user's UUID from Authentication > Users and run the final INSERT statement in the SQL file with that UUID.
5. Copy `config.example.js` to `config.js`, then enter the Supabase Project URL and anon/publishable key from Project Settings > API.
6. Never put the `service_role` or secret key in `config.js` or any browser-side code.

## Admin console
Open `/admin.html` and sign in with the authorised admin account. The console manages notices, events, projects, team roster, partners, domains, website copy, settings and the 35-track playlist. It also supports direct photo/logo/audio uploads into the public `sae-cas-media` Supabase Storage bucket. Only records marked Published/Visible are intended for public display.

## Music
The 35-track playlist is sequential and visitors are not offered track selection or skip controls. They can stop playback and explicitly press Play again. In Admin > Music playlist, upload MP3/M4A files; title, artist, album and embedded cover art are extracted automatically. The administrator controls playlist order and which tracks remain enabled. For an existing database, run `music-metadata-migration.sql` once. Upload only music the club has permission to use. The site attempts to start the soundtrack immediately on page load. Browser autoplay restrictions may still require an initial visitor interaction. The Now Playing card appears for 10 seconds per track and includes a Stop Music control.

## Important integration note
The admin console writes content to Supabase. The public page reads published notices, events, projects, team members, partners and domains from Supabase. Hero/about/contact copy is editable under Website content; global contact/social settings are editable under Settings & links. Starter copy remains as a fallback until corresponding records are added.

## Deploy
Deploy this folder as a separate Vercel project using the Git repository for SAE CAS. Add `config.js` to the deployed project after entering the public Supabase URL and anon key. Do not deploy secrets.


### Music metadata workflow (v12)
Upload MP3 or M4A files from Admin → Music playlist. The browser reads title, artist, album and embedded cover art directly from the audio file using the same `audio-meta.js` parser as CampusVerse. If cover art is not embedded, the uploader makes a best-effort iTunes artwork lookup. No manual title/artist/album/cover editor is provided for music tracks; the administrator can preview, reorder and remove uploaded tracks. Files without embedded tags use the filename as a title fallback, and missing artist/album fields remain blank.


## v13 music enhancements
- Admin can set the public website's default music volume from the Music Playlist panel.
- On song upload, the admin browser looks up a short song/artist reference using the Wikipedia search and summary endpoints and stores the extracts and source URLs with the track. The public Now Playing card stays visible for the duration of playback and includes a Read more link to a dedicated song page.
- Run `music-v13-migration.sql` once in the existing SAE CAS Supabase project before deploying this version.
- Music research uses public Wikipedia pages; if no reliable match is found, the fact fields remain blank rather than inventing details.


## Final admin features (v15)
- Admin > Site controls: upload and preview a desktop-only homepage hero background. The public mobile layout keeps its mobile design.
- Admin > Team roster: upload a member portrait, adjust zoom and horizontal/vertical crop, preview the card, then save. Member name, role, branch/year, bio and LinkedIn are shown on the public Team section.
- Admin > Notices: optionally attach a PDF. Public visitors open it in an on-page viewer; the site does not display a download link or download button. Browser-level saving cannot be completely prevented for a publicly viewable document.
- Run `website-final-features-migration.sql` once in the existing SAE CAS Supabase project before deploying.

## Refresh previously uploaded music (v17)
After deploying a newer website version through GitHub/Vercel, open Admin → Music playlist and use **Refresh existing songs** to re-run the latest music-catalogue research on every song already stored in Supabase. This updates only `song_fact`, `song_story`, `artist_bio`, `fact_source` and `artist_source`; it does not replace audio files, cover artwork, track numbers, enabled status or playlist order. The operation runs sequentially and reports per-track failures. No SQL migration is required for this button because it uses the existing v16 research columns. This refresh button updates song research data; it does not deploy website code. Website code still needs to be pushed to GitHub and deployed by Vercel first.
