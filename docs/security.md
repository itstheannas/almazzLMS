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
