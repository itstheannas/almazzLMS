<p align="center">
  <img src="src/app/icon.svg" width="56" alt="Almazz" />
</p>

<h1 align="center">Almazz LMS</h1>

<p align="center">
  The online platform of <strong>Almazz English Academy</strong> — IELTS courses,
  recorded lessons, live classes, daily homework, computer-delivered practice
  and examiner-style feedback, on a free-tier-friendly stack.
</p>

---

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4, custom Almazz design system (Poppins, self-hosted) |
| Backend | Supabase — Postgres, Auth, Row Level Security |
| Validation | Zod (shared between forms and server actions) |
| Hosting | Vercel free tier (or Netlify) + Supabase free tier |

No paid services are required. Video stays on YouTube (unlisted) / Google
Drive / Telegram; live classes use Google Meet / Zoom / Telegram links.

## Quickstart

**1. Create a Supabase project** at [supabase.com](https://supabase.com) (free tier is fine).

**2. Run the migrations** — in the Supabase Dashboard open **SQL Editor** and run
the three files from `supabase/migrations/`, **in order**:

1. `0001_init.sql` — schema: 22 tables, constraints, triggers
2. `0002_rls.sql` — Row Level Security: helper functions + every policy
3. `0003_functions.sql` — RPCs: race-safe speaking-slot booking, audit log

> Order matters: `0002` references tables from `0001`, `0003` references both.
> Alternatively, with the Supabase CLI: `supabase db push`.

**3. Configure environment**

```bash
cp .env.example .env.local
# fill in the three values from Project Settings → API
```

**4. Install & seed demo data**

```bash
npm install
npm run seed     # creates demo users, a course, lessons, homework, slots
```

**5. Run**

```bash
npm run dev      # http://localhost:3000
```

## Demo sign-ins (after seeding)

| Role | Email | Password |
|---|---|---|
| Admin | `jahongir@almazz.uz` | `Almazz!Admin2026` |
| Teacher | `dilnoza@almazz.uz` | `Almazz!Teach2026` |
| Student | `aziz@example.com` | `Almazz!Study2026` |
| Student | `madina@example.com` | `Almazz!Study2026` |

Seeded lesson/meeting URLs are placeholders — swap in real links from the UI.
Change all demo passwords before inviting real students.

## Project structure

```
supabase/migrations/   0001 schema · 0002 RLS · 0003 RPCs  (the data contract)
scripts/seed.ts        idempotent demo seed (service role, local only)
src/
  app/                 routes: landing, auth, (app) gated area
  components/          brand/ (logo, triangles, band diamonds) · ui/ · app/
  features/            auth, profile, courses, people — actions + components
  lib/                 supabase clients, permissions, validation (Zod)
  proxy.ts             Next 16 proxy (session refresh + route gating)
docs/                  architecture · database · design-system · roadmap ·
                       deployment · integrations
```

## How accounts work

There is **no public sign-up**. Admins create accounts at **Admin → People**;
a one-time temporary password is shown to hand to the person, who signs in
and changes it on their profile page. Roles: `admin`, `teacher`, `student` —
enforced twice (UI checks + database RLS).

## Documentation

- [`docs/architecture.md`](docs/architecture.md) — decisions and trade-offs
- [`docs/security.md`](docs/security.md) — threat model, RLS guarantees, CSP, verified assertions
- [`docs/database.md`](docs/database.md) — schema walkthrough + RLS matrix
- [`docs/design-system.md`](docs/design-system.md) — the Almazz visual language
- [`docs/roadmap.md`](docs/roadmap.md) — phase status (this release: 0–2)
- [`docs/deployment.md`](docs/deployment.md) — Vercel + Supabase, step by step
- [`docs/integrations.md`](docs/integrations.md) — Meet/Zoom/Telegram on $0

## What works in this release (Phases 0–8)

Branded landing + login + password reset · role-gated dashboards (admin /
teacher / student) · admin people management with temp-password provisioning ·
course CRUD, teacher assignment, student enrollment · **module & lesson
builder** with drafts, ordering and DB-enforced unlock times · **lesson player**
with safe in-app YouTube/Drive embeds and animated watch tracking · **live
class scheduling** with live-now states, join links and recordings ·
**course announcements** · **homework composer** with IELTS question
sections and staff-only answer keys · **student submission workspace** with
draft → submit → marked states (DB-locked after submit) · **teacher grading**
with score, feedback and reopen · due/overdue chips everywhere · **CDI paper
importer** — paste a paper test, write in the strict **Almazz Paper Format**
(`docs/paper-format.md`, line-numbered errors, guaranteed conversion), or
upload a static HTML mock and it becomes sections, passages, typed questions
and answer keys, reviewed before commit · **CDI test player** — full-screen timed exam room with countdown diamond,
autosave, instant server-side marking and per-question review · **archive &
duplication** — status filters plus one-click deep course copy ·
**writing studio** — distraction-free writing room with a diamond word
meter, server-counted words, autosave and submit-to-lock; teachers grade on
the four IELTS criteria with the overall band computed in the database,
publish feedback when ready, or return the essay for another attempt ·
**speaking studio** — teachers publish bookable slots (seats, platform,
join link), students book first-come through a locked database function,
cancel up to 2 hours before, and receive four-criterion speaking feedback
with the overall band computed in Postgres; attendance and no-shows tracked
per seat · **resources library** — typed course materials (vocab lists, model
answers, slides, audio) with skill tags · **progress analytics** — per-skill
averages for every student and a one-screen cohort table for teachers,
computed from marked work only · **audit log viewer** — admins see the
append-only trail of bookings, cancellations and account actions ·
**trilingual interface** — the
entire UI (navigation, forms, toasts, dates, plural rules) ships in Uzbek,
English and Russian with a one-click UZ / EN / RU switcher; Uzbek is the
default and one constant changes that · full database contract (all 22 tables
+ RLS + booking RPC) for every later phase · **timed CDI test player** —
Reading/Listening sets run in a full-screen exam room with a countdown
diamond, autosave-and-resume, auto-submit at 00:00 and **instant server-side
marking** with keys and explanations in the result review · **course
archive & reuse** — status filters on the course list and one-click deep
duplication that clones lessons, homework, questions and answer keys into a
fresh draft cohort.

Writing marking and speaking booking ship in Phases 6–7 — the schema,
security and seed data for them are already live. See `docs/roadmap.md`.

## Code conventions

The codebase carries **no inline comments** — names are the documentation in
code, and every piece of rationale lives in `docs/`. TypeScript is strict,
all inputs cross a Zod boundary, and security claims in `docs/security.md`
are backed by an automated assertion suite run against real Postgres.

## License notes

Poppins is bundled under the SIL Open Font License 1.1 (`src/app/fonts/`).
Brand assets belong to Almazz English Academy.
