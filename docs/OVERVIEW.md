# Pawllo — Overview

**The social network strictly for pets.**
Tagline: **"Pets get the profile. Humans just hold the phone."**

Live site: https://pawllo.vercel.app (Vercel, free Hobby plan)
Repo: https://github.com/ultracoder2/Pawllo (public)

## What it is

Pawllo is a pet-only social network: pets have the profiles, owners post
photos/videos as their pets. It started from Arun's notebook sketch
(Dec 17, 2026): post pet pics and videos, live video calls, location for
missing pets, microchip details, vets, products/reviews, marketplace —
"post anything, but only pets" — plus a key idea: people who don't have
pets can video-call other people's pets while they play and buy them toys.

"Instagram for pets" alone is not the strategy. Two wedges differentiate it:

1. **Missing-pet local alerts** — microchip + location-based local network
   to get lost pets home. This is the first wedge being built.
2. **Non-owner live playdate calls + toy gifting** — people without pets
   remotely "adopt" a pet: scheduled live video calls while the pet plays,
   plus buying/gifting toys. This is the primary money idea (paid calls,
   gifting margin; vet/marketplace commissions later).

Supporting ideas from the original plan: vaccination/medication reminders
and health records for a daily habit; shelters as supply; live-call safety
(verified owners, scheduled windows, report/block from day one).

## Founding pets

**Truffle** (Chihuahua) and **Waffle** — Arun's dogs in Trenton, NJ — are
pets #1 and #2, seeded in the database and kept as the founding-pets story
(confirmed by Arun, Dec 17, 2026). They are claimable by Arun's account
from the My Pets page.

## Go-to-market approach

- **Hybrid: build-first + waitlist.** Arun prefers building over validation
  outreach (no Facebook posting / owner chats for now). The live site's
  home page collects waitlist signups while the product is built.
- **Launch dense, not wide:** Trenton/Hamilton, NJ first — missing-pet
  alerts only work when nearby pet owners are on it.
- Metrics: waitlist signups while building; weekly active users in one
  town after launch.

## Name and domain status (as of Dec 17, 2026)

- Name **Pawllo** chosen Dec 17, 2026 after research showed descriptive
  names (Petgram, Pawgram, PawChat, PawBook, PetBook, PetChat, etc.) all
  taken by existing pet apps. Coined names are ownable/trademarkable.
- **pawllo.com is taken** (registered since 2023, renewed through 2029).
- **pawllo.app chosen** as the domain. IONOS check Dec 17, 2026: available,
  ~$12 first year, ~$25/year regular + tax, free SSL.
  **Not yet registered** — Arun said he will register it later himself.
- **Trademark not yet verified.**

## Reference artifacts (built in Muse, Dec 17, 2026)

| Artifact | Slug | What it is |
|---|---|---|
| Clickable prototype | `petgram-prototype` | Phone-frame demo: feed, playdate calls, missing alerts, marketplace/vets, pet profiles |
| Pitch page | `pawllo-pitch-page` | Problem stats, wedges, revenue calculator, roadmap |
| Waitlist page | `pawllo-waitlist` | Muse-internal waitlist (real signups now go through pawllo.vercel.app) |
| Design board | `pawllo-design-options` | Figma-style board: Warm & Cozy / Playful Pop / Clean Premium |

Also: `~/workspace/proactivity/pawllo-validation-kit/Pawllo Validation Kit.md`
(outreach scripts, currently unused by Arun's choice).

## Docs in this folder

- [ARCHITECTURE.md](ARCHITECTURE.md) — stack, backend, deployment, location approach
- [DECISIONS.md](DECISIONS.md) — dated decision log
- [ROADMAP.md](ROADMAP.md) — done / in progress / next
- [RUNBOOK.md](RUNBOOK.md) — run locally, deploy, schema SQL, common errors, security
