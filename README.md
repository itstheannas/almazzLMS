<p align="center">
  <img src="src/app/icon.svg" width="56" alt="Almazz" />
</p>

<h1 align="center">Almazz LMS</h1>

<p align="center">
  The learning platform of <strong>Almazz English Academy</strong> — recorded
  lessons, live classes, daily homework, computer-delivered IELTS practice and
  examiner-style feedback, in Uzbek, English and Russian.
</p>

<p align="center">
  <a href="https://github.com/itstheannas/almazzLMS/actions/workflows/ci.yml">
    <img src="https://github.com/itstheannas/almazzLMS/actions/workflows/ci.yml/badge.svg" alt="CI" />
  </a>
  <img src="https://img.shields.io/badge/Next.js-16-000000" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6" alt="TypeScript strict" />
  <img src="https://img.shields.io/badge/licence-proprietary-8a1c1c" alt="Proprietary licence" />
</p>

> **Almazz LMS is a product of [Noetivum](https://github.com/itstheannas).**
> The attribution appears in the app footer and in the legal documents at
> [`/terms`](src/lib/legal.ts) and [`/privacy`](src/lib/legal.ts).

---

## What it does

**For students** — sign in to one place that holds the whole course: lessons
that unlock on schedule with video playing in-app, the live class timetable
with join links and recordings, homework with due dates that are honest about
being overdue, timed Reading and Listening mocks in a full-screen exam room,
a writing room that counts words the way an examiner does, and speaking slots
you book yourself. Every band score and every piece of feedback is on one
dashboard.

**For teachers** — build modules and lessons, schedule live classes, compose
homework with IELTS question sections and answer keys students cannot see,
import a paper test instead of retyping it, mark writing and speaking against
the four criteria, publish bookable speaking slots, and read a cohort table
that shows who is drifting before the mock does.

**For admins** — create accounts (there is no public sign-up), assign teachers,
enrol students, archive or duplicate a whole course for the next intake, and
read an append-only audit log of who changed what.

Everything runs on free tiers. Video stays on YouTube, Drive or Telegram;
live classes are Meet, Zoom or Telegram links.

---

## Shipped features

| Area | What works |
|---|---|
| **Accounts** | Invite-only. Admin provisions an account with a one-time temporary password; the person changes it on first sign-in. Roles `admin` / `teacher` / `student`, enforced twice — in the UI and again by Row Level Security. |
| **Courses** | CRUD with draft / active / archived states, multi-teacher assignment, student enrolment, status filters, and one-click deep duplication into a fresh draft cohort. |
| **Lessons** | Module and lesson builder with drafts, ordering, and unlock times enforced by the database. In-app YouTube and Drive players with watch tracking. |
| **Live classes** | Scheduling with live-now states, join links, recordings, and course announcements. |
| **Homework** | Composer with IELTS question sections and staff-only answer keys. Student workspace with draft → submit → marked states, locked by the database on submit. Teacher grading with score, feedback and reopen. |
| **Paper importer** | Paste a paper test, write in the strict [Almazz Paper Format](docs/paper-format.md), or upload a static HTML mock. A deterministic parser turns it into sections, passages, typed questions and answer keys, with line-numbered errors and a review step before anything is committed. |
| **Exam room** | Timed Reading and Listening sets in a full-screen player: countdown, autosave and resume, auto-submit at 00:00, and instant server-side marking with keys and explanations. |
| **Writing studio** | Distraction-free room with a word meter counted on the server, four-criterion IELTS grading, overall band computed in Postgres, and a return-for-another-attempt flow. |
| **Speaking studio** | Teachers publish slots with seats, platform and join link. Students book first-come through a locked database function, cancel up to two hours before, and receive four-criterion feedback. Attendance and no-shows tracked per seat. |
| **Resources** | Typed course materials — vocabulary lists, model answers, slides, audio — with skill tags. |
| **Progress** | Per-skill averages for every student and a one-screen cohort table for teachers, computed from marked work only. |
| **Audit log** | Admin viewer over the append-only trail of bookings, cancellations and account actions. |
| **Languages** | The entire interface — navigation, forms, toasts, dates, plural rules — in Uzbek, English and Russian, switchable in one click. Uzbek is the default; one constant changes that. |

Phases 0–8 are shipped. See [`docs/roadmap.md`](docs/roadmap.md) for phase
status and an honest list of current limitations.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 — App Router, Server Components, Server Actions |
| Language | TypeScript, strict |
| Styling | Tailwind CSS v4 over a hand-built design system (Poppins, self-hosted) |
| Backend | Supabase — Postgres, Auth, Row Level Security |
| Validation | Zod, shared between forms and server actions |
| Hosting | Cloudflare Workers via [OpenNext](https://opennext.js.org/cloudflare) |

No paid services are required.

---

## Quick start

**1. Create a Supabase project** at [supabase.com](https://supabase.com) — the
free tier is enough.

**2. Run the migrations.** In the Supabase dashboard open **SQL Editor** and run
every file in [`supabase/migrations/`](supabase/migrations) **in filename
order**, `0001` through `0007`. Order matters: `0002` references tables created
by `0001`, and `0003` references both. With the Supabase CLI, `supabase db push`
does the same thing.

**3. Configure the environment.**

```bash
cp .env.example .env.local
```

Fill in the four values — [`.env.example`](.env.example) documents which are
public by design and which one bypasses Row Level Security.

**4. Install and seed.**

```bash
npm install
npm run seed
```

The seed is idempotent and creates demo users, a course, lessons, homework and
speaking slots.

**5. Run.**

```bash
npm run dev
```

Open <http://localhost:3000>.

### Demo sign-ins

Created by `npm run seed`, for local development only.

| Role | Email | Password |
|---|---|---|
| Admin | `jahongir@almazz.uz` | `Almazz!Admin2026` |
| Teacher | `dilnoza@almazz.uz` | `Almazz!Teach2026` |
| Student | `aziz@example.com` | `Almazz!Study2026` |
| Student | `madina@example.com` | `Almazz!Study2026` |

Seeded lesson and meeting URLs are placeholders. Change every demo password
before a real student ever signs in.

---

## Quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` runs the paper parser against its fixtures, the marking engine
against the IELTS answer rules, and the writing word count and band
arithmetic. CI runs all four on every push and pull request.

## Deploying

```bash
npm run deploy
```

Builds with OpenNext and ships the Worker. See
[`docs/deployment.md`](docs/deployment.md) for provisioning, secrets and the
Supabase URL configuration.

---

## Project structure

```
supabase/migrations/   0001-0007 — schema, RLS, RPCs, guard triggers
scripts/               idempotent seed + the parser, marking and writing checks
src/
  app/                 routes: landing, auth, legal, (app) gated area, (exam) room
  components/          brand/ (logo, triangles, band diamonds) · ui/ · app/
  features/            one folder per domain — server actions + components
  lib/                 supabase clients, permissions, security headers,
                       validation (Zod), i18n dictionaries, legal text
  middleware.ts        session refresh, route gating, per-request CSP nonce
docs/                  architecture · database · security · design system ·
                       paper format · deployment · integrations · roadmap
```

## How accounts work

There is **no public sign-up**. Admins create accounts at **Admin → People**;
a one-time temporary password is shown to hand to the person, who signs in and
changes it on their profile page. Roles are `admin`, `teacher` and `student`,
and every role check exists twice — once in the interface, once in the database
as a Row Level Security policy. The interface check is convenience; the database
check is the one that matters.

## Code conventions

The codebase carries **no inline comments**: names are the documentation in
code, and rationale lives in [`docs/`](docs). TypeScript is strict, every input
crosses a Zod boundary before it reaches Postgres, and the security claims in
[`docs/security.md`](docs/security.md) are backed by an assertion suite run
against real Postgres.

New user-facing strings go into **all three** dictionaries in
`src/lib/i18n/dictionaries/`. The compiler enforces this — `uz` and `ru` are
declared `satisfies Dict`, so a missing key fails the build rather than
shipping an English string into an Uzbek interface.

## Documentation

| Document | What's in it |
|---|---|
| [`docs/architecture.md`](docs/architecture.md) | Decisions and the trade-offs behind them |
| [`docs/security.md`](docs/security.md) | Threat model, RLS guarantees, CSP, verified assertions |
| [`docs/database.md`](docs/database.md) | Schema walkthrough and the RLS matrix |
| [`docs/design-system.md`](docs/design-system.md) | The Almazz visual language |
| [`docs/paper-format.md`](docs/paper-format.md) | The strict authoring syntax the importer converts |
| [`docs/deployment.md`](docs/deployment.md) | Cloudflare and Supabase, step by step |
| [`docs/integrations.md`](docs/integrations.md) | Meet, Zoom and Telegram on $0 |
| [`docs/roadmap.md`](docs/roadmap.md) | Phase status and honest limitations |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How to work in this repository |
| [`SECURITY.md`](SECURITY.md) | How to report a vulnerability |
| [`CHANGELOG.md`](CHANGELOG.md) | What shipped, and when |

## Licence

© 2026 Noetivum. All rights reserved. This is proprietary software — see
[`LICENSE`](LICENSE). Not licensed for redistribution or reuse without written
permission.

Poppins is bundled under the SIL Open Font License 1.1. The Almazz name, logo
and brand assets belong to Almazz English Academy.
