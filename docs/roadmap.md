# Roadmap

Phase status for Almazz LMS. **Important:** the database contract for *every*
phase (schema, RLS, RPCs, seed shapes) already shipped in `0001–0003`. Later
phases are UI + server actions on top of a stable foundation — no destructive
migrations planned.

| Phase | Scope | Status |
|---|---|---|
| 0 | Foundation: Next 16 + Supabase wiring, proxy/session gating, design system, brand components, full schema + RLS + RPCs | ✅ shipped |
| 1 | Auth & accounts: login, password reset, profile, admin people management with one-time temp passwords, active/inactive lock | ✅ shipped |
| 2 | Courses & membership: course CRUD (draft/active/archived), multi-teacher assignment, enrollment, role dashboards (admin/teacher/student), landing page | ✅ shipped |
| 3 | Lessons & live sessions UI: module/lesson builder, publish & drip, watch tracking from the player page, session scheduling + recording links, announcements UI | ✅ shipped |
| 4 | Homework core: teacher composer (general + question sets), student submission workspace, due/overdue states | ✅ shipped |
| 5 | CDI test player: timed Reading/Listening runner (MCQ, TFNG, short answer, gap fill), autosave, auto-marking RPC against `question_answers`, results review | ⏳ next |
| 6 | Writing studio: editor with live word count, draft/submit, teacher marking surface (TA/TR · CC · LR · GRA + overall + inline comments), publish gate | ⏳ |
| 7 | Speaking: teacher slot publisher, student booking UI (calls the existing `book_speaking_slot` RPC), cancellation, structured feedback forms | ⏳ |
| 8 | Resources library, richer analytics (per-skill progress, cohort overview), audit log viewer | ⏳ |
| 9 | Optional integrations: Google Calendar/Meet auto-links, Telegram bot notifications, generated typed client, storage uploads | ◻ optional |

## Honest current limitations

- **No email invites** — by design (free tier, no SMTP). Admin hands the
  one-time temp password to the person directly. Password *reset* emails use
  Supabase's built-in sender (low daily limit; fine for a small academy —
  attach custom SMTP later if needed).
- Homework answering is untimed in Phase 4 — students draft, save and submit
  at their own pace; the strict timer, autosave and instant auto-marking
  arrive with the Phase 5 test player. Until then teachers mark from the
  submissions panel (the answer key sits right next to each answer).
- After a student submits, their answers are locked **by the database**, not
  just the UI — only a teacher's “Reopen” hands the draft back.
- The `matching` question type is deferred to the Phase 5 player; the other
  seven IELTS types compose and collect today.
- Listening audio opens as a link in a new tab for now; in-page audio ships
  with the test player (needs a `media-src` CSP extension).
- Writing tasks display with an honest “Writing studio is coming” panel —
  teachers collect those directly until Phase 6.
- Watch tracking is an explicit, satisfying “Mark as watched” action on the
  player — automatic playback tracking would need the YouTube IFrame API and
  is a Phase 8+ candidate.
- YouTube and Google Drive lessons play inside Almazz; Telegram and other
  links open in a new tab (those platforms don't allow embedding).
- Lesson-level unlock times (`available_from`) are enforced by RLS in the
  database; a module's “opens on” date is a display-level grouping cue for
  students on top of that.
- Live-class times are entered and shown in Tashkent time; the “Live now”
  state is computed at render time, so it appears on the next page load
  rather than ticking in real time.
- Speaking slots exist and are race-safe in the DB; the booking UI is Phase 7.
- Single shared timezone (Asia/Tashkent assumed in copy); per-user TZ is a
  Phase 8+ nicety.
- UI is English-only for now; UZ/RU i18n is a candidate for Phase 9.
