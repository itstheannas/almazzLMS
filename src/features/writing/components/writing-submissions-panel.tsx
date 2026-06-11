import { RotateCcw } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { reopenWritingAction } from "@/features/writing/actions";
import { WritingGradeForm } from "@/features/writing/components/writing-grade-form";
import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import { formatDayTime } from "@/lib/datetime";
import { Badge } from "@/components/ui/badge";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { EmptyState } from "@/components/ui/empty-state";
import type { Dict } from "@/lib/i18n/dictionaries/en";
import type {
  Profile,
  WritingFeedback,
  WritingSubmission,
  WritingTask,
} from "@/types/database";

function statusBadgeOf(
  status: WritingSubmission["status"],
  t: Dict,
): { label: string; variant: "warning" | "brand" | "success" | "neutral" } {
  if (status === "draft")
    return { label: t.homework.panel.inProgress, variant: "warning" };
  if (status === "submitted")
    return { label: t.homework.panel.submittedStatus, variant: "brand" };
  if (status === "marked")
    return { label: t.homework.panel.markedStatus, variant: "success" };
  return { label: t.homework.panel.returned, variant: "warning" };
}

export async function WritingSubmissionsPanel({
  supabase,
  task,
  courseId,
  homeworkId,
}: {
  supabase: SupabaseClient;
  task: WritingTask;
  courseId: string;
  homeworkId: string;
}) {
  const { locale, t } = await getI18n();
  const [{ data: enrollmentData }, { data: subData }] = await Promise.all([
    supabase
      .from("enrollments")
      .select("student_id")
      .eq("course_id", courseId)
      .eq("status", "active"),
    supabase
      .from("writing_submissions")
      .select("*")
      .eq("writing_task_id", task.id)
      .order("attempt_number", { ascending: false }),
  ]);
  const studentIds = ((enrollmentData ?? []) as { student_id: string }[]).map(
    (e) => e.student_id,
  );
  const submissions = (subData ?? []) as WritingSubmission[];
  const byStudent = new Map<string, WritingSubmission>();
  for (const s of submissions) {
    if (!byStudent.has(s.student_id)) byStudent.set(s.student_id, s);
  }

  let feedbackBySub = new Map<string, WritingFeedback>();
  if (submissions.length > 0) {
    const { data } = await supabase
      .from("writing_feedback")
      .select("*")
      .in("submission_id", submissions.map((s) => s.id));
    feedbackBySub = new Map(
      ((data ?? []) as WritingFeedback[]).map((f) => [f.submission_id, f]),
    );
  }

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
        title={t.homework.panel.noStudentsTitle}
        description={t.homework.panel.noStudentsBody}
      />
    );
  }

  const handedIn = submissions.filter((s) => s.status !== "draft").length;

  return (
    <div className="overflow-hidden rounded-card border border-line bg-white shadow-card">
      <header className="flex items-center justify-between border-b border-line bg-surface/60 px-4 py-3">
        <h3 className="text-sm font-semibold text-ink">{t.writing.panel.title}</h3>
        <span className="text-xs tabular-nums text-ink-faint">
          {fill(t.homework.panel.handedIn, {
            n: handedIn,
            total: students.length,
          })}
        </span>
      </header>
      <ul className="divide-y divide-line">
        {students.map((student) => {
          const submission = byStudent.get(student.id);
          const feedback = submission
            ? (feedbackBySub.get(submission.id) ?? null)
            : null;
          const status = submission
            ? statusBadgeOf(submission.status, t)
            : { label: t.homework.panel.notStarted, variant: "neutral" as const };
          return (
            <li key={student.id}>
              <details className="group">
                <summary className="flex cursor-pointer select-none items-center gap-3 px-4 py-3 transition-colors hover:bg-brand-50/40 [&::-webkit-details-marker]:hidden">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                    {student.full_name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">
                      {student.full_name}
                    </span>
                    <span className="block text-xs text-ink-faint">
                      {submission?.submitted_at
                        ? fill(t.writing.panel.meta, {
                            words: submission.word_count,
                            when: formatDayTime(submission.submitted_at, locale),
                          })
                        : submission
                          ? fill(t.writing.panel.draftMeta, {
                              words: submission.word_count,
                            })
                          : "—"}
                    </span>
                  </span>
                  {feedback?.overall_band != null ? (
                    <span className="flex h-9 w-9 rotate-45 items-center justify-center rounded-[24%] bg-brand-950">
                      <span className="-rotate-45 text-xs font-bold tabular-nums text-accent-400">
                        {feedback.overall_band.toFixed(1)}
                      </span>
                    </span>
                  ) : null}
                  {feedback?.status === "published" ? (
                    <Badge variant="accent">{t.writing.panel.publishedBadge}</Badge>
                  ) : feedback ? (
                    <Badge variant="outline">{t.writing.panel.feedbackDraft}</Badge>
                  ) : null}
                  <Badge variant={status.variant}>{status.label}</Badge>
                </summary>
                {submission ? (
                  <div className="space-y-5 border-t border-line bg-surface/30 px-4 py-4">
                    <div className="rounded-field border border-line bg-white px-4 py-3">
                      <p className="max-h-72 overflow-y-auto whitespace-pre-line text-sm leading-[1.85] text-ink-soft">
                        {submission.text || t.writing.panel.emptyEssay}
                      </p>
                    </div>
                    {submission.status === "draft" ? (
                      <p className="text-xs text-ink-faint">
                        {t.writing.panel.stillDrafting}
                      </p>
                    ) : (
                      <div className="grid gap-5 lg:grid-cols-[1fr_auto]">
                        <WritingGradeForm
                          submissionId={submission.id}
                          courseId={courseId}
                          homeworkId={homeworkId}
                          feedback={feedback}
                        />
                        <form action={reopenWritingAction} className="self-end">
                          <input type="hidden" name="submission_id" value={submission.id} />
                          <input type="hidden" name="course_id" value={courseId} />
                          <input type="hidden" name="homework_id" value={homeworkId} />
                          <ConfirmButton
                            variant="ghost"
                            size="sm"
                            type="submit"
                            message={fill(t.writing.panel.reopenConfirm, {
                              name: student.full_name,
                            })}
                            className="text-ink-faint hover:text-brand-700"
                          >
                            <RotateCcw className="h-4 w-4" />
                            {t.homework.panel.reopen}
                          </ConfirmButton>
                        </form>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="border-t border-line bg-surface/30 px-4 py-4 text-sm text-ink-faint">
                    {fill(t.homework.panel.nothingFrom, { name: student.full_name })}
                  </p>
                )}
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
