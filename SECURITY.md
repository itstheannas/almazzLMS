# Security Policy

Almazz LMS holds coursework, band scores and account details for students, many
of them minors. We take reports seriously and we would rather hear about a
problem awkwardly than not at all.

## Reporting a vulnerability

**Do not open a public issue.**

Report privately through GitHub:
[open a security advisory](https://github.com/itstheannas/almazzLMS/security/advisories/new).
If you cannot use GitHub, reach Noetivum through the contact details Almazz
English Academy publishes.

Please include:

- What you found, and what an attacker could do with it.
- The steps to reproduce it — the smallest sequence that shows the problem.
- Whether you accessed, downloaded or retained any data that was not yours.

We will acknowledge your report, tell you what we find, and let you know when a
fix ships.

## Please do not

- Access, modify or download data belonging to another person. If you can
  demonstrate a flaw with your own account, stop there.
- Run automated scanners against the production deployment, or anything that
  degrades service for students who are mid-test.
- Use social engineering against academy staff or students.

Testing within these limits, reported privately, is welcome and we will not
pursue action over it.

## Scope

In scope: this repository and the deployed platform — authentication and
session handling, Row Level Security policies, the server actions in
`src/features/*/actions.ts`, the exam room's server-side marking and timing,
and the security headers built in `src/lib/security/`.

Out of scope: Supabase and Cloudflare themselves (report to those vendors), the
third-party platforms lesson content is hosted on, and findings that require an
already-compromised device or account.

## What we consider serious

- Any path that returns another student's submissions, essays, band scores or
  personal details.
- Any way for a student to read an answer key before a test is marked, or to
  alter their own score, timing, or a submission the database has locked.
- Privilege escalation between the `student`, `teacher` and `admin` roles.
- Anything that lets an unauthenticated request past `src/middleware.ts`.

## Supported versions

Only the currently deployed release is supported. Fixes ship forward on `main`;
there are no backports.
