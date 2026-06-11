# Security

The security posture of Almazz LMS, layer by layer. The codebase carries no
inline comments by convention — this document and `docs/database.md` are the
record of every security decision.

## Threat model

Assets: student personal data, homework answer keys, unpublished feedback,
account credentials. Adversaries considered: a malicious or curious student
with valid credentials, a compromised browser session, an unauthenticated
internet attacker, and a careless future code change. Out of scope: a
compromised Supabase/Vercel platform, and an attacker holding the service
role key (that key is the crown jewel — see *Secrets*).

## Layer 1 — Postgres is the authority

Authorization is enforced in the database, not the UI. The UI's role checks
are convenience; Row Level Security is the guarantee.

- **RLS enabled on all 22 tables**, policies built from `SECURITY DEFINER`
  helper predicates with pinned empty `search_path` (every definer function
  in all three migrations is pinned — verified 19/19).
- **Answer keys are structurally unreachable**: `question_answers` has no
  student policy. There is no filter to bypass; PostgREST returns nothing.
- **Privilege hardening** (end of `0002_rls.sql`): `anon` is revoked from
  all tables, sequences and functions, `CREATE` on `public` is revoked from
  `public`/`anon`/`authenticated`, and default privileges are altered so
  future objects inherit the same posture. Helper predicates are explicitly
  re-granted to `authenticated` only.
- **State-changing invariants live in RPCs**: direct `INSERT` on
  `speaking_bookings` and `audit_logs` is revoked; `book_speaking_slot()`
  takes a row lock and validates enrollment, capacity, overlap and
  duplicates atomically. `EXECUTE` is granted to `authenticated` only.
- **Anti-escalation trigger**: `protect_profile_fields` blocks non-admins
  from changing their own `role`, `status`, or `email`, even through a
  compromised client.

### Verified, not assumed

The migrations and the assertions above are exercised by an automated suite
(`qa` harness, run against PostgreSQL 16 with a Supabase-shaped stub) that
proves, as the `authenticated` role with a real JWT claim:

- students read zero rows from `question_answers`
- unenrolled students see no courses, questions, or enrollments
- self role-escalation raises and is rolled back
- direct booking inserts fail with `insufficient_privilege`
- double-booking is rejected; cancellation reopens a full slot
- the `anon` role can neither read tables nor execute RPCs
- a student edits their own homework submission only while `in_progress`;
  after submitting, further edits hit **zero rows** — the lock is the policy,
  not the UI
- a student cannot insert a submission for another student; an unenrolled
  student can neither create nor see any submission
- the course teacher reads the course's submissions and can mark them
- a student cannot create question sections; the importer's exact insert
  sequence (homework → set → question → key) succeeds as a course teacher,
  and deleting the homework cascades the entire tree away

## Layer 2 — Transport & browser

Set by `src/proxy.ts` on every HTML response (assets are exempt by matcher):

| Header | Value |
|---|---|
| `Content-Security-Policy` | nonce-based, see below |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` (production) |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` / `frame-ancestors` | `DENY` / `'none'` — no embedding |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | camera, microphone, geolocation, topics: all off |
| `Cross-Origin-Opener-Policy` | `same-origin` |

`poweredByHeader` is disabled in `next.config.ts`.

### Content Security Policy

A per-request nonce is generated in the proxy and threaded to Next.js via
request headers, so framework inline scripts carry the nonce automatically:

- `script-src 'nonce-…' 'strict-dynamic'` — only nonce-bearing scripts run
  in modern browsers; `'unsafe-inline' https:` exist solely as ignored
  fallbacks for legacy browsers.
- `default-src 'self'`; `object-src 'none'`; `base-uri 'self'`;
  `form-action 'self'`; `frame-src 'none'`.
- `connect-src` is pinned to the exact Supabase project origin (derived from
  env at runtime), plus `wss:` for future realtime.
- `style-src 'self' 'unsafe-inline'` — required by React style attributes
  and injected styles; script injection remains nonce-gated.
- Public pages export `dynamic = "force-dynamic"` so each response carries a
  fresh nonce.

- `frame-src` allows exactly two origins: `https://www.youtube-nocookie.com`
  and `https://drive.google.com`, for the lesson player. Embed URLs are never
  taken from teacher input directly — `src/lib/embeds.ts` parses the link,
  validates the host with strict equality and the video ID against a strict
  pattern, and rebuilds the iframe URL from the ID alone. Anything that
  doesn't parse becomes an outbound link, never a frame.

**Uploaded files** (the paper importer) are never stored and never rendered:
the file is read server-side, capped at 2 MB, reduced to plain text (scripts,
styles, iframes and SVG stripped before extraction), and only that text is
parsed. The resulting draft is re-validated with zod at commit time as if it
were untrusted input — because it is.

**Extension points** (change in `src/lib/security/headers.ts`): Phase 5 audio
may need `media-src` origins. Note the Vercel *preview* toolbar is blocked by
this CSP; production is unaffected.

## Layer 3 — Application

- **No public sign-up.** Accounts exist only through the admin's provisioning
  action, which is the single code path using the service role client
  (`src/lib/supabase/admin.ts`, guarded by `import "server-only"` so any
  client-side import fails the build).
- **Open-redirect protection**: every user-influenced redirect target passes
  through `safeInternalPath()` — must start with `/`, rejects `//`,
  backslashes, CR/LF and malformed encodings, with a post-decode re-check.
- **Host-header poisoning**: password-reset links are built from
  `NEXT_PUBLIC_SITE_URL` when configured (recommended in production),
  falling back to validated forwarded headers. Supabase's redirect
  allow-list is the second fence.
- **CSRF**: all mutations are Next.js Server Actions, which enforce
  same-origin (`Origin`/`Host`) checks and non-simple requests; there are no
  state-changing GET handlers. The only route handler (`/auth/callback`)
  performs a code exchange and sanitized redirect.
- **Input validation**: every form parses through shared Zod schemas on the
  server before any database call.
- **Enumeration resistance**: the password-reset action returns the same
  message whether or not the email exists; login errors don't distinguish
  unknown email from wrong password (Supabase's combined error is passed
  through generically). Unknown paths behave exactly like gated paths for
  unauthenticated visitors (redirect to login), so the route map can't be
  probed; signed-in users get the branded 404.
- **Session gating**: the proxy refreshes tokens and redirects
  unauthenticated requests; `requireUser()` re-checks server-side and locks
  out `status='inactive'` profiles on every request.

## Layer 2.5 — Submission column guards (migration 0004)

Row Level Security scopes *which rows* a student can touch; migration 0004
adds triggers that scope *which columns*. Without them, a student with the
anon key could extend their own timer or self-assign a score while a row was
still `in_progress`. The guards enforce, in the database: `started_at` is
immutable for every authenticated client; `score`, `max_score`, `breakdown`,
`auto_marked`, `marked_at`, `marked_by` and `feedback_summary` are writable
only by staff or the service role; student inserts are normalized
(`started_at := now()`, marking fields stripped, status limited to
`in_progress`/`submitted`); the only student status transition is
`in_progress → submitted`, which auto-stamps `submitted_at`; and staff can
grade but can never rewrite a student's `answers`. The service role
(`auth.uid()` is null) bypasses the guards — it is reachable only from server
actions that authorize first. Every one of these rules is asserted in the PG
harness before ship.

## Layer 2.6 — Writing guards (migration 0005)

The writing studio extends the same philosophy to essays, and goes one step
further: two values are **computed by Postgres itself** and cannot be
supplied by any client. `word_count` is derived from the essay text inside
the insert/update guards (`writing_word_count`), and the overall band is
derived from the four criterion scores with IELTS rounding
(`writing_overall_band`: average of TA/TR, CC, LR, GRA; .25 rounds up to the
half band, .75 up to the whole). Whatever number a request body carries for
either column is overwritten before the row lands.

What a hostile client — a student who opens devtools, lifts the anon key and
speaks PostgREST directly — runs into, with the exact harness assertion in
parentheses:

| Attempt | Result |
|---|---|
| Insert a submission pre-marked: `status='marked'`, `word_count=999`, forged `submitted_at`, `attempt_number=7` | Row lands as `draft`, word count recomputed from the text, `submitted_at` nulled, attempt renumbered server-side (asserted) |
| Update own row to `status='marked'` | `marking fields are set by Almazz, not the client` (raised) |
| Touch `submitted_at` directly | `submitted_at is set by Almazz, not the client` (raised) |
| Move a submission to another task / change `attempt_number` | `writing submission identity is immutable` (raised) |
| Edit the essay after submitting | RLS filters the row — zero rows updated; if RLS were ever misconfigured, the guard raises `answers are locked after submission` (both paths asserted) |
| Write a row into `writing_feedback` | RLS denies; the guard additionally raises `feedback is written by Almazz teachers only` (asserted) |
| Read the teacher's **draft** feedback | RLS returns nothing until `status='published'` (asserted) |

Staff are constrained too: a teacher's update that changes `text` raises
`student writing is read-only for staff` — marking can never silently rewrite
what the student wrote — and `teacher_id` on feedback is forced to
`auth.uid()`, so feedback is always attributed to its real author. The only
student-reachable transitions are `draft → submitted` and
`returned → submitted`, each stamping `submitted_at := now()` in the
database. Publishing feedback stamps `published_at` the same way.

## Layer 2.7 — Speaking guards (migration 0006)

Speaking starts from the strongest position in the codebase: direct `INSERT`
into `speaking_bookings` is **revoked from clients entirely** — the only way
a booking comes into existence is the `book_speaking_slot` SECURITY DEFINER
function, which locks the slot row, checks it is open and in the future,
checks capacity and double-booking, and writes an audit log. Cancellation is
the same: `cancel_speaking_booking` enforces ownership and the 2-hour window,
releases the seat, and logs. Migration 0006 closes what remains:

| Attempt | Result |
|---|---|
| Student updates their own booking to `attended` | No update policy exists for students — zero rows touched (asserted) |
| Move a booking to another slot / change `booked_at` | `booking identity is immutable` (raised) |
| Supply `cancelled_at` on an active booking | Normalized to `null` — the timestamp exists only when the database stamps it (asserted) |
| Staff revive a cancelled booking into a full slot | `this slot is already full` (raised) |
| Shrink a slot's capacity below its active bookings | `capacity cannot drop below active bookings` (raised) |
| Student writes a row into `speaking_feedback` | `feedback is written by Almazz teachers only` (raised) |
| Teacher submits feedback with a forged overall band of 9 | Overall recomputed from the four criteria — 6, 6, 6.5, 6.5 lands as 6.5 (asserted) |
| Feedback on a `no_show` or cancelled booking | `feedback is for attended sessions` (raised) |
| Student reads draft feedback | RLS returns nothing until published (asserted) |

Slot occupancy itself became a **computed value**: after every booking
change, a trigger recounts active seats (`booked` + `attended` both occupy)
and sets the slot to `open` or `full` accordingly — no client, staff
included, decides that label. Cancelling a slot cascades: every active
booking flips to `cancelled` with a database-stamped timestamp, in the same
transaction. The speaking overall band reuses the exact
`writing_overall_band` function, so one audited implementation of IELTS
rounding serves both studios.

## Layer 2.8 — Resources & audit (migration 0007)

Resources were already locked by RLS — students have no write path at all —
and migration 0007 adds the same authorship rule the feedback tables follow:
`created_by` is overwritten with the real authenticated author on insert, so
a material can never be attributed to someone who didn't add it (asserted in
the harness, including the student-insert raise `resources are added by
Almazz staff only`). The audit log was tamper-proof from day one: `insert`,
`update` and `delete` are revoked from every client, rows are written only
by SECURITY DEFINER functions, and only admins can read them. Phase 8 adds
the viewer, not the log — the trail of bookings, cancellations and account
actions has been accumulating since the first deploy.

## Secrets

| Secret | Exposure | Notes |
|---|---|---|
| `anon` key | public by design | useless beyond RLS + revokes allow |
| `service_role` key | server env only | bypasses RLS; provisioning + seed script only; rotate in Supabase dashboard if ever leaked |
| Temp passwords | shown once in admin UI | generated with `crypto`, format `Almazz-XXXX-XXXX`; users change them at first sign-in |

Nothing secret is committed: `.env*` is gitignored and `.env.example`
contains only empty keys (documented in `docs/deployment.md`).

## Delegated to the platform

Password hashing (bcrypt), token issuance/rotation, auth rate limiting and
recovery-link signing are Supabase Auth's job. TLS termination and DDoS
absorption are Vercel's. The app deliberately adds no parallel
implementations of any of these.

## Auditability

Sensitive transitions (bookings, cancellations) write to `audit_logs`
through the definer-only `log_audit()`; the table is insert-revoked and
admin-read-only. Provisioning and status changes are natural candidates to
log next as Phase 3+ actions land.

## Reporting

Suspected vulnerabilities: contact the academy admin privately; do not open
public issues with exploit details.
