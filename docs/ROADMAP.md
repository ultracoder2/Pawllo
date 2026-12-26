# Pawllo — Roadmap

Status as of Dec 25, 2026. Live: https://pawllo.vercel.app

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

- [x] **Push notifications** (Dec 25, 2026, code complete): PWA install
      banner (beforeinstallprompt + iOS guidance, 30-day dismiss), paw
      icons, Web Push opt-in card on /alerts (city/approx location,
      10/25/50 km radius, default 25), `push_subscriptions` table with
      own-row RLS, service-worker push/notificationclick, VAPID sending
      route (`/api/push/notify-alert`) triggered on report-missing,
      one blast per alert, expired-subscription cleanup. **162 tests.**
      ⚠️ Goes live for users only after owner setup: run the push block
      in `supabase/schema.sql`, set VAPID env vars in Vercel, unpause
      Supabase if paused (RUNBOOK "Push notifications setup").
      Google OAuth deferred by Arun Dec 25 until after push.

## In progress

- Nothing in progress; next feature below.

## Next (in order)

1. **Live playdate calls** (wedge #2, money) — scheduled video calls for
   non-owners; needs verified owners, scheduled windows, report/block
   from day one. Heaviest build; after basics prove out.
2. **Payments + toy gifting** — paid calls and gifting margin.
3. **Marketplace / vets / product reviews** — only at scale; commissions.

## Admin / launch checklist

- [ ] Register **pawllo.app** (IONOS ~$12 first year, checked Dec 17,
      2026) — Arun to do himself
- [ ] Trademark check for "Pawllo"
- [ ] Attach pawllo.app to Vercel + update Supabase Auth URLs
- [ ] Decide repo visibility (currently public)
- [x] PWA icons (generated Dec 25, 2026 — paw on teal, `public/icons/`)
- [ ] Claim Truffle & Waffle + post their first photos (first real content)
- [ ] Launch dense: Trenton/Hamilton, NJ

## Metrics

- While building: waitlist signups.
- After launch: weekly active users in one town (density beats totals,
  especially for missing-pet alerts).
