# Pawllo — Roadmap

Status as of Dec 27, 2026. Live: https://pawllo.vercel.app — **234 tests passing.**

## Done

- [x] Idea → clickable prototype (artifact `petgram-prototype`)
- [x] Name research → **Pawllo**; domain chosen (pawllo.app, unregistered)
- [x] Pitch page (artifact `pawllo-pitch-page`)
- [x] Waitlist page (artifact `pawllo-waitlist`; real signups via live site)
- [x] Next.js PWA scaffold (landing + waitlist, feed, alerts, login,
      pet profiles, PWA manifest/service worker stub)
- [x] GitHub repo `ultracoder2/Pawllo` (public), snapshot pushes from Muse
- [x] Supabase project created; schema + RLS + API grants run and verified
      (live API returns Truffle & Waffle)
- [x] Pet profiles: create pet, photo upload (Storage `pet-photos`),
      claim Truffle & Waffle, My Pets page, profile editing
- [x] Feed posting (post as your pet: photo + caption)
- [x] Magic-link auth end to end (callback route, profile auto-create)
- [x] Deployed to Vercel Hobby — https://pawllo.vercel.app,
      auto-deploy on every GitHub push; Supabase Auth URLs configured
- [x] Hybrid redesign (Warm & Cozy + Pop stickers), mobile bottom nav
- [x] TDD setup: Vitest + Testing Library (validation, storage, profile,
      UI smoke)
- [x] **Missing-pet alerts** (wedge #1, live Dec 17, 2026): report missing
      from pet profile, alerts page with city filter + distance sort,
      "I spotted this pet" contact reveal, mark-as-found / reunited
      section. Location: free stack, no Google APIs (see
      ARCHITECTURE.md).
- [x] **Likes, comments & follows** (Dec 17, 2026): heart likes with
      optimistic toggle, expandable comment threads (delete own),
      follow a pet + follower counts, "Pets you follow" on My Pets.
      Humans act, pets receive (see DECISIONS.md). **69 tests passing.**
- [x] **Health reminders** (Dec 17, 2026): per-pet owner-only reminders
      (vaccination/medication/vet/grooming), recurrence with mark-done
      rollover, overdue/today/week/later grouping on `/reminders`,
      quick-add presets (rabies/DHPP yearly, flea & tick monthly).
      Daily-habit hook; fully private via RLS.
- [x] **Delete pet** (Dec 17, 2026): owner-only danger zone on the pet
      profile, typed-name confirmation, DB cascade removes posts /
      likes / comments / follows / alerts / reminders, photos removed
      best-effort from Storage, redirect to My Pets with confirmation.
      Unowned seed pets cannot be deleted until claimed (RLS).
      **115 tests passing.**

- [x] **Push notifications** (built Dec 25, 2026; **switched ON and
      tested Dec 27, 2026**): PWA install banner, paw icons, Web Push
      opt-in card on /alerts (city/approx location, 10/25/50 km radius,
      default 25), `push_subscriptions` own-row RLS, service-worker
      push/notificationclick, VAPID sending route, one blast per alert,
      reporter excluded, expired-subscription cleanup. Supabase resumed,
      push SQL run, VAPID set in Vercel Prod+Preview, redeployed, Arun
      verified a real notification.
- [x] **Google sign-in published** (Dec 27, 2026): Google Cloud project
      Pawllo, consent screen branded, External **In production**;
      `/privacy` + `/terms` live; magic link fallback (free-tier email
      ~2/hour — custom SMTP recommended before marketing).
- [x] **De-box redesign** (Dec 27, 2026): open rows/dividers instead of
      cards, edge-to-edge feed media; Android overflow fixes (+11
      layout tests); whole pet card clickable.
- [x] **Edit pet** (Dec 27, 2026) + **Truffle & Waffle claimed by Arun**.
- [x] **Audit fixes** (Dec 27, 2026): AA coral contrast, hero-sticker
      wrap, styled reminder buttons, alert owner-action grid, tap
      targets, loading/error/not-found boundaries, aria wiring,
      friendly query errors, Supabase deferred out of layout bundle,
      lazy images + aspect-ratio, query caps, parallel fetches,
      service worker `pawllo-v3`. **224 tests.**

## In progress

- Nothing in progress; marketing is next, not features.

## Next (in order)

1. **Digital marketing → first 10–20 real users + feedback**
   (Hamilton/Trenton dense launch; missing-pet alerts are the hook —
   Hamilton community already showed interest). Nothing spent without
   Arun's budget approval.
2. **Custom SMTP** for auth email before marketing (Supabase free tier
   ~2 auth emails/hour; magic links will 429 under any real traffic).
3. **Register pawllo.app + trademark check** (below), attach domain.
4. **Live playdate calls** (wedge #2, money) — deferred until basics
   prove out with real users; needs verified owners, scheduled
   windows, report/block from day one.
5. **Payments + toy gifting**, then **marketplace / vets / reviews** —
   only at scale.

## Recommendations (audit, Dec 27, 2026 — implemented same day)

- [x] `next/image` for remote pet/post/profile/hero photos (blob
      previews stay `<img>`); uploads resized/compressed client-side
      (max 1600px, JPEG 0.82) before Storage.
- [x] Feed cursor pagination (`?before=`, 10/page, Load more) +
      comments lazy-load on thread expand (counts only up front).
- [x] CSS consolidation (adjacent duplicates merged; layered
      overrides kept where cascade order matters).
- [x] Form column capped 560px; alerts render before notify opt-in;
      consistent button min-width.
- [x] Dark mode (`prefers-color-scheme`) + `prefers-reduced-motion`.
- [x] Root `loading.tsx` removed — it flashed "Loading…" on every
      navigation (Arun feedback); navigation is instant again.
- [ ] Generated Supabase types — needs Supabase CLI + project access
      token from Arun; hand types in `lib/types.ts` meanwhile.
- [ ] Custom SMTP (also Next #2 above) — blocked on Arun choosing a
      provider/account; exact Resend steps in RUNBOOK.

## Admin / launch checklist

- [ ] Register **pawllo.app** (IONOS ~$12 first year, checked Dec 17,
      2026) — Arun to do himself
- [ ] Trademark check for "Pawllo"
- [ ] Attach pawllo.app to Vercel + update Supabase Auth URLs
- [ ] Decide repo visibility (currently public)
- [x] PWA icons (generated Dec 25, 2026 — paw on teal, `public/icons/`)
- [x] Claim Truffle & Waffle (done Dec 2026); first real posts still welcome
- [ ] Launch dense: Trenton/Hamilton, NJ

## Metrics

- While building: waitlist signups.
- After launch: weekly active users in one town (density beats totals,
  especially for missing-pet alerts).
