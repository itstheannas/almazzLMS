# Roadmap

Phase status for Almazz LMS. **Important:** the database contract for *every*
phase — schema, RLS, RPCs, seed shapes — shipped up front in `0001–0003`. Later
phases are interface and server actions on top of a stable foundation;
`0004–0007` add only guard triggers that move a rule from the interface into
the database. No destructive migration has been needed, and none is planned.

| Phase | Scope | Status |
|---|---|---|
| 0 | Foundation: Next 16 + Supabase wiring, proxy/session gating, design system, brand components, full schema + RLS + RPCs | ✅ shipped |
| 1 | Auth & accounts: login, password reset, profile, admin people management with one-time temp passwords, active/inactive lock | ✅ shipped |
| 2 | Courses & membership: course CRUD (draft/active/archived), multi-teacher assignment, enrollment, role dashboards (admin/teacher/student), landing page | ✅ shipped |
| 3 | Lessons & live sessions UI: module/lesson builder, publish & drip, watch tracking from the player page, session scheduling + recording links, announcements UI | ✅ shipped |
| 4 | Homework core: teacher composer (general + question sets), student submission workspace, due/overdue states | ✅ shipped |
| 4.5 | CDI paper importer: paste a paper-based test or upload a static HTML mock → parsed into sections, passages, typed questions and answer keys, with a review-before-commit preview | ✅ shipped |
| 4.6 | Trilingual UI (uz / en / ru) across every surface — navigation, forms, toasts, dates, plurals — plus the Almazz Paper Format: a strict authoring syntax that converts to CDI deterministically with line-numbered errors, and a documented scalability posture | ✅ shipped |
| 5 | CDI test player: timed Reading/Listening runner with countdown, autosave and resume, server-side instant marking against `question_answers`, branded result review with keys & explanations, column-guard triggers (migration 0004), plus course archive filters and one-click deep course duplication | ✅ shipped |
| 6 | Writing studio: distraction-free writing room with server-counted words and autosave, IELTS four-criterion grading with the overall band computed in the database, draft → publish → return feedback flow, and guard triggers that lock essays after submission (migration 0005) | ✅ shipped |
| 7 | Speaking studio: teacher slot publisher (capacity, platform, join link), first-come student booking through the locked `book_speaking_slot` RPC, 2-hour cancellation window, attendance tracking, four-criterion speaking feedback with database-computed overall band, and guard triggers that make slot occupancy a computed value (migration 0006) | ✅ shipped |
| 8 | Resources library (typed materials with skill tags on every course), progress analytics (per-skill student averages and a staff cohort table computed from marked work only), and an admin audit-log viewer over the existing tamper-proof log (migration 0007) | ✅ shipped |
| 9 | Optional integrations: Google Calendar/Meet auto-links, Telegram bot notifications, generated typed client, storage uploads | ◻ optional |

## Honest current limitations

- The interface is fully trilingual, but **Zod field-validation messages stay
  English** (e.g. "Title is required"); chrome, toasts, and action results are
  localized. Localizing schema messages means threading the dictionary into
  every schema factory — queued behind the test player.
- **Browser-tab titles (page metadata) and the root global-error page stay
  English.** Metadata is rendered before the locale cookie matters for SEO,
  and the global-error page exists precisely for when the layout (and with it
  the i18n provider) has crashed.
- **Inline comments on essays aren't built yet.** The `writing_feedback`
  table already stores an `inline_comments` JSON array for paragraph-anchored
  notes; the UI ships criterion bands, strengths/weaknesses/action-plan and
  overall comments first.
- **One writing task per homework.** The schema allows several, but the UI
  reads the first by creation date; a Task 1 + Task 2 pair is two homework
  items for now.
- **Students see their latest attempt only.** Returned-and-resubmitted essays
  keep full attempt history in the database, but the interface surfaces the
  most recent one.
- **Under-length essays can be submitted** — deliberately. IELTS accepts and
  penalises short answers, so Almazz warns loudly (amber meter, explicit
  confirm) but does not block, mirroring exam reality.
- **Speaking slots can't be edited after publishing** — only cancelled (which
  also cancels every booking) or completed. Publish a corrected slot instead.
- **No automated reminders.** Booking confirmations live in the interface;
  Telegram/email nudges before a session are a later phase.
- **No recurring slots.** Each session is published individually for now.
- **Resources are links, not uploads.** Materials point to Drive, YouTube or
  any URL; native file storage (Supabase Storage buckets) is the natural next
  step if the academy outgrows Drive.
- **Resources have no draft state** — adding one publishes it to the course
  immediately; delete and re-add to correct mistakes.
- **Progress is averages, not trends.** The numbers are honest course-wide
  means over marked work; per-week trend lines need more history to be
  meaningful and are deliberately deferred.
- Uzbek ships in **Latin script**; a Cyrillic variant is a fourth dictionary
  file away if ever needed — the compiler enforces key parity automatically.
- The default language is **Uzbek**; change one constant
  (`DEFAULT_LOCALE` in `src/lib/i18n/config.ts`) to alter it. Users switch
  freely via the UZ / EN / RU pills (sidebar, login, landing).
- Database content — course titles, lesson names, homework text written by
  teachers — is author content and is not auto-translated.

- **No email invites** — by design (free tier, no SMTP). Admin hands the
  one-time temp password to the person directly. Password *reset* emails use
  Supabase's built-in sender (low daily limit; fine for a small academy —
  attach custom SMTP later if needed).
- Reading/Listening sets now run in the timed test player with instant
  server-side marking; **general** homework keeps the untimed draft → submit
  → teacher-mark flow on purpose. Submissions made *before* 0.7.0 have no
  per-question breakdown, so they display through the classic answer review.
- The player enforces time **server-side** with a 90-second grace window:
  late submissions are still marked but flagged. A "one listen only" rule for
  Listening cannot be enforced while audio opens as an external link.
- After a student submits, their answers are locked **by the database**, not
  just the UI — only a teacher's “Reopen” hands the draft back.
- The `matching` question type remains deferred (now to a player update);
  the other seven IELTS types compose, run and auto-mark today.
- Listening audio still opens as a link in a new tab; in-page audio needs a
  `media-src` CSP extension and a direct-file host, so it stays queued.
- Course duplication copies modules, lessons, homework, question sets,
  questions and answer keys (with explanations). It deliberately does **not**
  copy students, submissions, live sessions, announcements, or the unused
  `writing_tasks` / `resources` rows; drip dates are cleared and every copied
  homework lands unpublished.
- The paper importer is a **deterministic parser**, not an AI: it reads
  standard IELTS conventions (“Questions 1–7”, “Choose the correct letter”,
  TRUE/FALSE/NOT GIVEN instructions, an answer-key block at the end). The
  preview step with warnings exists precisely because unusual layouts need a
  human eye; anything it can't read imports as a warning, never silently.
- Importing reads text only — images, diagrams and audio inside an HTML mock
  don't transfer. Add audio links per section at the preview step; matching
  and labelling questions are still deferred (see the `matching` note above).
- Multi-answer questions (“Choose TWO letters”) import as single choice with
  a warning; split them or adjust after import.
- Watch tracking is an explicit, satisfying “Mark as watched” action on the
  player — automatic playback tracking would need the YouTube IFrame API and
  stays deferred.
- YouTube and Google Drive lessons play inside Almazz; Telegram and other
  links open in a new tab (those platforms don't allow embedding).
- Lesson-level unlock times (`available_from`) are enforced by RLS in the
  database; a module's “opens on” date is a display-level grouping cue for
  students on top of that.
- Live-class times are entered and shown in Uzbekistan time (UTC+5); the “Live now”
  state is computed at render time, so it appears on the next page load
  rather than ticking in real time.
- Single shared timezone (Asia/Tashkent assumed in copy); per-user TZ is a
  later nicety.
- **The legal documents at `/terms` and `/privacy` are English-only** — see
  `src/lib/legal.ts`. The surrounding chrome is trilingual like everything
  else, and the pages say so in the reader's language, but one authoritative
  legal text beats three that can drift apart.
