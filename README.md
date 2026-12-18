# Pawllo 🐾

The social network strictly for pets. **Pets get the profile. Humans just hold the phone.**

Stack: **Next.js** (App Router, TypeScript) as a PWA-first website + **Supabase**
(auth, PostgreSQL, storage, realtime) as the backend. React Native comes later
and will talk to the same Supabase backend — that's why shared types live in
`lib/` with no framework code in them.

---

## Run it locally (5 minutes)

You need Node.js 20+ (you have 24). Then:

```bash
cd ~/workspace/pawllo
npm install
npm run dev
```

Open http://localhost:3000. The landing page and waitlist form render right
away. The form, feed, alerts, and login need Supabase connected (next
section) — until then they show a friendly "not connected yet" message
instead of crashing.

## Connect Supabase (free, ~10 minutes)

1. Go to [supabase.com](https://supabase.com), create a free account and a
   new project (name it `pawllo`, pick a region near NJ, e.g. `us-east-1`).
   Save the database password somewhere safe.
2. In the project dashboard, open **SQL Editor → New query**, paste the
   entire contents of [`supabase/schema.sql`](supabase/schema.sql), and click
   **Run**. That creates all tables, row-level security policies, indexes,
   and seeds Truffle & Waffle as pets #1 and #2.
3. Go to **Settings → API** and copy the **Project URL** and the
   **anon / public** key.
4. In this folder: `cp .env.local.example .env.local` and paste those two
   values in.
5. Restart `npm run dev`. Now the waitlist form really inserts rows — check
   **Table Editor → waitlist** in Supabase after a test signup.

Two safety notes:

- The **anon key is safe in browser code**. Row-level security (RLS) in
  `schema.sql` is what protects the data: anyone can read pets/posts/alerts
  and join the waitlist, but only an owner can edit their pet, post as their
  pet, or see health reminders. The waitlist can't be read through the API
  at all — you read it in the dashboard.
- **Never** put the `service_role` key in this app. It bypasses RLS.

> **Already ran an older `schema.sql`?** Two blocks were added at the end
> of the file with pet profile creation — the **"pets claim unowned"**
> policy and the **"pet-photos" storage bucket + policies**. Run those two
> blocks once in **SQL Editor** (or just re-run the whole file; it's
> idempotent). Until the storage block runs, photo upload fails with a
> clear "bucket doesn't exist" message in the app; until the claim policy
> runs, claiming Truffle/Waffle is blocked. Everything else works without
> them.

## Project layout

```
app/                  Pages (Next.js App Router — folder = URL)
  page.tsx            /            landing page + waitlist form
  feed/page.tsx       /feed        pet photo feed (posts joined to pets)
  alerts/page.tsx     /alerts      active missing-pet alerts (stub)
  pets/new/page.tsx   /pets/new    create a pet profile + photo upload
  pets/[id]/page.tsx  /pets/<id>   a pet's public profile; owner can post,
                                   logged-in users can claim unowned pets
  my-pets/page.tsx    /my-pets     your pets, claim Truffle/Waffle,
                                   edit your display name/city
  login/page.tsx      /login       magic-link login via Supabase Auth
  auth/callback/route.ts          magic-link landing: session + profiles row
  layout.tsx          header/footer shell + PWA metadata
  globals.css         plain CSS, brand colors (green/orange/cream)
components/
  WaitlistForm.tsx    email + "I have a pet / I just love pets" toggle
  AuthNav.tsx         header nav that knows if you're logged in
  ClaimPetButton.tsx  one-click claim for unowned seed pets
  NewPostForm.tsx     "post as your pet" (photo + caption), owner-only
  ProfileForm.tsx     edit your display name / city
  ServiceWorkerRegister.tsx   registers the PWA service worker (prod only)
lib/
  types.ts            shared domain types — keep framework-free for React Native
  profile.ts          ensureProfile(): create profiles row on first login
  storage.ts          photo upload to the "pet-photos" bucket (+ friendly errors)
  supabase/client.ts  browser Supabase client (returns null if env unset)
  supabase/server.ts  server Supabase client (session from cookies, RLS-aware)
public/
  manifest.webmanifest  PWA manifest (name, colors, icons)
  sw.js                 service worker: offline shell; push TODO lives here
  icons/                placeholder — add real PNG icons (see icons/README.md)
supabase/
  schema.sql          tables + RLS policies + indexes + Truffle/Waffle seed
.env.local.example    copy to .env.local, add Supabase URL + anon key
```

Each stub page has `TODO (V1)` comments listing exactly what to build next
in that file.

## Deploy (when you're ready)

**Vercel** is the path of least resistance for Next.js:

1. Push this folder to a GitHub repo.
2. On [vercel.com](https://vercel.com): **Add New → Project**, import the
   repo. Framework preset "Next.js" is auto-detected.
3. Add the two env vars (`NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`) in the Vercel project settings.
4. Deploy. Then point **pawllo.app** at it (Vercel → Settings → Domains
   gives you the DNS records to set at IONOS).

Nothing is deployed yet — that's your call, when the domain is registered.

## PWA notes

- The site is installable ("Add to Home Screen") once real icons exist in
  `public/icons/` and it's served over HTTPS (Vercel does this for you;
  `.app` domains require HTTPS anyway).
- Push notifications: Android PWAs support Web Push; iOS supports it
  (16.4+) only for PWAs installed to the home screen. Good enough for
  missing-pet alerts in V1 — the push handler TODO is in `public/sw.js`.
- No app-store registration needed for any of this. Apple ($99/yr) and
  Google Play ($25 once) only enter the picture with the React Native app.

## V1 roadmap

Build in this order; each step is usable on its own:

1. **Profiles + feed** — ✅ mostly built: magic-link login with automatic
   profile creation, add-your-pet form with photo upload to Supabase
   Storage (`pet-photos` bucket), claim Truffle/Waffle, post as your pet,
   feed showing pet name/photo. Still to do: like/comment/follow buttons,
   owner edit-pet form.
   ⚠️ One-time setup: run the claim-policy + storage blocks at the end of
   `supabase/schema.sql` in the dashboard (see "Connect Supabase" above).
2. **Missing-pet alerts + push** — report form, city/radius filtering,
   Web Push to nearby users, "found" flow.
3. **Health reminders** — vaccine/med due dates per pet, reminder push.
   This is the daily-open habit.

**Explicitly not V1:** live playdate video calls, payments, marketplace,
vet directory, chat. Those need users and trust first — they come after V1
is used weekly by real people in one town (launch dense: Trenton/Hamilton
first, not "everywhere").

## The two numbers that matter

While building: **waitlist signups** (and the owner-vs-fan split — it tells
you which wedge people want). After launch: **weekly active users in one
town**. Everything else is vanity.

## Docs

- [docs/OVERVIEW.md](docs/OVERVIEW.md) — what Pawllo is, wedges, name/domain status
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — stack, Supabase, deployment, location approach
- [docs/DECISIONS.md](docs/DECISIONS.md) — dated decision log
- [docs/ROADMAP.md](docs/ROADMAP.md) — done / in progress / next
- [docs/RUNBOOK.md](docs/RUNBOOK.md) — run locally, deploys, schema SQL, common errors, security
