# Integrations — video & live classes on $0

The platform's rule: **store links, not media**. The academy keeps using the
free tools it already knows; the LMS organizes them, gates them by enrollment,
and tracks what happens around them.

## Recorded lessons

| Source | How | Notes |
|---|---|---|
| **YouTube unlisted** (recommended) | Upload → visibility *Unlisted* → paste watch URL into the lesson | Free unlimited streaming, adaptive quality, fast in UZ. Unlisted = anyone *with the link* can view; the LMS only reveals links to enrolled students, which is the agreed trade-off. Avoid *Private* (requires per-account Google sharing). |
| **Google Drive** | Share → *Anyone with the link, Viewer* → paste | 15 GB free pool; preview streaming is weaker than YouTube. Good for PDFs/slides via `resources`. |
| **Telegram** | Post video to a private channel → copy message link | Free and familiar; viewer must be a channel member, so keep the channel invite inside the course description. |

The `lessons.content_type` field records which source a link is, so the UI
can show the right icon/instructions per platform.

## Live classes (Phase 3 UI, manual links)

Teacher creates a session in the LMS and pastes a join link:

- **Google Meet** — meet.new with a normal Google account: free 60-min group
  calls (1:1 calls effectively unlimited). For a 90-min class, schedule two
  back-to-back sessions or simply start a new Meet — the LMS shows both links.
- **Zoom free** — 40-min cap on group meetings; fine for short formats,
  otherwise prefer Meet.
- **Telegram group video chat** — no hard time cap, screen share included;
  best where students are already in the course's Telegram group.

After class, the teacher pastes the **recording link** (YouTube unlisted is
the best home for recordings too) into the session's `recording_url`.

## Speaking 1:1 slots (Phase 7 UI; schema live now)

Slots carry their own `platform` + `join_url`. Recommended: one **reusable**
Meet link per teacher (personal meeting room) pasted into every slot —
zero scheduling overhead, and 1:1 Meets have no meaningful time limit.

## Notifications (today → later)

- **Today ($0, zero code):** announcements live in the LMS; the teacher
  cross-posts to the existing course Telegram group. Honest and effective.
- **Phase 9 option — Telegram bot:** a free Bot API token + one route handler
  on the Worker. On `announcement` insert (Supabase webhook → route), the
  bot posts to the course group. ~50 lines; no paid services.
- Email notifications stay off until custom SMTP exists (see deployment doc).

## Calendar (Phase 9, optional)

Two free options when manual links feel limiting:

1. **Calendar-first:** teachers create events in Google Calendar with Meet
   attached and paste the Meet link into the LMS (manual but reliable —
   recommended first).
2. **API-first:** a Google Cloud OAuth app (free) lets the LMS create
   Calendar events with `conferenceData` (auto-Meet links) via a server
   action. Requires Google verification for external users — worth it only
   if the academy standardizes on Google accounts.

## Explicitly out

File uploads to Supabase Storage (1 GB free cap would force quality limits —
links are better), paid video SDKs (Mux/Stream), Zoom paid plans, SMS
gateways. Revisit only if requirements change.
