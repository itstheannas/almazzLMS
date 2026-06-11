import {
  CalendarPlus,
  CirclePlay,
  ExternalLink,
  Link2,
  MonitorPlay,
  Send,
  Trash2,
  Video,
  VideoOff,
  type LucideIcon,
} from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  cancelSessionAction,
  deleteSessionAction,
} from "@/features/sessions/actions";
import {
  RecordingForm,
  SessionForm,
} from "@/features/sessions/components/session-forms";
import { SESSION_PLATFORMS } from "@/lib/validation/session";
import {
  formatDayTime,
  formatTime,
  partitionSessions,
  sessionPhase,
  untilLabel,
} from "@/lib/datetime";
import { isHttpUrl } from "@/lib/embeds";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import type { LiveSession, Profile } from "@/types/database";

const PLATFORM_ICONS: Record<string, LucideIcon> = {
  google_meet: Video,
  zoom: MonitorPlay,
  telegram: Send,
  other: Link2,
};

const platformLabel = (value: string) =>
  SESSION_PLATFORMS.find((p) => p.value === value)?.label ?? value;

function SessionCard({
  session,
  teacherName,
  isStaff,
  index,
}: {
  session: LiveSession;
  teacherName: string | null;
  isStaff: boolean;
  index: number;
}) {
  const phase =
    session.status === "cancelled"
      ? null
      : sessionPhase(session.scheduled_start, session.scheduled_end);
  const Icon = PLATFORM_ICONS[session.platform] ?? Link2;
  const joinable =
    session.status === "scheduled" &&
    isHttpUrl(session.join_url) &&
    (phase === "live" || phase === "soon");
  const ended = phase === "past" || session.status === "completed";

  return (
    <li
      className={cn(
        "animate-fade-up rounded-card border bg-white p-4 shadow-card transition-shadow hover:shadow-card-lg",
        phase === "live" ? "border-accent-300 ring-1 ring-accent-200" : "border-line",
        session.status === "cancelled" && "opacity-60",
      )}
      style={{ animationDelay: `${Math.min(index, 6) * 50}ms` }}
    >
      <div className="flex flex-wrap items-start gap-3">
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 rotate-45 items-center justify-center rounded-[26%]",
            phase === "live"
              ? "bg-accent-500 text-white"
              : "bg-brand-50 text-brand-600",
          )}
        >
          <Icon className="h-[18px] w-[18px] -rotate-45" strokeWidth={2.1} />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-ink">{session.title}</h3>
            {phase === "live" ? (
              <Badge variant="accent" className="gap-1.5">
                <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-accent-600" />
                Live now
              </Badge>
            ) : null}
            {phase === "soon" ? (
              <Badge variant="brand">Starts {untilLabel(session.scheduled_start)}</Badge>
            ) : null}
            {session.status === "cancelled" ? (
              <Badge variant="danger">Cancelled</Badge>
            ) : null}
            {session.status === "completed" || (phase === "past" && session.status === "scheduled") ? (
              <Badge variant="neutral">Finished</Badge>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-ink-faint">
            {formatDayTime(session.scheduled_start)} –{" "}
            {formatTime(session.scheduled_end)} · {platformLabel(session.platform)}
            {teacherName ? ` · ${teacherName}` : ""}
          </p>
          {session.description ? (
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {session.description}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {joinable ? (
            <a
              href={session.join_url!}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({
                variant: phase === "live" ? "accent" : "primary",
                size: "sm",
              })}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {phase === "live" ? "Join now" : "Join"}
            </a>
          ) : null}
          {isHttpUrl(session.recording_url) ? (
            <a
              href={session.recording_url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              <CirclePlay className="h-3.5 w-3.5" />
              Recording
            </a>
          ) : null}
          {isStaff && session.status === "scheduled" && !ended ? (
            <form action={cancelSessionAction}>
              <input type="hidden" name="session_id" value={session.id} />
              <input type="hidden" name="course_id" value={session.course_id} />
              <ConfirmButton
                variant="ghost"
                size="sm"
                type="submit"
                message={`Cancel “${session.title}”? Students will see it as cancelled.`}
                className="text-ink-faint hover:bg-red-50 hover:text-red-600"
              >
                <VideoOff className="h-4 w-4" />
              </ConfirmButton>
            </form>
          ) : null}
          {isStaff && session.status === "cancelled" ? (
            <form action={deleteSessionAction}>
              <input type="hidden" name="session_id" value={session.id} />
              <input type="hidden" name="course_id" value={session.course_id} />
              <ConfirmButton
                variant="ghost"
                size="sm"
                type="submit"
                message="Remove this cancelled class from the list entirely?"
                className="text-ink-faint hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </ConfirmButton>
            </form>
          ) : null}
        </div>
      </div>

      {isStaff && ended && session.status !== "cancelled" && !session.recording_url ? (
        <details className="mt-3 rounded-field border border-dashed border-brand-200 bg-brand-50/40 open:border-solid open:bg-white">
          <summary className="cursor-pointer select-none px-3 py-2 text-xs font-medium text-brand-700 [&::-webkit-details-marker]:hidden">
            + Attach the recording link
          </summary>
          <div className="border-t border-line p-3">
            <RecordingForm sessionId={session.id} />
          </div>
        </details>
      ) : null}
    </li>
  );
}

export async function SessionsTab({
  supabase,
  courseId,
  isStaff,
}: {
  supabase: SupabaseClient;
  courseId: string;
  isStaff: boolean;
}) {
  const { data } = await supabase
    .from("live_sessions")
    .select("*")
    .eq("course_id", courseId)
    .order("scheduled_start", { ascending: false });
  const sessions = (data ?? []) as LiveSession[];

  const teacherIds = [
    ...new Set(sessions.map((s) => s.teacher_id).filter(Boolean)),
  ] as string[];
  let teachers: Profile[] = [];
  if (teacherIds.length > 0) {
    const { data: profs } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", teacherIds);
    teachers = (profs ?? []) as Profile[];
  }
  const nameOf = (id: string | null) =>
    teachers.find((t) => t.id === id)?.full_name ?? null;

  const { upcoming, past, cancelled } = partitionSessions(sessions);

  return (
    <div className="space-y-8">
      {isStaff ? (
        <details className="rounded-card border border-dashed border-brand-200 bg-brand-50/40 open:border-solid open:bg-white">
          <summary className="flex cursor-pointer select-none items-center gap-2 px-4 py-3 text-sm font-medium text-brand-700 [&::-webkit-details-marker]:hidden">
            <CalendarPlus className="h-4 w-4" />
            Schedule a live class
          </summary>
          <div className="border-t border-line p-4">
            <SessionForm courseId={courseId} />
          </div>
        </details>
      ) : null}

      <section>
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">
          Upcoming
        </h3>
        {upcoming.length === 0 ? (
          <EmptyState
            title="Nothing on the calendar yet"
            description={
              isStaff
                ? "Schedule a class above — students see it instantly with a join button."
                : "Your teacher will schedule live classes here. Check the announcements for news."
            }
          />
        ) : (
          <ul className="space-y-3">
            {upcoming.map((s, i) => (
              <SessionCard
                key={s.id}
                session={s}
                teacherName={nameOf(s.teacher_id)}
                isStaff={isStaff}
                index={i}
              />
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 ? (
        <section>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">
            Past classes & recordings
          </h3>
          <ul className="space-y-3">
            {past.map((s, i) => (
              <SessionCard
                key={s.id}
                session={s}
                teacherName={nameOf(s.teacher_id)}
                isStaff={isStaff}
                index={i}
              />
            ))}
          </ul>
        </section>
      ) : null}

      {isStaff && cancelled.length > 0 ? (
        <section>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">
            Cancelled
          </h3>
          <ul className="space-y-3">
            {cancelled.map((s, i) => (
              <SessionCard
                key={s.id}
                session={s}
                teacherName={nameOf(s.teacher_id)}
                isStaff={isStaff}
                index={i}
              />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
