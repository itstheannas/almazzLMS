# Deployment — Cloudflare Workers + Supabase, free tier

Total monthly cost: **$0**. About 20 minutes the first time.

The app is a Next.js 16 application built by [OpenNext](https://opennext.js.org/cloudflare)
into a single Cloudflare Worker. `npm run deploy` builds it and ships it.

## 1. Supabase (database + auth)

1. Create a project at [supabase.com](https://supabase.com) → choose a region
   close to Uzbekistan (Frankfurt `eu-central-1` or Mumbai `ap-south-1` work
   well) and a strong DB password.
2. **SQL Editor** → run every file in `supabase/migrations/` in filename order,
   `0001` through `0007` (paste each file's contents, Run, confirm "Success").
   Order matters: `0002` references tables created by `0001`, and `0003`
   references both. With the Supabase CLI, `supabase db push` does the same.
3. **Authentication → Providers**: keep **Email** enabled. Disable signups:
   *Authentication → Settings → "Allow new users to sign up" → OFF.*
   (Accounts are provisioned by the admin via the service role, which is not
   affected by this switch.)
4. **Authentication → URL Configuration**: set *Site URL* to your production
   URL (add it again after the Cloudflare step below), and add
   `https://YOUR-DOMAIN/auth/callback` to *Redirect URLs* — password-reset
   links land there. Add `http://localhost:3000/auth/callback` for local dev.
5. Copy from **Project Settings → API**: Project URL, `anon` key,
   `service_role` key.

## 2. Cloudflare (app)

The Worker is configured in [`wrangler.jsonc`](../wrangler.jsonc): it is named
`almazzlms`, serves static assets through the `ASSETS` binding, and holds a
`WORKER_SELF_REFERENCE` service binding the incremental cache uses to call back
into itself. If you rename the Worker, **both** the `name` and that service
binding change together — otherwise every self-invocation resolves to a service
that no longer exists.

1. Authenticate once:

   ```bash
   npx wrangler login
   ```

2. Set the variables. The three `NEXT_PUBLIC_` values are compiled into the
   client bundle at build time, so they must exist in the environment that runs
   the build — `.env.local` on the machine that deploys, or the CI environment:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key |
   | `NEXT_PUBLIC_SITE_URL` | the canonical URL of *your* deployment — the `*.workers.dev` address Cloudflare gives you, or a custom domain. Pins password-reset links to the right origin. |

   The service role key is a **runtime secret**, never a build variable and
   never prefixed `NEXT_PUBLIC_` — it bypasses Row Level Security entirely:

   ```bash
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   ```

3. Preview against the real Worker runtime, then ship:

   ```bash
   npm run preview
   npm run deploy
   ```

4. Go back to Supabase → URL Configuration and make sure the deployed domain is
   the Site URL and appears in Redirect URLs.

## 3. Seed (one time, from your machine)

```bash
cp .env.example .env.local   # paste the same four values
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
| Workers requests | 100,000 / day | Video never touches the Worker — it lives on YouTube/Drive/Telegram. |

## Custom domain (optional)

The Worker is reachable on its `*.workers.dev` address as soon as it deploys.
To put it on a domain of your own: Cloudflare dashboard → **Workers & Pages** →
`almazzlms` → **Settings** → **Domains & Routes** → add the hostname. If the
zone is already on Cloudflare the DNS record is created for you. Then update
`NEXT_PUBLIC_SITE_URL` and the Supabase Site URL to match.

## Updating

Database changes ship as **new** numbered migration files run in the SQL
editor — never edit a migration that has already shipped, because production
has run it and the file is the only record of what it did. Then `npm run deploy`.

## If something's off

- **Redirect loop / instantly signed out** → URL Configuration doesn't match
  the deployed domain, or the `NEXT_PUBLIC_` variables were missing from the
  build environment and are `undefined` in the bundle.
- **"Invalid API key"** → anon key pasted into the service var or vice versa.
- **Session refresh and the CSP nonce stop applying** → the guard has to be
  `src/middleware.ts` exporting `middleware`. Under Next 16's `proxy` name it
  builds cleanly but the Cloudflare adapter never bundles it, so it silently
  stops running.
- **Self-invocation errors after a rename** → `name` and the
  `WORKER_SELF_REFERENCE` service in `wrangler.jsonc` have drifted apart.
- **Reset email never arrives** → check Supabase Auth logs; hourly email cap.
- **`new row violates row-level security`** → expected: it means RLS blocked
  an action that role isn't allowed to do; check who's signed in before
  suspecting a bug.
