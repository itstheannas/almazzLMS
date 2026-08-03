# Changelog

All notable changes to Almazz LMS. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Dates are the date the version was tagged.

## [1.1.0] — 2026-08-03

### Added

- **Terms of Service and Privacy Policy** at `/terms` and `/privacy`, public
  routes linked from the landing footer. The text is written against what the
  platform actually does — accounts are issued rather than opened, no payment
  is taken, nothing is tracked for advertising, and no coursework trains a
  model.
- **Noetivum attribution** in the landing footer and in `package.json`.
- **A proprietary `LICENSE`**, with carve-outs for Poppins under the SIL Open
  Font License and for the Almazz marks, which belong to the academy.
- **Continuous integration**: lint, build and typecheck on one job; the parser,
  marking and writing suites on another.
- **`npm run typecheck` and `npm test`**, wrapping checks that already existed.
- **`.env.example`**, which the README had referenced since the first commit
  while `.gitignore` swallowed it.
- Contributor scaffolding: issue forms, a pull request template, `CODEOWNERS`,
  Dependabot, `.editorconfig`, `.gitattributes` and `.nvmrc`.
- `CONTRIBUTING.md`, `SECURITY.md`, this changelog, and a documentation index.

### Changed

- The README was rewritten as a landing page: what the platform does for each
  role, a feature table, and a documentation index.
- `docs/deployment.md` now documents the Cloudflare Workers deployment the
  repository actually uses. It described Vercel, which the project moved off in
  v1.0.1.

### Fixed

- Documentation that contradicted the shipped product: the roadmap still
  described the writing studio, speaking booking and the trilingual interface
  as unbuilt, and the README still described the migration set as three files
  and the session guard as `src/proxy.ts`.

## [1.0.1] — 2026-06-12

### Added

- **Paper importer** — paste a paper test, write in the Almazz Paper Format, or
  upload a static HTML mock, and a deterministic parser turns it into sections,
  passages, typed questions and answer keys, with line-numbered errors and a
  review step before commit.
- **Exam room** — timed Reading and Listening sets in a full-screen player with
  a countdown, autosave and resume, auto-submit at 00:00, and instant
  server-side marking with keys and explanations.
- **Writing studio** — distraction-free room with a word meter counted on the
  server, four-criterion IELTS grading, overall band computed in Postgres, and
  a return-for-another-attempt flow.
- **Speaking studio** — teacher slot publishing, first-come student booking
  through a locked database function, a two-hour cancellation window,
  attendance tracking and four-criterion feedback.
- **Resources library**, **progress analytics** computed from marked work only,
  and an **admin audit-log viewer**.
- **Trilingual interface** in Uzbek, English and Russian across every surface,
  with compiler-enforced key parity between the three dictionaries.
- **Course archive and duplication** — status filters and one-click deep copy
  into a fresh draft cohort.
- Migrations `0004`–`0007`, adding the guard triggers that make these states
  database-enforced rather than interface-enforced.

### Changed

- Deployment moved from Vercel to Cloudflare Workers via OpenNext.
- The session guard is served from `src/middleware.ts` so the Cloudflare
  adapter bundles it; under the Next 16 `proxy` name it never ran on the
  deployed Worker, taking session refresh and the per-request CSP nonce with
  it.

## [0.4.0] — 2026-06-11

First release.

### Added

- Branded landing page, sign-in, and password reset.
- Invite-only accounts with admin-issued one-time temporary passwords, and
  role-gated dashboards for admins, teachers and students.
- Courses with draft, active and archived states, multi-teacher assignment and
  student enrolment.
- Module and lesson builder with drafts, ordering, database-enforced unlock
  times, in-app YouTube and Drive players, and watch tracking.
- Live class scheduling with live-now states, join links and recordings, plus
  course announcements.
- Homework composer with IELTS question sections and staff-only answer keys, a
  student workspace locked by the database on submit, and teacher grading with
  score, feedback and reopen.
- The complete data contract: 22 tables, Row Level Security on every one, and a
  race-safe speaking-slot booking function — migrations `0001`–`0003`.

[1.1.0]: https://github.com/itstheannas/almazzLMS/releases/tag/v1.1.0
[1.0.1]: https://github.com/itstheannas/almazzLMS/releases/tag/v1.0.1
[0.4.0]: https://github.com/itstheannas/almazzLMS/releases/tag/v0.4.0
