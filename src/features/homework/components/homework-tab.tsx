import Link from "next/link";
import { CheckCircle2, ClipboardList, FilePen, Plus } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { HomeworkCreateForm } from "@/features/homework/components/homework-forms";
import { DueChip } from "@/features/homework/components/due-chip";
import { SkillChip } from "@/features/lessons/components/skill-chip";
import { HOMEWORK_TYPE_LABELS } from "@/lib/validation/homework";
import { formatDate, tashkentToday } from "@/lib/datetime";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import type { Homework, HomeworkSubmission, Lesson } from "@/types/database";

function statusBadge(submission: HomeworkSubmission | undefined) {
  if (!submission) return <Badge variant="outline">Not started</Badge>;
  if (submission.status === "in_progress")
    return (
      <Badge variant="warning" className="gap-1">
        <FilePen className="h-3 w-3" />
        Draft saved
      </Badge>
    );
  if (submission.status === "submitted")
    return (
      <Badge variant="brand" className="gap-1">
        <CheckCircle2 className="h-3 w-3" />
        Submitted
      </Badge>
    );
  return (
    <Badge variant="success" className="gap-1">
      <CheckCircle2 className="h-3 w-3" />
      {submission.score != null
        ? `Marked · ${submission.score}${submission.max_score != null ? `/${submission.max_score}` : ""}`
        : "Marked"}
    </Badge>
  );
}

export async function HomeworkTab({
  supabase,
  courseId,
  isStaff,
  studentId,
}: {
  supabase: SupabaseClient;
  courseId: string;
  isStaff: boolean;
  studentId: string | null;
}) {
  const { data: homeworkData } = await supabase
    .from("homework")
    .select("*")
    .eq("course_id", courseId)
    .order("assigned_date", { ascending: false })
    .order("created_at", { ascending: false });
  const homework = (homeworkData ?? []) as Homework[];

  let mySubmissions = new Map<string, HomeworkSubmission>();
  const submittedCounts = new Map<string, number>();
  if (homework.length > 0) {
    if (studentId) {
      const { data } = await supabase
        .from("homework_submissions")
        .select("*")
        .eq("student_id", studentId)
        .in("homework_id", homework.map((h) => h.id));
      mySubmissions = new Map(
        ((data ?? []) as HomeworkSubmission[]).map((s) => [s.homework_id, s]),
      );
    }
    if (isStaff) {
      const { data } = await supabase
        .from("homework_submissions")
        .select("homework_id, status")
        .in("homework_id", homework.map((h) => h.id))
        .neq("status", "in_progress");
      for (const row of (data ?? []) as { homework_id: string }[]) {
        submittedCounts.set(
          row.homework_id,
          (submittedCounts.get(row.homework_id) ?? 0) + 1,
        );
      }
    }
  }

  let lessons: Pick<Lesson, "id" | "title">[] = [];
  if (isStaff) {
    const { data } = await supabase
      .from("lessons")
      .select("id, title")
      .eq("course_id", courseId)
      .order("order_index");
    lessons = (data ?? []) as Pick<Lesson, "id" | "title">[];
  }

  return (
    <div className="space-y-6">
      {isStaff ? (
        <details className="rounded-card border border-dashed border-brand-200 bg-brand-50/40 open:border-solid open:bg-white">
          <summary className="flex cursor-pointer select-none items-center gap-2 px-4 py-3 text-sm font-medium text-brand-700 [&::-webkit-details-marker]:hidden">
            <Plus className="h-4 w-4" />
            Create homework
          </summary>
          <div className="border-t border-line p-4">
            <HomeworkCreateForm
              courseId={courseId}
              lessons={lessons}
              defaultDate={tashkentToday()}
            />
          </div>
        </details>
      ) : null}

      {homework.length === 0 ? (
        <EmptyState
          title="No homework yet"
          description={
            isStaff
              ? "Create the first task above — drafts stay invisible to students until you publish."
              : "When your teacher assigns work, it shows up here with its deadline."
          }
        />
      ) : (
        <ul className="space-y-3">
          {homework.map((hw, i) => (
            <li
              key={hw.id}
              className="animate-fade-up"
              style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
            >
              <Link
                href={`/courses/${courseId}/homework/${hw.id}`}
                className="group flex items-center gap-3 rounded-card border border-line bg-white p-4 shadow-card transition-all hover:border-brand-200 hover:shadow-card-lg"
              >
                <SkillChip skill={hw.skill} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink transition-colors group-hover:text-brand-700">
                    {hw.title}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-ink-faint">
                    <span>{HOMEWORK_TYPE_LABELS[hw.homework_type] ?? hw.homework_type}</span>
                    <span>· assigned {formatDate(hw.assigned_date)}</span>
                    {hw.time_limit_minutes ? (
                      <span>· {hw.time_limit_minutes} min limit</span>
                    ) : null}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                  <DueChip dueAt={hw.due_at} />
                  {isStaff ? (
                    <>
                      <Badge variant={hw.is_published ? "success" : "warning"}>
                        {hw.is_published ? "Published" : "Draft"}
                      </Badge>
                      <Badge variant="outline" className="gap-1">
                        <ClipboardList className="h-3 w-3" />
                        {submittedCounts.get(hw.id) ?? 0} submitted
                      </Badge>
                    </>
                  ) : (
                    statusBadge(mySubmissions.get(hw.id))
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
