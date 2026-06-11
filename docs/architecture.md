# Architecture

How Almazz LMS is put together, and why.

## Goals that shaped everything

1. **$0 to run.** Supabase free tier + Vercel free tier. Video and live
   classes ride on services the academy already uses (YouTube, Drive,
   Telegram, Meet, Zoom) as *links*, never as hosted files.
2. **Security lives in the database.** The UI is a convenience; Row Level
   Security is the law. Even a buggy or malicious client cannot read another
   student's data, see answer keys, or double-book a speaking slot.
3. **Small surface, long contract.** This release ships Phases 0–2 of UI, but
   the *entire* database (all phases) is final: 22 tables, every policy, the
   booking RPC. Later phases add screens, not migrations-that-rewrite-history.

## The big picture

```
Browser ──► Next.js 16 (Vercel)
              │  Server Components  ── read via anon key + user JWT (RLS applies)
              │  Server Actions     ── writes via anon key + user JWT (RLS applies)
              │  Admin provisioning ── service role key (server-only module)
              ▼
            Supabase
              ├─ Auth (email/password, recovery links)
              ├─ Postgres + RLS  ◄── the actual authorization layer
              └─ SECURITY DEFINER RPCs (booking, audit)
```

### Request flow

- `src/proxy.ts` (Next 16's successor to middleware) runs on every request:
  generates a per-request CSP nonce, applies the full security-header suite
  (see `docs/security.md`), refreshes the Supabase session cookie and
  redirects signed-out visitors away from `(app)` routes. Public paths: `/`, `/login`, `/forgot-password`,
  `/auth/*`.
- `(app)/layout.tsx` calls `requireUser()` — loads the profile, bounces
  `status='inactive'` accounts to `/login?reason=inactive`.
- Role-specific pages call `requireRole('admin' | ...)`; the same checks are
  *re-enforced* by RLS, so a forged request still hits a wall in Postgres.

### Three Supabase clients (`src/lib/supabase/`)

| Client | Key | Where | Purpose |
|---|---|---|---|
| `client.ts` | anon | browser | rare client-side reads, auth events |
| `server.ts` | anon + user cookie | RSC / actions | all normal reads & writes — RLS applies |
| `admin.ts` | **service role** | server only (`import "server-only"`) | account provisioning; bypasses RLS by design |

The service client is used in exactly one feature (Admin → People) and one
script (`scripts/seed.ts`). It never touches a code path reachable with user
input beyond the validated "create person" form.

## Key decisions & trade-offs

**Profiles mirror `auth.users`.** `profiles.id = auth.users.id`; a
`handle_new_user` trigger creates the row from metadata set at provisioning.
One join key everywhere, no orphan accounts.

**Helper predicates over inline subqueries.** RLS policies call tiny
`SECURITY DEFINER` functions (`is_admin()`, `is_course_teacher(course_id)`,
`is_enrolled(course_id)`…). This avoids recursive-policy footguns (policies on
`profiles` querying `profiles`), keeps policies readable, and centralizes the
logic the whole matrix depends on.

**Answer keys live in their own table.** `questions` is student-readable for
published homework; `question_answers` has *no student policy at all*. The
shape of the schema, not application code, guarantees keys can't leak. Auto
marking (Phase 5) will read keys inside a definer RPC.

**Feedback has a publish gate.** `writing_feedback` / `speaking_feedback`
carry `status: draft | published`. Students' read policy filters on
`published`, so teachers can draft honestly and release when ready.

**Speaking booking is an RPC, not an insert.** Direct `INSERT` on
`speaking_bookings` is revoked. `book_speaking_slot()` locks the slot row
(`FOR UPDATE`), checks enrollment, capacity, time overlap and duplicates,
flips the slot to `full` when it fills, and writes an audit row — atomically.
Concurrency is solved where it must be: in the database.

**Admin-provisioned accounts, no SMTP.** Public sign-up is off. Admin creates
users via the service client with `email_confirm: true` and a generated
temporary password (`Almazz-XXXX-XXXX`) shown once in the UI. This sidesteps
free-tier email limits entirely; password *reset* still works via Supabase's
built-in recovery email for users who know their address.

**`text + CHECK` over Postgres enums** (except `app_role`). Course types,
statuses and skills will evolve; `ALTER TYPE` churn isn't worth it. The one
true enum is `app_role`, which the security model hangs off.

**Flat queries.** Pages fetch lists, then look up related profiles/titles in
a second keyed query, instead of deep PostgREST embeds. Slightly more code,
but strict TypeScript stays honest without generated types (a
`database.types.ts` via `supabase gen types` is a documented upgrade path).

**Validation is shared.** Every form posts to a Server Action that parses
with the same Zod schema the client used — `useActionState` returns field
errors. No API routes were needed for Phase 0–2; the only route handler is
`auth/callback` for recovery-link code exchange.

## Module map

```
src/features/<domain>/actions.ts      server actions (zod → supabase → redirect/state)
src/features/<domain>/components/     client forms & widgets for that domain
src/app/(app)/<route>/page.tsx        RSC: fetch + compose feature components
src/lib/permissions.ts                requireUser / requireRole / ROLE_HOME
src/lib/validation/                   zod schemas shared by client + server
```

Domains so far: `auth`, `profile`, `people`, `courses`, `lessons`,
`sessions`, `announcements`, `homework`. Phase 5+ adds `writing` and
`speaking` following the same shape — the conventions are the architecture.

## What deliberately isn't here

- **No file uploads** — links only, until a storage phase is justified.
- **No payments, no Firebase/Mongo, no Capacitor** — out of scope by spec.
- **No calendar APIs yet** — teachers paste Meet/Zoom/Telegram links
  (see `docs/integrations.md` for the Phase 9 options).
- **No client-side data fetching layer** (SWR/React Query) — RSC + actions
  cover Phase 0–2; revisit if live views need polling.
