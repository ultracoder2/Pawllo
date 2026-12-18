# Pawllo — Runbook

Live site: https://pawllo.vercel.app · Repo: https://github.com/ultracoder2/Pawllo
Supabase project ref: `wdtsqfkwuiuzqvaitrjb` (sign in via GitHub ultracoder2)

## Run locally

```bash
git clone https://github.com/ultracoder2/Pawllo.git
cd Pawllo
npm install
```

Create `.env.local` (gitignored — never commit it) with values from
Supabase dashboard → Project Settings → API:

```
NEXT_PUBLIC_SUPABASE_URL=<Project URL>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable/anon key>
```

Then:

```bash
npm run dev     # http://localhost:3000
npm test        # Vitest — must pass before pushing (TDD rule)
npm run build   # production build check
```

Note: `localhost:3000` is only reachable on the machine running it.
Muse's browser refuses localhost addresses — use the Vercel URL to
show the site to anyone.

## How deploys work

Vercel (Hobby, team `ultracoder2`, project `pawllo`) is connected to the
GitHub repo. **Every push to `main` auto-deploys** to
https://pawllo.vercel.app. Env vars are set in Vercel project settings
(Production + Preview). No manual deploy step.

Muse pushes via snapshot commits (no local git remote workflow);
sync record: `~/workspace/pawllo.muse-github-snapshot-sync.json`.

## Running schema SQL

1. supabase.com → Continue with GitHub (ultracoder2) → project **Pawllo**.
2. **SQL Editor → New query**, paste the needed SQL (full file:
   `supabase/schema.sql` — it is idempotent, re-running is safe).
3. **Run**, expect "Success. No rows returned". Confirm destructive-
   operation prompts when they appear (drop policy statements).
4. Verify in **Table Editor** (tables/rows) and/or by querying the API.

## Common errors

| Symptom | Cause | Fix |
|---|---|---|
| `permission denied for table pets` (42501) | Tables + RLS exist but API roles lack table privileges | Run the GRANT statements at the end of `supabase/schema.sql` |
| Magic-link login loops / redirects to wrong place / "redirect URL not allowed" | Supabase Auth URL config doesn't match origin | Authentication → URL Configuration: Site URL `https://pawllo.vercel.app`, redirect URLs `https://pawllo.vercel.app/auth/callback` and `http://localhost:3000/auth/callback` |
| Photo upload fails, bucket not found | `pet-photos` storage bucket/policies not created | Run the storage block in `supabase/schema.sql` |
| Claim Truffle/Waffle fails with RLS error | "pets claim unowned" policy missing | Run the claim-policy block in `supabase/schema.sql` |
| Waitlist/feed shows "not connected" locally | `.env.local` missing or dev server not restarted | Create `.env.local` (above), restart `npm run dev` |
| Supabase sign-in rejects email/password | Account was created via GitHub; there is no account password | Use "Continue with GitHub" (ultracoder2) |
| Free Supabase project paused | Free projects pause after ~1 week of inactivity | Unpause from the Supabase dashboard |

## Security rules

- **Never commit `.env.local`** or any secret. The publishable/anon key is
  public by design (RLS protects data); the **`service_role`/secret key
  must never** be in code, chat, or the repo.
- **Database password:** it was pasted in chat on Dec 17, 2026 — reset
  advised (Supabase → Project Settings → Database). Do not paste
  passwords in chat; use the Secure Vault entry card.
- The saved Secure Vault login for supabase.com is that **database
  password with a label, not account credentials** — it cannot sign in.
  Dashboard access is via GitHub (ultracoder2). Replace the vault entry
  if a real account login is ever created.
- Repo is **public**: assume anything committed is world-readable.
- Public missing-pet alerts show approximate area only (~1 km rounding),
  never exact home addresses; contact info is revealed on tap.
