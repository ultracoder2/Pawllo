# Pawllo — Architecture

## Stack

- **Frontend: Next.js (App Router, TypeScript), PWA-first.** One language
  (TypeScript) across web, API routes, and the future mobile app.
- **Mobile later: React Native** for Android + iOS, talking to the same
  Supabase backend. Shared types live in `lib/` with no framework code.
  PWA-first avoids app-store registration/fees for now (Apple Developer
  $99/yr, Google Play $25 one-time); push works on Android PWA and
  iOS 16.4+ installed PWA.
- **Backend: Supabase** — hosted Postgres, Auth (**Google sign-in +
  email magic link**), Storage, row-level security (RLS). Free tier
  now, ~$25/mo paid later. Free-tier auth email is capped at ~2
  emails/hour, so custom SMTP is recommended before marketing.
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

**Push is live (Dec 27, 2026):** Supabase resumed, push SQL run
successfully, VAPID vars set in Vercel (Production + Preview),
redeployed, and Arun tested a real notification end to end. Opt-in +
browser permission are required; the reporter is excluded from their
own alert's blast.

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

### Google sign-in (live, Dec 27, 2026)

- Google Cloud project **Pawllo**; OAuth consent screen branded
  (app name, privacy/terms URLs) and **published — External, In
  production**, so any Google account can sign in (no test-user list).
- Supabase Auth → Providers → Google enabled with that project's
  client ID/secret (secret lives only in Supabase).
- `/privacy` and `/terms` are live pages (effective Dec 27, 2026) and
  linked from the footer and login page.
- Magic link remains the fallback; both land on `/auth/callback`.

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

## Routes (Dec 27, 2026)

| Route | What |
|---|---|
| `/` | Landing + waitlist |
| `/feed` | Pet photo feed (likes/comments) |
| `/alerts` | Missing-pet alerts + push opt-in card |
| `/login` | Google sign-in + magic link |
| `/my-pets` | Your pets, following, profile |
| `/pets/new` | Add a pet |
| `/pets/[id]` | Pet profile (posts, follow, reminders/report for owner) |
| `/pets/[id]/edit` | Edit pet (owner only) |
| `/reminders` | All health reminders across your pets |
| `/privacy`, `/terms` | Legal pages |
| `/auth/callback` | OAuth/magic-link landing |
| `/api/push/notify-alert` | Web Push sending (server) |

Root `app/loading.tsx`, `app/error.tsx`, `app/not-found.tsx` give
Pawllo-styled loading/error/404 states. Whole pet cards are clickable
(stretched-link pattern, nested actions stay usable).

## Performance notes (audit, Dec 27, 2026)

- **Supabase deferred out of the layout:** `AuthNav` dynamically
  imports `@/lib/supabase/client` in its effect/logout handler, so the
  ~68 KB gzip Supabase chunk is no longer in every page's critical
  bundle. Pages whose own client components use Supabase (feed, forms)
  still load the shared chunk; pages without them (privacy/terms/404)
  ship ~177 KB gzip of scripts total.
- Images are raw `<img>` with `loading="lazy"`/`decoding="async"`
  (hero/profile stay eager), `aspect-ratio: 4/5` on post photos to
  prevent layout shift, decorative avatars `alt=""`. Full
  `next/image` + upload-resize migration is a recommendation, not done.
- Query caps: feed/pet posts 30; alerts/reminders/my-pets lists 100.
  Independent queries run in `Promise.all` (feed, pet page, alerts,
  my-pets). Main queries surface friendly errors instead of
  false-empty states.
- Service worker `pawllo-v3`: cache-first only for `/_next/static`,
  icons, fonts/images; skips RSC (`?_rsc`), `/api/`, and Supabase;
  caches only `response.ok`. Push/notificationclick handlers unchanged.
  Bump the cache name whenever SW caching rules change.
- Contrast: filled buttons/stickers use `--accent-strong` (#c2410c,
  5.18:1 on white) — the decorative coral #ff7a59 (2.57:1) is never
  text/button background. Tap targets ≥44px on primary controls,
  skip link + `aria-label` nav, `role="alert"` form errors.
