import { RotateCcw } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { reopenSubmissionAction } from "@/features/homework/actions";
import { AnswerReview } from "@/features/homework/components/answer-review";
import { TestResult } from "@/features/homework/components/test-result";
import { GradeForm } from "@/features/homework/components/grade-form";
import { formatDayTime } from "@/lib/datetime";
import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dictionaries/en";
import { Badge } from "@/components/ui/badge";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { EmptyState } from "@/components/ui/empty-state";
import type {
  Homework,
  HomeworkSubmission,
  Profile,
  Question,
  QuestionAnswer,
  QuestionSet,
} from "@/types/database";

function statusBadgeOf(
  status: HomeworkSubmission["status"],
  t: Dict,
): { label: string; variant: "warning" | "brand" | "success" | "neutral" } {
  if (status === "in_progress")
    return { label: t.homework.panel.inProgress, variant: "warning" };
  if (status === "submitted")
    return { label: t.homework.panel.submittedStatus, variant: "brand" };
  if (status === "marked")
    return { label: t.homework.panel.markedStatus, variant: "success" };
  return { label: t.homework.panel.returned, variant: "success" };
}

export async function SubmissionsPanel({
  supabase,
  homework,
  mode,
  sets,
  questionsBySet,
  keys,
}: {
  supabase: SupabaseClient;
  homework: Homework;
  mode: "general" | "sets";
  sets: QuestionSet[];
  questionsBySet: Record<string, Question[]>;
  keys: Map<string, QuestionAnswer["correct_answer"]>;
}) {
  const [{ data: enrollmentData }, { data: submissionData }] =
    await Promise.all([
      supabase
        .from("enrollments")
        .select("student_id")
        .eq("course_id", homework.course_id)
        .eq("status", "active"),
      supabase
        .from("homework_submissions")
        .select("*")
        .eq("homework_id", homework.id),
    ]);
  const { locale, t } = await getI18n();
  const studentIds = (
    (enrollmentData ?? []) as { student_id: string }[]
  ).map((e) => e.student_id);
  const submissions = (submissionData ?? []) as HomeworkSubmission[];
  const byStudent = new Map(submissions.map((s) => [s.student_id, s]));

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

  const handedIn = submissions.filter((s) => s.status !== "in_progress").length;

  return (
    <div className="overflow-hidden rounded-card border border-line bg-white shadow-card">
      <header className="flex items-center justify-between border-b border-line bg-surface/60 px-4 py-3">
        <h3 className="text-sm font-semibold text-ink">{t.homework.panel.title}</h3>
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
                        ? fill(t.homework.panel.submittedAt, {
                            when: formatDayTime(submission.submitted_at, locale),
                          })
                        : submission
                          ? t.homework.panel.draftInProgress
                          : "—"}
                    </span>
                  </span>
                  {submission?.score != null ? (
                    <span className="text-sm font-semibold tabular-nums text-ink">
                      {submission.score}
                      {submission.max_score != null ? (
                        <span className="text-ink-faint">/{submission.max_score}</span>
                      ) : null}
                    </span>
                  ) : null}
                  {submission?.auto_marked ? (
                    <Badge variant="accent">{t.player.autoMarkedBadge}</Badge>
                  ) : null}
                  <Badge variant={status.variant}>{status.label}</Badge>
                </summary>
                {submission ? (
                  <div className="space-y-5 border-t border-line bg-surface/30 px-4 py-4">
                    {submission.auto_marked && submission.breakdown ? (
                      <TestResult
                        sets={sets}
                        questionsBySet={questionsBySet}
                        breakdown={submission.breakdown}
                        keys={keys}
                      />
                    ) : (
                      <AnswerReview
                        mode={mode}
                        sets={sets}
                        questionsBySet={questionsBySet}
                        answers={submission.answers}
                        keys={keys}
                      />
                    )}
                    <div className="grid gap-5 lg:grid-cols-[1fr_auto]">
                      <GradeForm
                        submissionId={submission.id}
                        maxScore={
                          homework.max_score != null
                            ? Number(homework.max_score)
                            : null
                        }
                        initialScore={
                          submission.score != null
                            ? Number(submission.score)
                            : null
                        }
                        initialFeedback={submission.feedback_summary}
                      />
                      {submission.status !== "in_progress" ? (
                        <form action={reopenSubmissionAction} className="self-end">
                          <input type="hidden" name="submission_id" value={submission.id} />
                          <input type="hidden" name="course_id" value={homework.course_id} />
                          <input type="hidden" name="homework_id" value={homework.id} />
                          <ConfirmButton
                            variant="ghost"
                            size="sm"
                            type="submit"
                            message={fill(t.homework.panel.reopenConfirm, {
                              name: student.full_name,
                            })}
                            className="text-ink-faint hover:text-brand-700"
                          >
                            <RotateCcw className="h-4 w-4" />
                            {t.homework.panel.reopen}
                          </ConfirmButton>
                        </form>
                      ) : null}
                    </div>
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
