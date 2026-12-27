# Pawllo — Decision Log

Format: date, decision, why, alternatives rejected.

---

## 2026-12-17 — Name: Pawllo

- **Why:** Descriptive names (Petgram, Pawgram, PawChat, PawBook, PetBook,
  PetChat, PawCircle, and most paw-compounds) are all taken by existing
  pet apps, and descriptive names can't be owned/trademarked well. A
  coined name (Spotify/Rover/Chewy pattern) is ownable.
- **Rejected:** Petgram and other descriptive names; Petit (a Spanish
  company already runs almost this exact concept); other clean candidates
  (Trufflr, Booplo, Barklo, Purrlo, Furllo, Snorfl, Wafflr).

## 2026-12-17 — Domain: pawllo.app (not yet registered)

- **Why:** pawllo.com is registered (since 2023, through 2029). pawllo.app
  was available at IONOS for ~$12 first year (~$25/yr regular + tax, free
  SSL) when checked Dec 17, 2026. Arun will register it later himself.
  Trademark still unverified.
- **Rejected:** getpawllo.com / trypawllo.com / joinpawllo.com (looked
  unregistered, but .app reads cleaner for an app).

## 2026-12-17 — Stack: Next.js + Supabase

- **Why:** One language (TypeScript) across web, API, and the future
  React Native app. Supabase gives hosted auth + Postgres + storage + RLS
  on a free tier, Firebase-like but open Postgres. Fastest path for a
  solo builder.
- **Rejected:** Spring Boot backend (splits languages, more ops; only
  worth it if career skill-building were the goal).

## 2026-12-17 — PWA/website first, React Native later

- **Why:** App stores require paid developer registration (Apple $99/yr,
  Google Play $25) and identity verification, and Apple rejects website
  wrappers. A PWA ships today, installs on phones, and supports push
  (Android; iOS 16.4+ installed). React Native comes later for both
  stores, reusing the same backend.
- **Rejected:** Native-first; store submission before the product proves
  itself.

## 2026-12-17 — Build-first hybrid (build + waitlist page)

- **Why:** Arun prefers building over validation outreach (no talking to
  people / posting on Facebook for now) and said H1B is not an issue.
  Compromise: build the product while the live site collects waitlist
  signups as the safety-net signal.
- **Rejected:** Validate-first (2–3 weeks of owner chats, shelter outreach,
  Facebook groups before building). A validation kit exists if revisited.

## 2026-12-17 — Design: hybrid theme

- **Decision:** Warm & Cozy base (cream background, deep teal + coral,
  subtle paw-print pattern, rounded cards, Baloo 2 + Nunito) plus
  Playful Pop sticker badges used sparingly ("Pet #1 · Truffle",
  "LIVE playdates", "MISSING"/"REUNITED").
- **Why:** Warmth and trust for pet owners, with enough energy to not feel
  like a template. Chosen from a Figma-style board of three themes
  (artifact `pawllo-design-options`).
- **Rejected:** Clean Premium (off-white/forest/serif — picked first, then
  changed same evening); pure Playful Pop (bold gradient everywhere).

## 2026-12-17 — TDD required

- **Decision:** Tests first, red → green, for all Pawllo development.
  Vitest + Testing Library; `npm test` must pass before any push.
- **Why:** Arun's explicit requirement. Pure logic (validation, storage
  paths, distance math, status transitions) is extracted into `lib/` and
  unit-tested; key UI gets component smoke tests.

## 2026-12-17 — Founding pets kept

- **Decision:** Truffle and Waffle stay as pets #1 and #2 with the
  founding-pets story on the site.
- **Why:** The app doesn't launch empty, early visitors see something
  real, and "our first two users are my own dogs" is a good pitch story.
  Branding choice, not a technical requirement — reversible anytime.

## 2026-12-17 — Next feature: missing-pet alerts

- **Why:** It's wedge #1 and the reason Pawllo exists beyond "Instagram
  for pets." Tables already exist; mostly UI + logic.
- **Deferred:** Likes/comments/follows (next), health reminders, push
  notifications, live playdate calls (money wedge, heaviest build),
  payments/toy gifting, marketplace/vets (only at scale).

## 2026-12-17 — Free location stack, no Google APIs

- **Decision:** City text + browser Geolocation + haversine distance +
  OpenStreetMap Nominatim. Approximate-area privacy (~1 km rounding).
- **Why:** Google Maps/Places needs an API key + billing and charges per
  request; the free stack covers alerts at this stage.
- **Rejected:** Google Maps/Places APIs (revisit only for address
  autocomplete at scale).

## 2026-12-17 — Social model: humans like/comment/follow, pets receive

- **Decision:** Likes are user → post, comments are user → post (byline =
  profile display name, fallback "Pet parent", never an email), follows
  are user → pet. No pet-to-pet actions. Owners can't follow their own
  pet. Counts are aggregated from real rows, no denormalized counters.
- **Why:** The human holds the phone; pets are the stars being followed.
  Matches the original schema (`likes.user_id`, `comments.author_id`,
  `follows.follower_id` → `pet_id`), so no migration was needed beyond
  two count indexes. Row-aggregated counts can't drift.
- **Rejected:** Pet-to-pet follows/likes (cute, but the actor is always
  a human); denormalized like/follower counters (drift risk, premature).

## 2026-12-17 — Health reminders: private, recurring, preset-first

- **Decision:** Reminders live per pet, visible only to the owner (RLS
  "reminders owner all" + UI only renders for owners). Types:
  vaccination/medication/vet visit/grooming/other. Recurrence
  none/daily/weekly/monthly/yearly; marking done rolls recurring
  reminders to the next future occurrence (skipping missed ones) instead
  of closing them. Quick-add presets: rabies + DHPP (yearly), flea &
  tick (monthly). All-pets view at `/reminders` grouped
  overdue/today/this week/later; header + My Pets link to it (mobile
  bottom nav stays 4 items).
- **Why:** The daily-habit hook — owners return for care nudges, not
  just the feed. Health data is sensitive, so privacy is structural,
  not a setting. Presets remove blank-form friction for the common cases.
- **Schema:** `health_reminders` extended with `due_at`, `recurrence`,
  `notes`, `completed_at`, `grooming` type (idempotent block at end of
  schema.sql; must run once in dashboard).

## 2026-12-17 — Login: Continue with Google + email magic link

- **Decision:** "Continue with Google" is the primary login (one tap,
  white button per Google branding), email magic link stays as fallback
  below an "or" divider. Both land on `/auth/callback`; first Google
  login seeds `profiles.display_name` from user_metadata
  (`full_name`/`name`), and `ignoreDuplicates` means later logins never
  overwrite user edits. Until the Google provider is enabled in
  Supabase, the button shows "Google sign-in isn't switched on yet —
  use the email link below" instead of the raw provider error.
- **Why:** Magic link alone is friction (leave app → open email → tap
  link). Google is one tap for most users; magic link covers everyone
  without a Google account. Still no passwords to manage.
- **Setup:** One-time, owner-only — Google Cloud OAuth client +
  Supabase Auth → Providers → Google (steps in RUNBOOK.md). The client
  secret lives only in Supabase, never in the repo.
- **Rejected:** Google-only (excludes non-Google users); email/password
  (password storage/reset burden for no benefit).

## 2026-12-25 — Push notifications before Google OAuth

- **Decision:** Build Web Push for missing-pet alerts nearby first
  (Arun's call Dec 25, 2026; Google sign-in setup deferred until after).
  Opt-in card on /alerts explains value before the browser prompt;
  subscriber picks city and/or approximate location (~1 km rounding,
  same privacy rule as alerts) and radius 10/25/50 km (default 25 km —
  covers Trenton+Hamilton+nearby towns without spamming a whole county).
  City-match fallback when coordinates are missing. One push blast per
  alert (`push_notified_at` claimed atomically), reporter excluded,
  payload never contains owner contact info, expired subscriptions
  (404/410) deleted. Install banner is not naggy: only when the browser
  offers install or iOS guidance applies, dismissal silences 30 days.
- **Why:** Missing-pet alerts are wedge #1 and only work if neighbors
  see them fast; push is the mechanism. Google OAuth is login friction,
  push is the product working.
- **Security:** `push_subscriptions` is own-row RLS only. The sending
  route uses narrow security-definer RPCs instead of a `service_role`
  key in the app; the RPC returns distance, never subscriber coords.
  VAPID private key lives only in `.env.local` / Vercel env vars.
- **Rejected:** Service-role key in the Next.js app (broad secret,
  unnecessary); notifying all users regardless of distance (spam);
  asking notification permission on page load (dark pattern, browsers
  punish it).

## 2026-12-27 — De-boxed design (Arun's call)

- **Decision:** Remove the card boxes. Feed/posts, pet rows, alerts and
  reminders become open rows separated by hairline dividers; feed media
  goes edge-to-edge on mobile (Instagram-style flow: header → media →
  actions → caption). Slim containers remain only where a boundary aids
  reading/action: login, legal, danger zone, notice banner. Warm & Cozy
  colors + Playful Pop sticker badges unchanged.
- **Why:** Arun: "A lot of space going because of those boxes...
  Instagram removed that. Feed and everything should be without boxes."
  Also fixed the same day: Android overflow (grid/flex min-width,
  long-word wrapping, 11 layout tests) and whole-pet-card click.

## 2026-12-27 — Google sign-in published + privacy/terms live

- **Decision:** Publish the Google OAuth consent screen (project
  Pawllo, External, **In production**) with branding pointing at live
  `/privacy` and `/terms` pages, so anyone can sign in with Google —
  no test-user allowlist. Magic link stays as fallback.
- **Caveat:** Supabase free-tier auth email is ~2/hour; custom SMTP is
  recommended before marketing so magic links don't rate-limit (429).

## 2026-12-27 — Push notifications switched on

- **Done:** Supabase resumed (was paused), push SQL block run
  successfully, VAPID env vars set in Vercel Production + Preview,
  redeployed, Arun tested a real push end to end — it works.
- **Rules kept:** opt-in + browser permission required, reporter
  excluded from their own blast, one blast per alert.

## 2026-12-27 — Audit batch: AA contrast + defer Supabase

- **Decision:** Fix the clear-cut audit findings; opinionated/big items
  become recommendations (ROADMAP). Filled coral darkened to
  `--accent-strong` #c2410c (white text 5.18:1, passes AA; old coral
  2.57:1 kept only as decoration). Supabase client dynamically imported
  in `AuthNav` so it leaves every page's critical bundle. Lazy images +
  aspect-ratio (no CLS), query caps, parallel fetches, friendly error
  surfacing, route boundaries (loading/error/not-found), aria wiring,
  service worker tightened to `pawllo-v3`.
- **Rejected for now:** full `next/image` migration, feed pagination,
  CSS consolidation, dark mode — listed as recommendations instead of
  bundling risk into a marketing-ready build. **224 tests.**
