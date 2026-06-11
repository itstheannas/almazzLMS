import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/permissions";
import { getI18n } from "@/lib/i18n/server";
import { TestPlayer } from "@/features/homework/components/test-player";
import { StartTestPanel } from "@/features/homework/components/start-test-panel";
import type {
  Homework,
  HomeworkSubmission,
  Question,
  QuestionSet,
} from "@/types/database";

export const metadata: Metadata = { title: "Test" };

export default async function TestPage({
  params,
}: {
  params: Promise<{ id: string; homeworkId: string }>;
}) {
  const { id: courseId, homeworkId } = await params;
  const { supabase, user } = await requireRole("student");
  await getI18n();

  const { data: homeworkData } = await supabase
    .from("homework")
    .select("*")
    .eq("id", homeworkId)
    .eq("course_id", courseId)
    .maybeSingle();
  const homework = homeworkData as Homework | null;
  if (
    !homework ||
    (homework.homework_type !== "reading_set" &&
      homework.homework_type !== "listening_set")
  ) {
    redirect(`/courses/${courseId}/homework/${homeworkId}`);
  }

  const { data: submissionData } = await supabase
    .from("homework_submissions")
    .select("*")
    .eq("homework_id", homeworkId)
    .eq("student_id", user.id)
    .maybeSingle();
  const submission = submissionData as HomeworkSubmission | null;

  if (submission && submission.status !== "in_progress") {
    redirect(`/courses/${courseId}/homework/${homeworkId}?result=1`);
  }

  const [{ data: setData }, { data: questionData }] = await Promise.all([
    supabase
      .from("question_sets")
      .select("*")
      .eq("homework_id", homeworkId)
      .order("order_index"),
    supabase
      .from("questions")
      .select("*")
      .order("order_index"),
  ]);
  const sets = (setData ?? []) as QuestionSet[];
  const setIds = new Set(sets.map((s) => s.id));
  const questions = ((questionData ?? []) as Question[]).filter((q) =>
    setIds.has(q.question_set_id),
  );
  const sections = sets.map((set) => ({
    ...set,
    questions: questions.filter((q) => q.question_set_id === set.id),
  }));
  const totalQuestions = questions.length;

  if (!submission) {
    return (
      <StartTestPanel
        courseId={courseId}
        homeworkId={homeworkId}
        title={homework.title}
        limitMinutes={homework.time_limit_minutes}
        totalQuestions={totalQuestions}
        sectionsCount={sections.length}
        hwType={homework.homework_type}
        instructions={homework.instructions}
        hasDraft={false}
        standalone
      />
    );
  }

  return (
    <TestPlayer
      courseId={courseId}
      homeworkId={homeworkId}
      title={homework.title}
      sections={sections}
      savedAnswers={submission.answers ?? {}}
      startedAtIso={submission.started_at}
      limitMinutes={homework.time_limit_minutes}
    />
  );
}
