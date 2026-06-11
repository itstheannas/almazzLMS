import { BookOpenText, Headphones, Mic, PenLine } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import { EmptyState } from "@/components/ui/empty-state";
import type {
  Homework,
  HomeworkSubmission,
  Profile,
  SpeakingBooking,
  SpeakingFeedback,
  SpeakingSlot,
  WritingFeedback,
  WritingSubmission,
  WritingTask,
} from "@/types/database";

interface StudentStats {
  testPct: number | null;
  testCount: number;
  writingBand: number | null;
  writingCount: number;
  speakingBand: number | null;
  speakingCount: number;
  attendedCount: number;
}

function emptyStats(): StudentStats {
  return {
    testPct: null,
    testCount: 0,
    writingBand: null,
    writingCount: 0,
    speakingBand: null,
    speakingCount: 0,
    attendedCount: 0,
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export async function ProgressTab({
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
  const { t } = await getI18n();

  const [{ data: hwData }, { data: slotData }] = await Promise.all([
    supabase
      .from("homework")
      .select("id, skill, homework_type, max_score")
      .eq("course_id", courseId),
    supabase
      .from("speaking_slots")
      .select("id")
      .eq("course_id", courseId),
  ]);
  const homework = (hwData ?? []) as Pick<
    Homework,
    "id" | "skill" | "homework_type" | "max_score"
  >[];
  const hwIds = homework.map((h) => h.id);
  const slotIds = ((slotData ?? []) as Pick<SpeakingSlot, "id">[]).map(
    (s) => s.id,
  );

  const [subsRes, wtRes, bookingsRes] = await Promise.all([
    hwIds.length > 0
      ? supabase
          .from("homework_submissions")
          .select("student_id, homework_id, score, max_score, status")
          .in("homework_id", hwIds)
          .eq("status", "marked")
      : Promise.resolve({ data: [] }),
    hwIds.length > 0
      ? supabase.from("writing_tasks").select("id").in("homework_id", hwIds)
      : Promise.resolve({ data: [] }),
    slotIds.length > 0
      ? supabase
          .from("speaking_bookings")
          .select("id, student_id, status")
          .in("slot_id", slotIds)
      : Promise.resolve({ data: [] }),
  ]);
  const submissions = (subsRes.data ?? []) as Pick<
    HomeworkSubmission,
    "student_id" | "homework_id" | "score" | "max_score" | "status"
  >[];
  const taskIds = ((wtRes.data ?? []) as Pick<WritingTask, "id">[]).map(
    (w) => w.id,
  );
  const bookings = (bookingsRes.data ?? []) as Pick<
    SpeakingBooking,
    "id" | "student_id" | "status"
  >[];

  let writingSubs: Pick<WritingSubmission, "id" | "student_id">[] = [];
  if (taskIds.length > 0) {
    const { data } = await supabase
      .from("writing_submissions")
      .select("id, student_id")
      .in("writing_task_id", taskIds);
    writingSubs = (data ?? []) as Pick<WritingSubmission, "id" | "student_id">[];
  }

  let writingFeedback: Pick<
    WritingFeedback,
    "submission_id" | "overall_band" | "status"
  >[] = [];
  if (writingSubs.length > 0) {
    const { data } = await supabase
      .from("writing_feedback")
      .select("submission_id, overall_band, status")
      .in("submission_id", writingSubs.map((s) => s.id))
      .eq("status", "published");
    writingFeedback = (data ?? []) as typeof writingFeedback;
  }

  let speakingFeedback: Pick<
    SpeakingFeedback,
    "booking_id" | "overall_band" | "status"
  >[] = [];
  if (bookings.length > 0) {
    const { data } = await supabase
      .from("speaking_feedback")
      .select("booking_id, overall_band, status")
      .in("booking_id", bookings.map((b) => b.id))
      .eq("status", "published");
    speakingFeedback = (data ?? []) as typeof speakingFeedback;
  }

  const hwById = new Map(homework.map((h) => [h.id, h]));
  const wsOwner = new Map(writingSubs.map((s) => [s.id, s.student_id]));
  const bookingOwner = new Map(bookings.map((b) => [b.id, b.student_id]));

  const stats = new Map<string, StudentStats>();
  const ensure = (id: string) => {
    let entry = stats.get(id);
    if (!entry) {
      entry = emptyStats();
      stats.set(id, entry);
    }
    return entry;
  };

  const testAcc = new Map<string, { earned: number; max: number; n: number }>();
  for (const sub of submissions) {
    const hw = hwById.get(sub.homework_id);
    if (!hw || sub.score == null || sub.max_score == null || sub.max_score === 0) {
      continue;
    }
    const acc = testAcc.get(sub.student_id) ?? { earned: 0, max: 0, n: 0 };
    acc.earned += sub.score;
    acc.max += sub.max_score;
    acc.n += 1;
    testAcc.set(sub.student_id, acc);
  }
  for (const [studentId, acc] of testAcc) {
    const entry = ensure(studentId);
    entry.testPct = Math.round((acc.earned / acc.max) * 100);
    entry.testCount = acc.n;
  }

  const wbAcc = new Map<string, { sum: number; n: number }>();
  for (const fb of writingFeedback) {
    const owner = wsOwner.get(fb.submission_id);
    if (!owner || fb.overall_band == null) continue;
    const acc = wbAcc.get(owner) ?? { sum: 0, n: 0 };
    acc.sum += fb.overall_band;
    acc.n += 1;
    wbAcc.set(owner, acc);
  }
  for (const [studentId, acc] of wbAcc) {
    const entry = ensure(studentId);
    entry.writingBand = round1(acc.sum / acc.n);
    entry.writingCount = acc.n;
  }

  const sbAcc = new Map<string, { sum: number; n: number }>();
  for (const fb of speakingFeedback) {
    const owner = bookingOwner.get(fb.booking_id);
    if (!owner || fb.overall_band == null) continue;
    const acc = sbAcc.get(owner) ?? { sum: 0, n: 0 };
    acc.sum += fb.overall_band;
    acc.n += 1;
    sbAcc.set(owner, acc);
  }
  for (const [studentId, acc] of sbAcc) {
    const entry = ensure(studentId);
    entry.speakingBand = round1(acc.sum / acc.n);
    entry.speakingCount = acc.n;
  }

  for (const booking of bookings) {
    if (booking.status === "attended") {
      ensure(booking.student_id).attendedCount += 1;
    }
  }

  if (!isStaff) {
    const mine = stats.get(userId) ?? emptyStats();
    const cards = [
      {
        icon: BookOpenText,
        label: t.labels.skills.reading,
        sub: t.progress.testsSub,
        value: null as string | null,
      },
      {
        icon: Headphones,
        label: t.labels.skills.listening,
        sub: t.progress.testsSub,
        value: null as string | null,
      },
      {
        icon: PenLine,
        label: t.labels.skills.writing,
        sub:
          mine.writingCount > 0
            ? fill(t.progress.bandSub, { n: mine.writingCount })
            : t.progress.noneYet,
        value: mine.writingBand != null ? mine.writingBand.toFixed(1) : "—",
      },
      {
        icon: Mic,
        label: t.labels.skills.speaking,
        sub:
          mine.speakingCount > 0
            ? fill(t.progress.bandSub, { n: mine.speakingCount })
            : t.progress.noneYet,
        value: mine.speakingBand != null ? mine.speakingBand.toFixed(1) : "—",
      },
    ];

    const skillPct = (skill: "reading" | "listening") => {
      let earned = 0;
      let max = 0;
      let n = 0;
      for (const sub of submissions) {
        if (sub.student_id !== userId) continue;
        const hw = hwById.get(sub.homework_id);
        if (!hw || hw.skill !== skill) continue;
        if (sub.score == null || sub.max_score == null || sub.max_score === 0) {
          continue;
        }
        earned += sub.score;
        max += sub.max_score;
        n += 1;
      }
      return max > 0
        ? { value: `${Math.round((earned / max) * 100)}%`, n }
        : { value: "—", n: 0 };
    };
    const reading = skillPct("reading");
    const listening = skillPct("listening");
    cards[0].value = reading.value;
    cards[0].sub =
      reading.n > 0 ? fill(t.progress.testsCount, { n: reading.n }) : t.progress.noneYet;
    cards[1].value = listening.value;
    cards[1].sub =
      listening.n > 0
        ? fill(t.progress.testsCount, { n: listening.n })
        : t.progress.noneYet;

    return (
      <div className="space-y-6">
        <p className="text-sm text-ink-soft">{t.progress.studentIntro}</p>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {cards.map((card) => (
            <div
              key={card.label}
              className="flex flex-col items-center gap-3 rounded-card border border-line bg-white px-4 py-6 text-center shadow-card"
            >
              <span className="flex h-16 w-16 rotate-45 items-center justify-center rounded-[26%] border-2 border-brand-200 bg-brand-50">
                <span className="-rotate-45 text-lg font-bold tabular-nums text-brand-800">
                  {card.value}
                </span>
              </span>
              <div>
                <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-ink">
                  <card.icon className="h-4 w-4 text-brand-600" />
                  {card.label}
                </p>
                <p className="mt-0.5 text-xs text-ink-faint">{card.sub}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-ink-faint">{t.progress.studentNote}</p>
      </div>
    );
  }

  const { data: enrollmentData } = await supabase
    .from("enrollments")
    .select("student_id")
    .eq("course_id", courseId)
    .eq("status", "active");
  const studentIds = ((enrollmentData ?? []) as { student_id: string }[]).map(
    (e) => e.student_id,
  );
  let students: Profile[] = [];
  if (studentIds.length > 0) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .in("id", studentIds)
      .order("full_name");
    students = (data ?? []) as Profile[];
  }

  if (students.length === 0) {
    return (
      <EmptyState
        title={t.progress.emptyTitle}
        description={t.progress.emptyStaff}
      />
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-soft">{t.progress.staffIntro}</p>
      <div className="overflow-x-auto rounded-card border border-line bg-white shadow-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-line bg-surface/60 text-left text-xs font-semibold uppercase tracking-wide text-ink-faint">
              <th className="px-4 py-3">{t.progress.cols.student}</th>
              <th className="px-4 py-3">{t.progress.cols.tests}</th>
              <th className="px-4 py-3">{t.progress.cols.writing}</th>
              <th className="px-4 py-3">{t.progress.cols.speaking}</th>
              <th className="px-4 py-3">{t.progress.cols.attended}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {students.map((student) => {
              const s = stats.get(student.id) ?? emptyStats();
              return (
                <tr key={student.id} className="hover:bg-brand-50/30">
                  <td className="px-4 py-3 font-medium text-ink">
                    {student.full_name}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-ink-soft">
                    {s.testPct != null
                      ? `${s.testPct}% · ${s.testCount}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-ink-soft">
                    {s.writingBand != null
                      ? `${s.writingBand.toFixed(1)} · ${s.writingCount}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-ink-soft">
                    {s.speakingBand != null
                      ? `${s.speakingBand.toFixed(1)} · ${s.speakingCount}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-ink-soft">
                    {s.attendedCount}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-faint">{t.progress.staffNote}</p>
    </div>
  );
}
