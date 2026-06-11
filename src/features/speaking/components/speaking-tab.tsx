import { CalendarPlus, CheckCircle2, ExternalLink, Mic, UserX } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  cancelSlotAction,
  completeSlotAction,
  markAttendanceAction,
  reopenSpeakingFeedbackAction,
} from "@/features/speaking/actions";
import {
  BookSlotButton,
  CancelBookingButton,
} from "@/features/speaking/components/booking-buttons";
import { SlotForm } from "@/features/speaking/components/slot-form";
import { SpeakingGradeForm } from "@/features/speaking/components/speaking-grade-form";
import { SpeakingResult } from "@/features/speaking/components/speaking-result";
import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import type { Dict } from "@/lib/i18n/dictionaries/en";
import type {
  Profile,
  SpeakingBooking,
  SpeakingFeedback,
  SpeakingSlot,
} from "@/types/database";

function DayDiamond({ date, locale }: { date: Date; locale: string }) {
  return (
    <span className="flex h-12 w-12 shrink-0 rotate-45 flex-col items-center justify-center rounded-[26%] border-2 border-brand-200 bg-brand-50">
      <span className="-rotate-45 text-center leading-none">
        <span className="block text-base font-bold tabular-nums text-brand-800">
          {date.getDate()}
        </span>
        <span className="block text-[8px] font-semibold uppercase tracking-wide text-brand-600">
          {date.toLocaleDateString(locale, { month: "short" })}
        </span>
      </span>
    </span>
  );
}

function slotBadge(
  status: SpeakingSlot["status"],
  t: Dict,
): { label: string; variant: "success" | "warning" | "neutral" | "brand" } {
  if (status === "open") return { label: t.speaking.statuses.open, variant: "success" };
  if (status === "full") return { label: t.speaking.statuses.full, variant: "warning" };
  if (status === "completed")
    return { label: t.speaking.statuses.completed, variant: "brand" };
  if (status === "cancelled")
    return { label: t.speaking.statuses.cancelled, variant: "neutral" };
  return { label: t.speaking.statuses.closed, variant: "neutral" };
}

function timeRange(slot: SpeakingSlot, locale: string) {
  const opts: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };
  return `${new Date(slot.start_time).toLocaleTimeString(locale, opts)}â€“${new Date(slot.end_time).toLocaleTimeString(locale, opts)}`;
}

export async function SpeakingTab({
  supabase,
  courseId,
  isStaff,
  userId,
}: {
  supabase: SupabaseClient;
  courseId: string;
  isStaff: boolean;
  userId: string;
}) {
  const { locale, t } = await getI18n();
  const { data: slotData } = await supabase
    .from("speaking_slots")
    .select("*")
    .eq("course_id", courseId)
    .order("start_time");
  const slots = (slotData ?? []) as SpeakingSlot[];
  const now = new Date().getTime();
  const upcoming = slots.filter(
    (s) => new Date(s.end_time).getTime() >= now && s.status !== "cancelled",
  );
  const past = slots.filter(
    (s) => new Date(s.end_time).getTime() < now || s.status === "cancelled",
  );

  const slotIds = slots.map((s) => s.id);
  let bookings: SpeakingBooking[] = [];
  if (slotIds.length > 0) {
    const { data } = await supabase
      .from("speaking_bookings")
      .select("*")
      .in("slot_id", slotIds)
      .order("booked_at");
    bookings = (data ?? []) as SpeakingBooking[];
  }

  let feedbackByBooking = new Map<string, SpeakingFeedback>();
  if (bookings.length > 0) {
    const { data } = await supabase
      .from("speaking_feedback")
      .select("*")
      .in("booking_id", bookings.map((b) => b.id));
    feedbackByBooking = new Map(
      ((data ?? []) as SpeakingFeedback[]).map((f) => [f.booking_id, f]),
    );
  }

  const profileIds = new Set<string>(slots.map((s) => s.teacher_id));
  if (isStaff) for (const b of bookings) profileIds.add(b.student_id);
  let profiles = new Map<string, Profile>();
  if (profileIds.size > 0) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .in("id", [...profileIds]);
    profiles = new Map(((data ?? []) as Profile[]).map((p) => [p.id, p]));
  }

  const myActive = new Map(
    bookings
      .filter((b) => b.student_id === userId && b.status === "booked")
      .map((b) => [b.slot_id, b]),
  );

  return (
    <div className="space-y-8">
      {isStaff ? (
        <details
          className="rounded-card border border-dashed border-brand-200 bg-brand-50/40 open:border-solid open:bg-white"
          open={upcoming.length === 0}
        >
          <summary className="flex cursor-pointer select-none items-center gap-2 px-4 py-3 text-sm font-medium text-brand-700 [&::-webkit-details-marker]:hidden">
            <CalendarPlus className="h-4 w-4" />
            {t.speaking.form.title}
          </summary>
          <div className="border-t border-line p-4">
            <SlotForm courseId={courseId} />
          </div>
        </details>
      ) : (
        <div className="rounded-card border border-line bg-brand-950 px-6 py-5 shadow-card">
          <div className="flex items-center gap-4">
            <span className="flex h-11 w-11 rotate-45 items-center justify-center rounded-[26%] border-2 border-accent-500/70 bg-white/5">
              <Mic className="h-5 w-5 -rotate-45 text-accent-400" />
            </span>
            <p className="text-sm leading-relaxed text-brand-200">
              {t.speaking.studentIntro}
            </p>
          </div>
        </div>
      )}

      <section className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-faint">
          {t.speaking.upcomingTitle}
        </h3>
        {upcoming.length === 0 ? (
          <EmptyState
            title={t.speaking.emptyTitle}
            description={isStaff ? t.speaking.emptyStaff : t.speaking.emptyStudent}
          />
        ) : (
          <ul className="space-y-4">
            {upcoming.map((slot) => {
              const started = new Date(slot.start_time).getTime() <= now;
              const teacher = profiles.get(slot.teacher_id);
              const badge = slotBadge(slot.status, t);
              const mine = myActive.get(slot.id);
              const slotBookings = bookings.filter((b) => b.slot_id === slot.id);
              const occupied = slotBookings.filter((b) =>
                ["booked", "attended"].includes(b.status),
              ).length;
              return (
                <li
                  key={slot.id}
                  className="overflow-hidden rounded-card border border-line bg-white shadow-card"
                >
                  <div className="flex flex-wrap items-center gap-4 px-4 py-4 sm:px-5">
                    <DayDiamond date={new Date(slot.start_time)} locale={locale} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold tabular-nums text-ink">
                        {timeRange(slot, locale)}
                        <span className="ml-2 font-normal text-ink-faint">
                          Â· {t.labels.speakingPlatforms[slot.platform]}
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-ink-faint">
                        {teacher
                          ? fill(t.speaking.withTeacher, { name: teacher.full_name })
                          : ""}
                        {isStaff
                          ? ` Â· ${fill(t.speaking.seatsStaff, { n: occupied, cap: slot.capacity })}`
                          : ` Â· ${fill(t.speaking.seats, { n: slot.capacity })}`}
                      </p>
                      {slot.notes ? (
                        <p className="mt-1 text-xs text-ink-soft">{slot.notes}</p>
                      ) : null}
                    </div>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                    {!isStaff && mine ? (
                      <>
                        <Badge variant="accent">{t.speaking.bookedBadge}</Badge>
                        {slot.join_url ? (
                          <a
                            href={slot.join_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:text-brand-800"
                          >
                            <ExternalLink className="h-4 w-4" />
                            {t.speaking.joinLink}
                          </a>
                        ) : null}
                        <CancelBookingButton bookingId={mine.id} courseId={courseId} />
                      </>
                    ) : null}
                    {!isStaff && !mine && slot.status === "open" && !started ? (
                      <BookSlotButton slotId={slot.id} courseId={courseId} />
                    ) : null}
                  </div>

                  {isStaff ? (
                    <div className="border-t border-line bg-surface/40 px-4 py-3 sm:px-5">
                      {slotBookings.length === 0 ? (
                        <p className="text-xs text-ink-faint">
                          {t.speaking.noBookingsYet}
                        </p>
                      ) : (
                        <ul className="space-y-3">
                          {slotBookings.map((booking) => {
                            const student = profiles.get(booking.student_id);
                            const feedback =
                              feedbackByBooking.get(booking.id) ?? null;
                            return (
                              <li key={booking.id} className="space-y-3">
                                <div className="flex flex-wrap items-center gap-3">
                                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand-700">
                                    {(student?.full_name ?? "?").slice(0, 1).toUpperCase()}
                                  </span>
                                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                                    {student?.full_name ?? "â€”"}
                                  </span>
                                  <Badge
                                    variant={
                                      booking.status === "attended"
                                        ? "success"
                                        : booking.status === "no_show"
                                          ? "warning"
                                          : booking.status === "cancelled"
                                            ? "neutral"
                                            : "brand"
                                    }
                                  >
                                    {t.speaking.bookingStatuses[booking.status]}
                                  </Badge>
                                  {booking.status === "booked" && started ? (
                                    <span className="flex gap-2">
                                      <form action={markAttendanceAction}>
                                        <input type="hidden" name="booking_id" value={booking.id} />
                                        <input type="hidden" name="course_id" value={courseId} />
                                        <input type="hidden" name="status" value="attended" />
                                        <Button type="submit" variant="secondary" size="sm">
                                          <CheckCircle2 className="h-4 w-4" />
                                          {t.speaking.markAttended}
                                        </Button>
                                      </form>
                                      <form action={markAttendanceAction}>
                                        <input type="hidden" name="booking_id" value={booking.id} />
                                        <input type="hidden" name="course_id" value={courseId} />
                                        <input type="hidden" name="status" value="no_show" />
                                        <Button
                                          type="submit"
                                          variant="ghost"
                                          size="sm"
                                          className="text-ink-faint hover:text-red-600"
                                        >
                                          <UserX className="h-4 w-4" />
                                          {t.speaking.markNoShow}
                                        </Button>
                                      </form>
                                    </span>
                                  ) : null}
                                  {feedback?.status === "published" ? (
                                    <Badge variant="accent">
                                      {t.writing.panel.publishedBadge}
                                    </Badge>
                                  ) : feedback ? (
                                    <Badge variant="outline">
                                      {t.writing.panel.feedbackDraft}
                                    </Badge>
                                  ) : null}
                                </div>
                                {booking.status === "attended" ? (
                                  <details className="rounded-field border border-line bg-white">
                                    <summary className="cursor-pointer select-none px-3 py-2 text-xs font-medium text-brand-700 [&::-webkit-details-marker]:hidden">
                                      {feedback
                                        ? t.speaking.editFeedback
                                        : t.speaking.giveFeedback}
                                    </summary>
                                    <div className="space-y-4 border-t border-line p-3">
                                      <SpeakingGradeForm
                                        bookingId={booking.id}
                                        courseId={courseId}
                                        feedback={feedback}
                                      />
                                      {feedback?.status === "published" ? (
                                        <form action={reopenSpeakingFeedbackAction}>
                                          <input type="hidden" name="booking_id" value={booking.id} />
                                          <input type="hidden" name="course_id" value={courseId} />
                                          <ConfirmButton
                                            variant="ghost"
                                            size="sm"
                                            type="submit"
                                            message={t.speaking.unpublishConfirm}
                                            className="text-ink-faint hover:text-brand-700"
                                          >
                                            {t.speaking.unpublish}
                                          </ConfirmButton>
                                        </form>
                                      ) : null}
                                    </div>
                                  </details>
                                ) : null}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                        {new Date(slot.end_time).getTime() <= now ? (
                          <form action={completeSlotAction}>
                            <input type="hidden" name="slot_id" value={slot.id} />
                            <input type="hidden" name="course_id" value={courseId} />
                            <Button type="submit" variant="secondary" size="sm">
                              {t.speaking.markCompleted}
                            </Button>
                          </form>
                        ) : null}
                        <form action={cancelSlotAction}>
                          <input type="hidden" name="slot_id" value={slot.id} />
                          <input type="hidden" name="course_id" value={courseId} />
                          <ConfirmButton
                            variant="ghost"
                            size="sm"
                            type="submit"
                            message={t.speaking.cancelSlotConfirm}
                            className="text-ink-faint hover:text-red-600"
                          >
                            {t.speaking.cancelSlot}
                          </ConfirmButton>
                        </form>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {!isStaff ? (
        <section className="space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-faint">
            {t.speaking.pastTitle}
          </h3>
          {(() => {
            const myPast = bookings.filter(
              (b) =>
                b.student_id === userId &&
                (b.status === "attended" ||
                  b.status === "no_show" ||
                  (b.status === "booked" &&
                    past.some((s) => s.id === b.slot_id))),
            );
            if (myPast.length === 0) {
              return (
                <p className="text-sm text-ink-faint">{t.speaking.noPastYet}</p>
              );
            }
            return (
              <ul className="space-y-4">
                {myPast.map((booking) => {
                  const slot = slots.find((s) => s.id === booking.slot_id);
                  if (!slot) return null;
                  const feedback = feedbackByBooking.get(booking.id) ?? null;
                  const published = feedback?.status === "published";
                  return (
                    <li
                      key={booking.id}
                      className="overflow-hidden rounded-card border border-line bg-white shadow-card"
                    >
                      <div className="flex flex-wrap items-center gap-4 px-4 py-3 sm:px-5">
                        <DayDiamond
                          date={new Date(slot.start_time)}
                          locale={locale}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold tabular-nums text-ink">
                            {timeRange(slot, locale)}
                          </p>
                          <p
                            className={cn(
                              "mt-0.5 text-xs",
                              booking.status === "no_show"
                                ? "text-amber-700"
                                : "text-ink-faint",
                            )}
                          >
                            {t.speaking.bookingStatuses[booking.status]}
                            {booking.status === "attended" && !published
                              ? ` Â· ${t.speaking.awaitingFeedback}`
                              : ""}
                          </p>
                        </div>
                        {published && feedback?.overall_band != null ? (
                          <span className="flex h-10 w-10 rotate-45 items-center justify-center rounded-[24%] bg-brand-950">
                            <span className="-rotate-45 text-xs font-bold tabular-nums text-accent-400">
                              {feedback.overall_band.toFixed(1)}
                            </span>
                          </span>
                        ) : null}
                      </div>
                      {published && feedback ? (
                        <div className="border-t border-line bg-surface/30 p-4">
                          <SpeakingResult feedback={feedback} />
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            );
          })()}
        </section>
      ) : null}
    </div>
  );
}

