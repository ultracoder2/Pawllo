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

## Google sign-in setup (one-time, owner only)

The "Continue with Google" button is in the code, but Google OAuth
needs a client ID/secret that only the account owner can create.
Until this is done the button shows "Google sign-in isn't switched
on yet — use the email link below" (magic link keeps working).

1. **Google Cloud Console** (console.cloud.google.com) → create/select
   a project → **APIs & Services → OAuth consent screen**: External,
   app name "Pawllo", support email, save (scopes: email/profile are
   enough; no verification needed for basic scopes).
2. **APIs & Services → Credentials → Create credentials → OAuth
   client ID** → type **Web application**, name "Pawllo".
   - Authorized JavaScript origins: `https://pawllo.vercel.app`
     (and `http://localhost:3000` for local dev).
   - Authorized redirect URI (exact):
     `https://wdtsqfkwuiuzqvaitrjb.supabase.co/auth/v1/callback`
3. Copy the **Client ID** and **Client secret**.
4. **Supabase dashboard** → project Pawllo → **Authentication →
   Providers → Google**: enable it, paste Client ID + Client secret,
   save. **Never commit the secret** — it lives only in Supabase.
5. Confirm **Authentication → URL Configuration** still has Site URL
   `https://pawllo.vercel.app` and redirect URLs
   `https://pawllo.vercel.app/auth/callback` +
   `http://localhost:3000/auth/callback` (the app passes
   `redirectTo=<origin>/auth/callback?next=/my-pets`).
6. Test: pawllo.vercel.app/login → Continue with Google → lands on
   /my-pets; first login seeds display name from the Google account.

## Push notifications setup (one-time, owner only)

Code shipped Dec 25, 2026. Until these steps are done the /alerts card
shows "isn't switched on yet" (or a save error) and sending no-ops —
nothing breaks.

1. **Unpause Supabase if needed:** free projects pause after ~1 week
   idle (alerts page showing "Couldn't load alerts: fetch failed" is
   the symptom). supabase.com → Continue with GitHub → project Pawllo →
   Restore/Unpause if prompted.
2. **Run the push SQL block:** SQL Editor → New query → paste the
   "Push notifications" block at the end of `supabase/schema.sql`
   (creates `push_subscriptions`, RLS, `push_notified_at`, two RPCs) →
   Run. Safe to re-run.
3. **Set VAPID env vars in Vercel:** a key pair was generated Dec 25,
   2026 into `~/workspace/pawllo/.env.local` on the Muse machine
   (gitignored; never paste the private key in chat). In Vercel →
   project pawllo → Settings → Environment Variables, add for
   **Production + Preview**, copying values from that file:
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`
   - `VAPID_SUBJECT` (mailto: address)
   Alternatively generate a fresh pair anywhere with
   `npx web-push generate-vapid-keys` and use those values in both
   Vercel and `.env.local` (public/private must match).
4. **Redeploy** (Vercel → Deployments → Redeploy, or push any commit)
   so the env vars take effect.
5. **Test:** sign in on pawllo.vercel.app/alerts → Turn on alerts
   (allow notifications) → from a second account/device nearby, report
   a pet missing → first device gets one notification; tapping it
   opens /alerts. iOS: install to home screen first (16.4+).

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
| "Google sign-in isn't switched on yet" on /login | Google provider not enabled in Supabase (or client ID/secret missing) | Do the one-time Google sign-in setup above; magic link works meanwhile |
| Google returns `redirect_uri_mismatch` | Google Cloud OAuth client redirect URI doesn't match Supabase | Set Authorized redirect URI to exactly `https://wdtsqfkwuiuzqvaitrjb.supabase.co/auth/v1/callback` |
| Photo upload fails, bucket not found | `pet-photos` storage bucket/policies not created | Run the storage block in `supabase/schema.sql` |
| Claim Truffle/Waffle fails with RLS error | "pets claim unowned" policy missing | Run the claim-policy block in `supabase/schema.sql` |
| Waitlist/feed shows "not connected" locally | `.env.local` missing or dev server not restarted | Create `.env.local` (above), restart `npm run dev` |
| Supabase sign-in rejects email/password | Account was created via GitHub; there is no account password | Use "Continue with GitHub" (ultracoder2) |
| Push card says "isn't switched on yet" | VAPID env vars missing in Vercel (or no redeploy since adding) | Push notifications setup steps 3–4 above |
| Turn on alerts fails saving subscription | Push SQL block not run yet | Push notifications setup step 2 above |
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
