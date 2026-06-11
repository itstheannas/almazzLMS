# Deployment — Vercel + Supabase, free tier

Total monthly cost: **$0**. ~20 minutes the first time.

## 1. Supabase (database + auth)

1. Create a project at [supabase.com](https://supabase.com) → choose a region
   close to Uzbekistan (Frankfurt `eu-central-1` or Mumbai `ap-south-1` work
   well) and a strong DB password.
2. **SQL Editor** → run, in order:
   `0001_init.sql` → `0002_rls.sql` → `0003_functions.sql`
   (paste each file's contents, Run, confirm "Success").
3. **Authentication → Providers**: keep **Email** enabled. Disable signups:
   *Authentication → Settings → "Allow new users to sign up" → OFF.*
   (Accounts are provisioned by the admin via the service role, which is not
   affected by this switch.)
4. **Authentication → URL Configuration**: set *Site URL* to your production
   URL (add it again after step 2 of Vercel below), and add
   `https://YOUR-DOMAIN/auth/callback` to *Redirect URLs* — password-reset
   links land there. Add `http://localhost:3000/auth/callback` for local dev.
5. Copy from **Project Settings → API**: Project URL, `anon` key,
   `service_role` key.

## 2. Vercel (app)

1. Push the repo to GitHub, then **vercel.com → New Project → Import**.
   Framework auto-detects Next.js; defaults are correct.
2. **Environment Variables** (Production + Preview + Development):

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role key — **never** `NEXT_PUBLIC_` |
   | `NEXT_PUBLIC_SITE_URL` | your canonical URL, e.g. `https://lms.almazz.uz` — pins password-reset links to the right origin |

3. Deploy. Then go back to Supabase URL Configuration and make sure the final
   `*.vercel.app` (or custom) domain is the Site URL / in Redirect URLs.

## 3. Seed (one time, from your machine)

```bash
cp .env.example .env.local   # paste the same three values
npm install
npm run seed
```

Sign in as `jahongir@almazz.uz` / `Almazz!Admin2026`, then immediately:
change the admin password (Profile page), replace placeholder lesson/meeting
links, and create real teacher/student accounts under **Admin → People**.
Demo students use `example.com` addresses — deactivate or ignore them in
production.

## Free-tier limits that actually matter

| Limit | Free tier | Why it's fine here |
|---|---|---|
| Supabase DB | 500 MB | Text-only rows (links, answers, feedback) — years of headroom for one academy. |
| Supabase project pause | after ~1 week with no traffic | Daily student logins prevent it; if paused, one dashboard click resumes. |
| Built-in auth emails | a few per hour | Only used for password resets. Attach custom SMTP (e.g. Resend free tier) in Auth → SMTP if it pinches. |
| Vercel bandwidth | 100 GB/mo | Video never touches Vercel — it lives on YouTube/Drive/Telegram. |

## Custom domain (optional)

Vercel → Project → Domains → add `lms.almazz.uz`, create the CNAME it shows
at your DNS provider, wait for the cert, update Supabase Site URL.

## Updating

Push to `main` → Vercel auto-deploys. Database changes ship as **new**
numbered migration files run in the SQL editor — never edit `0001–0003`
retroactively.

## If something's off

- **Preview toolbar missing on Vercel previews** → expected: the strict
  Content-Security-Policy blocks Vercel's injected toolbar; production is
  unaffected.
- **Redirect loop / instantly signed out** → URL Configuration doesn't match
  the deployed domain, or env vars missing in Vercel.
- **"Invalid API key"** → anon key pasted into the service var or vice versa.
- **Reset email never arrives** → check Supabase Auth logs; hourly email cap.
- **`new row violates row-level security`** → expected: it means RLS blocked
  an action that role isn't allowed to do; check who's signed in before
  suspecting a bug.
