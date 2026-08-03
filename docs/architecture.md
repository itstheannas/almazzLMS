# Architecture

How Almazz LMS is put together, and why.

## Goals that shaped everything

1. **$0 to run.** Supabase free tier + Cloudflare Workers free tier. Video and live
   classes ride on services the academy already uses (YouTube, Drive,
   Telegram, Meet, Zoom) as *links*, never as hosted files.
2. **Security lives in the database.** The UI is a convenience; Row Level
   Security is the law. Even a buggy or malicious client cannot read another
   student's data, see answer keys, or double-book a speaking slot.
3. **Small surface, long contract.** The *entire* database was final before the
   first screen was built: 22 tables, every policy, the booking RPC. Phases add
   screens, not migrations-that-rewrite-history.

## The big picture

```
Browser ──► Next.js 16 (Cloudflare Worker, built by OpenNext)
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

- `src/middleware.ts` runs on every request: generates a per-request CSP nonce,
  applies the full security-header suite (see `docs/security.md`), refreshes the
  Supabase session cookie and redirects signed-out visitors away from `(app)`
  routes. Public paths: `/`, `/login`, `/forgot-password`, `/terms`,
  `/privacy`, `/auth/*`.

  Next 16 renames this concept to `proxy`, and the file was briefly called
  `src/proxy.ts`. It is back to `middleware.ts` because that is what the
  Cloudflare adapter bundles — under the other name it builds cleanly and
  silently never runs.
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

## Internationalization (uz / en / ru)

Hand-rolled, typed, and cookie-based — no i18n library, no URL prefixes, so
every deployed URL is unchanged and the auth/CSP middleware stays untouched.

- `src/lib/i18n/config.ts` holds the locale list, the `almazz_locale` cookie
  name, `DEFAULT_LOCALE` (currently `uz`), Intl tags per locale, a
  `plural()` helper backed by `Intl.PluralRules` (Russian needs one/few/many),
  and `fill()` for `{placeholder}` templates.
- `dictionaries/en.ts` is the single source of truth. Its shape is exported as
  `type Dict = Widen<typeof en>` — a mapped type that widens every leaf to
  `string` while preserving the exact key tree. `uz.ts` and `ru.ts` end with
  `satisfies Dict`, so a missing, extra, or misplaced key in any translation is
  a **compile error**, not a runtime surprise.
- Server components call `getI18n()` (a cookie read, request-scoped); client
  components consume the active dictionary through `I18nProvider` mounted in
  the root layout — only the active locale's strings cross the wire.
- Server **actions** also call `getI18n()`, so success and error toasts come
  back in the user's language.
- Dates render through `Intl.DateTimeFormat` with the locale's tag (uz-UZ /
  en-GB / ru-RU) pinned to Asia/Tashkent; durations ("in 3 days") go through
  dictionary plural forms. `date-fns` was removed from the app entirely.
- Switching locale is a server action that sets the httpOnly cookie and
  revalidates the layout — one click, whole app re-renders in the new
  language.

## Scalability posture

The app is a stateless Next.js deployment in front of Supabase; horizontal
scaling is "run more instances". The data layer was built for scale from
migration `0001`: **30 indexes** cover every hot path — all enrollment,
course-membership, lesson, progress, session, homework, submission, writing,
speaking, announcement, and audit foreign keys, several as partial indexes on
the active/published subsets that queries actually hit. Row Level Security
does authorization in the database, so adding app servers never multiplies
trust. List queries are course-scoped (bounded by cohort size by
construction). When read volume eventually demands it, the next layers are
Next.js route-level caching for public pages and read replicas — nothing in
the current design blocks either.

## Import pipeline

Paper conversion is one shared brain with two intakes. `src/lib/import/`
holds the pure layer: `html-extract.ts` reduces an uploaded HTML mock to
plain text server-side (scripts, styles and frames are stripped; nothing is
ever rendered or stored), and `paper-parser.ts` turns paper text into a
structured draft — sections, passages, typed questions, normalised answer
keys — plus human-readable warnings. The draft round-trips through the
preview form as JSON and is **re-validated from zero** by
`lib/validation/import.ts` at commit, then written by
`features/homework/import-actions.ts` in homework → sets → questions → keys
order; any failure deletes the homework and the cascade removes the whole
tree. The parser has its own proof harness: `npx tsx scripts/parser-check.ts`
runs the fixtures in `scripts/fixtures/` and asserts types, keys, options and
warnings.

### Strict authoring format (APF)

Alongside the heuristic free-text parser sits `format-parser.ts` — a tiny
compiler for the Almazz Paper Format (see `docs/paper-format.md`). The
importer auto-detects `#paper` / `#section` / `#group` / `#type` markers and
routes to the strict parser, which either returns a perfect `ParsedPaper` or a
list of errors with exact line numbers. Both parsers feed the same review →
atomic-commit pipeline, so the strict path adds zero new write code.

## Test player & server-side marking

Objective marking is a pure TypeScript module (`src/lib/marking/engine.ts`)
proven by its own harness (`scripts/marking-check.ts`): one normalization
(case, spacing, surrounding punctuation, curly quotes), letter comparison for
MCQ, canonical tokens for TFNG/YNNG, and accept-list membership for text
types. Answer keys are unreadable to students by RLS, so the submit action
authorizes the request with the **user** client (own in-progress attempt on a
visible set), then reads keys and writes the marked result with the
**service** client. Migration `0004` backs this with column-guard triggers on
`homework_submissions`: clients cannot touch `started_at`, scores, breakdowns
or marking metadata — inserts are normalized, students may only move
`in_progress → submitted`, staff may grade but never rewrite answers, and the
service role (`auth.uid()` null) passes through. Time is enforced where the
clock can't be inspected: the deadline is `started_at + limit`, checked at
submit with a 90-second grace, and late attempts are marked but flagged in
`breakdown.meta`. The player route lives in a separate `(exam)` route group
so the exam screen escapes the app shell entirely while the middleware still
gates the path; the breakdown is stored at marking time so the review stays
historically accurate even if a teacher later edits a key.

## Writing studio

Writing is the first feature with **zero service-role usage**. Students save
drafts, submit, and read published feedback through their own session; the
combination of RLS (row scope) and migration-0005 guard triggers (column
scope + computed values) is sufficient authority, so there is simply no
privileged code path to defend. `word_count` and `overall_band` are computed
in Postgres; the TypeScript mirror in `src/lib/writing/engine.ts` exists only
so the writing room's word meter and the grading form's overall-band preview
can render live without a round trip — the database remains the source of
truth, and `scripts/writing-check.ts` pins the two implementations together.
The writing room lives in the `(exam)` route group like the test player: a
chrome-free, full-screen surface with its own brand-950 shell, autosave
every two seconds of quiet, and a diamond word-meter that fills toward the
task minimum. Feedback is drafted invisibly, published explicitly, and
returning an essay flips it back to a student-editable state while the
feedback returns to draft.

## Speaking studio

Speaking is the second zero-service-role feature, and the first built around
SECURITY DEFINER RPCs: bookings cannot be inserted by any client — the
`book_speaking_slot` function is the sole entrance, holding a row lock while
it checks status, timing, capacity and double-booking, so two students
racing for the last seat resolve correctly at the database level.
Cancellation mirrors it with an ownership check and a 2-hour cut-off. On top
of that, migration 0006 makes slot occupancy a derived fact: triggers
recount seats after every booking change and set `open`/`full` themselves,
which means the status chip a student sees is the database's own
conclusion, never a stale or spoofed flag. The speaking tab lives inside the
course page as a server component; the only client islands are the booking
buttons, the slot form, and the grading form with its live overall-band
preview — which reuses the writing engine's `overallBand` mirror, keeping a
single TypeScript implementation of IELTS rounding pinned to the single
Postgres implementation by `scripts/writing-check.ts`.

## Resources, progress & audit

The resources library reuses the schema that shipped in 0001 — typed
materials (`vocab`, `model_answer`, `slides`, `audio`…) with optional skill
tags, RLS-scoped to course members. Progress is deliberately schema-free:
the tab aggregates marked submissions, published writing bands and published
speaking bands at request time with a handful of indexed, column-trimmed
selects — at academy scale this is faster and simpler than maintaining
materialized counters, and it can never drift from the truth. The same
component serves both roles: students get four skill diamonds over their own
rows (RLS guarantees that's all they can ever aggregate), staff get the
cohort table over everyone. The audit viewer is a plain admin page over the
append-only `audit_logs` table.

## Course duplication

`duplicateCourseAction` is an admin-only deep copy through the service
client: course → modules → lessons → homework → question sets → questions →
answer keys, remapping ids at every level. Cohort-specific state is reset
(drip dates nulled, homework unpublished, due dates cleared, assigned date
set to today) and people-data is never copied. Any failed insert deletes the
new course, and the FK cascade removes everything created so far — the copy
is all-or-nothing.

## What deliberately isn't here

- **No file uploads** — links only, until a storage phase is justified.
- **No payments, no Firebase/Mongo, no Capacitor** — out of scope by spec.
- **No calendar APIs yet** — teachers paste Meet/Zoom/Telegram links
  (see `docs/integrations.md` for the Phase 9 options).
- **No client-side data fetching layer** (SWR/React Query) — RSC + actions
  cover Phase 0–2; revisit if live views need polling.
