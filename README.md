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
2. In Supabase SQL Editor, run all of `supabase-schema.sql`.
3. In Supabase Authentication, create the first admin user (email + strong password).
4. Copy that user's UUID from Authentication > Users and run the final INSERT statement in the SQL file with that UUID.
5. Copy `config.example.js` to `config.js`, then enter the Supabase Project URL and anon/publishable key from Project Settings > API.
6. Never put the `service_role` or secret key in `config.js` or any browser-side code.

## Admin console
Open `/admin.html` and sign in with the authorised admin account. The console manages notices, events, projects, team roster, partners, domains, website copy, settings and the 35-track playlist. It also supports direct photo/logo/audio uploads into the public `sae-cas-media` Supabase Storage bucket. Only records marked Published/Visible are intended for public display.

## Music
The 35-track playlist is sequential and visitors are not offered track selection or skip controls. They can only stop playback in Settings. Upload only music the club has permission to use. Browser autoplay restrictions may require an initial visitor interaction.

## Important integration note
The admin console writes content to Supabase. The public page reads published notices, events, projects, team members, partners and domains from Supabase. Hero/about/contact copy is editable under Website content; global contact/social settings are editable under Settings & links. Starter copy remains as a fallback until corresponding records are added.

## Deploy
Deploy this folder as a separate Vercel project using the Git repository for SAE CAS. Add `config.js` to the deployed project after entering the public Supabase URL and anon key. Do not deploy secrets.


## Admin access hardening (run once in the SAE CAS Supabase project)

The admin page is a public static route, but its management interface must remain hidden unless the signed-in user passes the database-side `is_sae_cas_admin()` check. The browser now checks that function instead of reading the `admin_users` table directly. Run:

```sql
alter table public.admin_users enable row level security;
revoke all on table public.admin_users from anon, authenticated;
revoke all on function public.is_sae_cas_admin() from public;
grant execute on function public.is_sae_cas_admin() to anon, authenticated;
```

Content changes and media uploads remain protected by Supabase Row Level Security policies. A public URL to `/admin.html` is not itself admin access.
