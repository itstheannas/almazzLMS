# Database

Postgres schema, security model and the reasoning behind both. The three
migrations in `supabase/migrations/` are the source of truth; this document
is the guided tour.

- `0001_init.sql` — types, 22 tables, constraints, indexes, triggers
- `0002_rls.sql` — helper predicates + every Row Level Security policy
- `0003_functions.sql` — `book_speaking_slot`, `cancel_speaking_booking`, `log_audit`

Run them in that order.

## Custom types

- `app_role` — enum `admin | teacher | student`. The one true enum; the whole
  security model keys off it.
- `band_score` — domain over `numeric(2,1)`, constrained to **0–9 in 0.5
  steps**. Used by every IELTS score column, so an 8.7 is impossible to store.

## Table groups

### Identity
| Table | Purpose |
|---|---|
| `profiles` | Mirrors `auth.users` (same `id`). Role, name, phone, `status` (`active`/`inactive` soft lock). Created by the `handle_new_user` trigger; a `protect_profile_fields` trigger blocks non-admins from changing their own `role`, `status`, or `email`. |

### Courses & membership
| Table | Purpose |
|---|---|
| `courses` | Title, slug, type/level/language (text+CHECK), dates, `live_days smallint[]`, capacity, `status: draft/active/archived`. |
| `course_teachers` | M:N teachers per course, `is_primary`, `role_label`. Unique per (course, teacher). |
| `enrollments` | M:N students per course, `status: active/completed/dropped`. Unique per (course, student). |

### Content
| Table | Purpose |
|---|---|
| `modules` | Ordered sections within a course (e.g. "Week 1"). |
| `lessons` | Recorded lessons: skill, `content_type` (youtube/google_drive/telegram/…), `recording_url`, `is_published`, optional `available_from` drip date. |
| `lesson_progress` | Per student per lesson: `watched`, `progress_percent`, notes. Unique per (lesson, student). |
| `resources` | Links/PDF references; `course_id NULL` means global library. |

### Live teaching
| Table | Purpose |
|---|---|
| `live_sessions` | Scheduled classes: platform, `join_url`, start/end, status, post-class `recording_url`. |
| `speaking_slots` | Teacher-published 1:1 slots: capacity, platform, `status: open/full/closed/completed/cancelled`. |
| `speaking_bookings` | Student bookings. **Inserts revoked** — only via the `book_speaking_slot` RPC. Partial unique index = one live booking per student per slot. |
| `speaking_feedback` | One per booking: FC/LR/GRA/Pronunciation + overall (`band_score`), comments, action plan, `draft/published` gate. |

### Homework & the question engine
| Table | Purpose |
|---|---|
| `homework` | Assignment shell: skill, `homework_type` (reading_set/listening_set/writing_task/…), due date, time limit, `grading: auto/teacher/hybrid`, `is_published`. |
| `question_sets` | A passage (reading) or audio link (listening) plus ordered questions. |
| `questions` | MVP types: `multiple_choice`, `true_false_ng`, `yes_no_ng`, `short_answer`, `fill_blank` (+ reserved: matching, sentence/summary completion). Options as JSONB. |
| `question_answers` | **The key vault.** PK = `question_id`, JSONB `correct_answer`, explanation. *No student policy exists on this table.* |
| `homework_submissions` | One attempt per student per homework: JSONB `answers`, status flow `in_progress → submitted → marked/returned`, score. |

### Writing
| Table | Purpose |
|---|---|
| `writing_tasks` | Task 1/Task 2 prompt, optional chart image URL, `min_words`. |
| `writing_submissions` | Student text, word count, draft → submitted flow. |
| `writing_feedback` | TA/TR + CC + LR + GRA bands (`band_score`), overall, inline comments JSONB, `draft/published` gate. |

### Communication & ops
| Table | Purpose |
|---|---|
| `announcements` | Global (`course_id NULL`) or per-course posts. |
| `audit_logs` | Append-only actions log; inserts only via `log_audit()` definer fn. |

Every mutable table has an `updated_at` trigger; hot paths are indexed
(upcoming sessions, active enrollments, due homework, booking lookups).

## Row Level Security

RLS is **enabled on all 22 tables**. Policies never inline raw subqueries;
they call `SECURITY DEFINER` helper predicates (defined in `0002`):

`is_admin()` · `is_teacher()` · `is_course_teacher(course)` ·
`is_enrolled(course)` · `can_access_course(course)` · `shares_course_with(user)`
· per-entity course resolvers (`homework_course(id)`, `lesson_course(id)`,
`slot_course(id)`, …) · `homework_visible_to_student(id)`.

Definer functions read with the function owner's rights, which breaks the
recursion trap (e.g. a `profiles` policy that needs to read `profiles`) and
keeps every policy one readable line.

### Who sees what (summary matrix)

| Table | Student | Teacher | Admin |
|---|---|---|---|
| profiles | own + people in shared courses | same | all + manage |
| courses | enrolled & non-draft | assigned (all statuses) | all + CRUD |
| course_teachers / enrollments | own course rows | assigned courses | all + manage |
| modules / resources | course members | + manage own courses | all |
| lessons | **published only**, enrolled | all in assigned + manage | all |
| lesson_progress | own (read/write) | read in assigned courses | all |
| live_sessions | course members | + manage | all |
| homework | **published only** | + manage | all |
| question_sets / questions | via published homework | + manage | all |
| **question_answers** | **— no access —** | read/manage | all |
| homework_submissions | own (start, edit while in progress) | read + mark in assigned | all |
| writing_tasks | via published homework | + manage | all |
| writing_submissions | own draft → submit | read + update in assigned | all |
| writing_feedback | **own & `published` only** | draft + manage | all |
| speaking_slots | course members | own slots + manage | all |
| speaking_bookings | own (insert **revoked** → RPC) | slot teacher: read, mark attendance | all |
| speaking_feedback | **own & `published` only** | slot teacher manage | all |
| announcements | global + own courses | + manage own courses | all |
| audit_logs | — | — | read (insert only via RPC) |

### Hard guarantees worth knowing

1. **Answer keys cannot reach a student session.** Not "are filtered" —
   there is no policy granting access, and PostgREST returns nothing without
   one.
2. **Draft feedback is invisible** to students until a teacher flips
   `status='published'` (the policy itself checks the column).
3. **Booking is race-safe.** `book_speaking_slot()` takes `FOR UPDATE` on the
   slot, then validates: slot open & future, caller is an enrolled *student*,
   capacity remaining, no duplicate live booking, no overlapping booking
   elsewhere. `cancel_speaking_booking()` lets students cancel up to 2 h
   before start (staff: anytime) and reopens a `full` slot.
4. **Grants are tight.** `anon` is revoked from every table, sequence and
   function, `CREATE` on `public` is revoked from all client roles, and
   default privileges carry the same posture to future objects. `EXECUTE`
   on the RPCs and helper predicates is granted to `authenticated` only.

## Conventions

- IDs: `uuid` via `gen_random_uuid()`; FKs cascade where the child is
  meaningless without the parent, `set null` where history should survive
  (e.g. lesson keeps existing if its teacher leaves).
- Status fields: `text` + `CHECK`, named consistently (`draft/active/archived`,
  `open/full/closed/…`).
- Time: `timestamptz` everywhere; calendar-only fields are `date`.
- JSONB where shape varies by type (`questions.options`,
  `question_answers.correct_answer`, `homework_submissions.answers`,
  `writing_feedback.inline_comments`, `audit_logs.metadata`).

## Typed client (upgrade path)

`src/types/database.ts` is hand-written for the tables Phase 0–2 touches.
When the Supabase CLI is part of the workflow:

```bash
supabase gen types typescript --project-id <ref> > src/types/database.types.ts
```

then thread `Database` through the three client factories.
