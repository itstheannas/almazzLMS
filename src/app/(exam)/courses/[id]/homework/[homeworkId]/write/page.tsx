import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/permissions";
import { getI18n } from "@/lib/i18n/server";
import { WritingRoom } from "@/features/writing/components/writing-room";
import type {
  Homework,
  WritingSubmission,
  WritingTask,
} from "@/types/database";

export const metadata: Metadata = { title: "Writing" };

export default async function WritePage({
  params,
}: {
  params: Promise<{ id: string; homeworkId: string }>;
}) {
  const { id: courseId, homeworkId } = await params;
  const { supabase, user } = await requireRole("student");
  const { t } = await getI18n();
  const detail = `/courses/${courseId}/homework/${homeworkId}`;

  const { data: homeworkData } = await supabase
    .from("homework")
    .select("*")
    .eq("id", homeworkId)
    .eq("course_id", courseId)
    .maybeSingle();
  const homework = homeworkData as Homework | null;
  if (!homework || homework.homework_type !== "writing_task") {
    redirect(detail);
  }

  const { data: taskData } = await supabase
    .from("writing_tasks")
    .select("*")
    .eq("homework_id", homeworkId)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  const task = taskData as WritingTask | null;
  if (!task) redirect(detail);

  const { data: subData } = await supabase
    .from("writing_submissions")
    .select("*")
    .eq("writing_task_id", task.id)
    .eq("student_id", user.id)
    .order("attempt_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  const submission = subData as WritingSubmission | null;

  if (submission && !["draft", "returned"].includes(submission.status)) {
    redirect(`${detail}?written=1`);
  }

  return (
    <WritingRoom
      task={task}
      homeworkId={homeworkId}
      homeworkTitle={homework.title}
      courseId={courseId}
      initialText={submission?.text ?? ""}
      initialWords={submission?.word_count ?? 0}
      taskTypeLabel={t.labels.writingTaskTypes[task.task_type]}
    />
  );
}
