# Pawllo — Architecture

## Stack

- **Frontend: Next.js (App Router, TypeScript), PWA-first.** One language
  (TypeScript) across web, API routes, and the future mobile app.
- **Mobile later: React Native** for Android + iOS, talking to the same
  Supabase backend. Shared types live in `lib/` with no framework code.
  PWA-first avoids app-store registration/fees for now (Apple Developer
  $99/yr, Google Play $25 one-time); push works on Android PWA and
  iOS 16.4+ installed PWA.
- **Backend: Supabase** — hosted Postgres, Auth (magic-link email),
  Storage, row-level security (RLS). Free tier now, ~$25/mo paid later.
- **Tests: Vitest + Testing Library.** TDD is required (see DECISIONS.md).

## Supabase project

- Project name: **Pawllo**, ref `wdtsqfkwuiuzqvaitrjb`
  (URL pattern: `https://wdtsqfkwuiuzqvaitrjb.supabase.co`)
- Signed up via **GitHub (ultracoder2)** — sign in to the dashboard with
  "Continue with GitHub", not email/password.
- Schema lives in `supabase/schema.sql` (idempotent / re-runnable).

### Tables (public schema)

`profiles`, `pets`, `posts`, `likes`, `comments`, `follows`,
`missing_alerts`, `health_reminders`, `waitlist`, `push_subscriptions`

- `pets.owner_id` is nullable so seed pets (Truffle, Waffle) can exist
  unowned until claimed.
- `missing_alerts` carries city + lat/lng + radius_km + status.
- `waitlist` has a unique email; insert-only via API (not readable via API).

### Security model

- RLS: public read for pets/posts/alerts/profiles; owner-only writes;
  `health_reminders` fully private; `waitlist` insert-only.
- **Claim policy:** an authenticated user can update a pet whose
  `owner_id is null`, setting it to themselves (`owner_id = auth.uid()`).
  This is how Truffle & Waffle get claimed.
- **Storage:** bucket `pet-photos` (public read, 10 MB limit, image MIME
  types only). Authenticated users upload only into their own folder
  (`{user_id}/...`); owner-only update/delete.

### Lesson: table grants (Dec 17, 2026)

Creating tables + RLS policies is **not enough** on a new Supabase project:
the API returned `permission denied for table pets` until explicit grants
were run for the `anon` and `authenticated` roles. The grants are at the
end of `supabase/schema.sql` — always run the whole file. RLS policies
still apply on top of the grants.

## Environment variables

Names only — values live in `.env.local` locally (gitignored) and in
Vercel project settings. Get them from Supabase dashboard →
Project Settings → API.

- `NEXT_PUBLIC_SUPABASE_URL` — project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — publishable/anon key (public by
  design; RLS is what protects data)
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` — Web Push public key (browser-safe)
- `VAPID_PRIVATE_KEY` — Web Push private key (**server-only secret**)
- `VAPID_SUBJECT` — `mailto:` contact for push services

Push sending (`app/api/push/notify-alert`) reads subscriber rows only
through the security-definer RPC `push_targets_for_alert` (reporter-only,
returns distance/city-match, never subscriber coordinates), so own-row
RLS on `push_subscriptions` stays intact and no `service_role` key is
needed in the app. Without VAPID vars the route no-ops and the opt-in
card shows "isn't switched on yet".

Never use or commit the `service_role`/secret key in this app.

## Auth URL configuration (Supabase → Authentication → URL Configuration)

- Site URL: `https://pawllo.vercel.app`
- Redirect URLs:
  - `https://pawllo.vercel.app/auth/callback`
  - `http://localhost:3000/auth/callback`

Magic links break if these don't match the origin you're logging in from.

## Deployment

- **Vercel Hobby (free)**, team `ultracoder2`, project `pawllo`.
- Production: **https://pawllo.vercel.app**
- Connected to GitHub repo `ultracoder2/Pawllo` (**public** repo — nothing
  sensitive is committed; `.env.local` is gitignored). **Every push to
  `main` auto-deploys.**
- Env vars above are set in Vercel for Production and Preview.
- When pawllo.app is registered, add it as a Vercel domain and update the
  Supabase Site URL + redirect URLs to match.

## Location approach — no Google APIs

Deliberate choice (Dec 17, 2026): Google Maps/Places needs an API key +
billing and charges per request. Free stack instead:

1. **City/area text** as the primary input ("Hamilton Township, near
   Veterans Park").
2. **Browser Geolocation API** for an optional "use my current location"
   button (free, no key); stores lat/lng on the alert.
3. **Haversine distance** in pure lib functions for nearest-first sorting
   and radius filtering (5/10/25 km) — unit-tested.
4. **OpenStreetMap Nominatim** for free reverse-geocoding (coords → city
   name), with graceful fallback to coordinates text.
5. Map later, if needed: Leaflet + OpenStreetMap tiles (free).

**Privacy:** public alerts show approximate area only — city plus
coordinates rounded to ~1 km. Never an exact home address.

Google only becomes worth it later if polished address autocomplete is
needed at scale.
