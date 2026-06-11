import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  CirclePlay,
  Eye,
  EyeOff,
  ListPlus,
  PenLine,
  Pencil,
  Plus,
  Timer,
  Trash2,
} from "lucide-react";
import { requireUser } from "@/lib/permissions";
import {
  deleteHomeworkAction,
  deleteQuestionAction,
  deleteQuestionSetAction,
  toggleHomeworkPublishedAction,
} from "@/features/homework/actions";
import {
  HomeworkEditForm,
} from "@/features/homework/components/homework-forms";
import {
  QuestionForm,
  QuestionSetForm,
} from "@/features/homework/components/question-forms";
import { SubmissionWorkspace } from "@/features/homework/components/submission-workspace";
import { SubmissionsPanel } from "@/features/homework/components/submissions-panel";
import { AnswerReview } from "@/features/homework/components/answer-review";
import { DueChip } from "@/features/homework/components/due-chip";
import { SkillChip } from "@/features/lessons/components/skill-chip";
import { formatDayTime, tashkentToday } from "@/lib/datetime";
import { getI18n } from "@/lib/i18n/server";
import { createServiceClient } from "@/lib/supabase/admin";
import { StartTestPanel } from "@/features/homework/components/start-test-panel";
import { TestResult } from "@/features/homework/components/test-result";
import type { AnswerKey } from "@/lib/marking/engine";
import { fill, plural } from "@/lib/i18n/config";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { WritingEntryPanel } from "@/features/writing/components/writing-entry-panel";
import { WritingResult } from "@/features/writing/components/writing-result";
import { WritingSubmissionsPanel } from "@/features/writing/components/writing-submissions-panel";
import { WritingTaskForm } from "@/features/writing/components/writing-task-form";
import type {
  Homework,
  HomeworkSubmission,
  Lesson,
  Question,
  QuestionAnswer,
  QuestionSet,
  WritingFeedback,
  WritingSubmission,
  WritingTask,
} from "@/types/database";

export const metadata: Metadata = { title: "Homework" };

const keyLabel = (key: QuestionAnswer["correct_answer"] | undefined) =>
  key?.value ?? key?.accept?.join(" / ") ?? "—";

export default async function HomeworkPage({
  params,
}: {
  params: Promise<{ id: string; homeworkId: string }>;
}) {
  const { id: courseId, homeworkId } = await params;
  const { supabase, profile, user } = await requireUser();
  const { locale, t } = await getI18n();
  const isStaff = profile.role === "admin" || profile.role === "teacher";

  const { data: homeworkData } = await supabase
    .from("homework")
    .select("*")
    .eq("id", homeworkId)
    .eq("course_id", courseId)
    .maybeSingle();
  const homework = homeworkData as Homework | null;
  if (!homework) notFound();

  const isSets =
    homework.homework_type === "reading_set" ||
    homework.homework_type === "listening_set";
  const isWriting = homework.homework_type === "writing_task";

  const { data: setData } = await supabase
    .from("question_sets")
    .select("*")
    .eq("homework_id", homework.id)
    .order("order_index");
  const sets = (setData ?? []) as QuestionSet[];

  let questionsBySet: Record<string, Question[]> = {};
  let allQuestions: Question[] = [];
  if (sets.length > 0) {
    const { data: questionData } = await supabase
      .from("questions")
      .select("*")
      .in("question_set_id", sets.map((s) => s.id))
      .order("order_index");
    allQuestions = (questionData ?? []) as Question[];
    questionsBySet = Object.fromEntries(sets.map((s) => [s.id, [] as Question[]]));
    for (const q of allQuestions) questionsBySet[q.question_set_id]?.push(q);
  }

  let writingTask: WritingTask | null = null;
  let writingSubmission: WritingSubmission | null = null;
  let writingFeedback: WritingFeedback | null = null;
  if (isWriting) {
    const { data: wtData } = await supabase
      .from("writing_tasks")
      .select("*")
      .eq("homework_id", homework.id)
      .order("created_at")
      .limit(1)
      .maybeSingle();
    writingTask = wtData as WritingTask | null;
    if (writingTask && profile.role === "student") {
      const { data: wsData } = await supabase
        .from("writing_submissions")
        .select("*")
        .eq("writing_task_id", writingTask.id)
        .eq("student_id", user.id)
        .order("attempt_number", { ascending: false })
        .limit(1)
        .maybeSingle();
      writingSubmission = wsData as WritingSubmission | null;
      if (writingSubmission) {
        const { data: wfData } = await supabase
          .from("writing_feedback")
          .select("*")
          .eq("submission_id", writingSubmission.id)
          .maybeSingle();
        writingFeedback = wfData as WritingFeedback | null;
      }
    }
  }

  let keys = new Map<string, QuestionAnswer["correct_answer"]>();
  let lessons: Pick<Lesson, "id" | "title">[] = [];
  let linkedLesson: Pick<Lesson, "id" | "title"> | null = null;
  let submission: HomeworkSubmission | null = null;

  const extra: PromiseLike<unknown>[] = [];
  if (isStaff) {
    if (allQuestions.length > 0) {
      extra.push(
        supabase
          .from("question_answers")
          .select("question_id, correct_answer, explanation")
          .in("question_id", allQuestions.map((q) => q.id))
          .then(({ data }) => {
            keys = new Map(
              ((data ?? []) as QuestionAnswer[]).map((a) => [
                a.question_id,
                { ...a.correct_answer, explanation: a.explanation },
              ]),
            );
          }),
      );
    }
    extra.push(
      supabase
        .from("lessons")
        .select("id, title")
        .eq("course_id", courseId)
        .order("order_index")
        .then(({ data }) => {
          lessons = (data ?? []) as Pick<Lesson, "id" | "title">[];
        }),
    );
  } else if (profile.role === "student") {
    extra.push(
      supabase
        .from("homework_submissions")
        .select("*")
        .eq("homework_id", homework.id)
        .eq("student_id", user.id)
        .maybeSingle()
        .then(({ data }) => {
          submission = data as HomeworkSubmission | null;
        }),
    );
  }
  if (homework.lesson_id) {
    extra.push(
      supabase
        .from("lessons")
        .select("id, title")
        .eq("id", homework.lesson_id)
        .maybeSingle()
        .then(({ data }) => {
          linkedLesson = data as Pick<Lesson, "id" | "title"> | null;
        }),
    );
  }
  await Promise.all(extra);

  const mode: "general" | "sets" = isSets ? "sets" : "general";
  const sub = submission as HomeworkSubmission | null;

  let studentResultKeys: Map<string, AnswerKey> | null = null;
  if (
    !isStaff &&
    isSets &&
    sub?.auto_marked &&
    sub.breakdown &&
    allQuestions.length > 0
  ) {
    const service = createServiceClient();
    const { data: keyRows } = await service
      .from("question_answers")
      .select("question_id, correct_answer, explanation")
      .in("question_id", allQuestions.map((q) => q.id));
    studentResultKeys = new Map(
      (
        (keyRows ?? []) as {
          question_id: string;
          correct_answer: AnswerKey;
          explanation: string | null;
        }[]
      ).map((row) => [
        row.question_id,
        { ...row.correct_answer, explanation: row.explanation },
      ]),
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href={`/courses/${courseId}?tab=homework`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft transition-colors hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.homework.allHomework}
      </Link>

      {isStaff && !homework.is_published ? (
        <Alert tone="info" className="mt-4">
          {t.homework.draftNotice}
        </Alert>
      ) : null}

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <SkillChip skill={homework.skill} />
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {homework.title}
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ink-faint">
              <Badge variant="brand">
                {t.labels.homeworkTypes[
                  homework.homework_type as keyof typeof t.labels.homeworkTypes
                ] ?? homework.homework_type}
              </Badge>
              <Badge variant="outline">
                {t.labels.skills[homework.skill as keyof typeof t.labels.skills] ??
                  homework.skill}
              </Badge>
              {homework.time_limit_minutes ? (
                <Badge variant="outline" className="gap-1">
                  <Timer className="h-3 w-3" />
                  {fill(t.lessons.minutes, { n: homework.time_limit_minutes })}
                </Badge>
              ) : null}
              {homework.max_score != null ? (
                <span>
                  {fill(t.homework.maxScoreLine, { n: String(homework.max_score) })}
                </span>
              ) : null}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <DueChip dueAt={homework.due_at} />
          {isStaff ? (
            <>
              <form action={toggleHomeworkPublishedAction}>
                <input type="hidden" name="homework_id" value={homework.id} />
                <input type="hidden" name="course_id" value={courseId} />
                <input
                  type="hidden"
                  name="publish"
                  value={String(!homework.is_published)}
                />
                <Button
                  variant={homework.is_published ? "secondary" : "accent"}
                  size="sm"
                  type="submit"
                >
                  {homework.is_published ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      {t.lessons.unpublish}
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      {t.lessons.publish}
                    </>
                  )}
                </Button>
              </form>
              <form action={deleteHomeworkAction}>
                <input type="hidden" name="homework_id" value={homework.id} />
                <input type="hidden" name="course_id" value={courseId} />
                <ConfirmButton
                  variant="ghost"
                  size="sm"
                  type="submit"
                  message={fill(t.homework.deleteConfirm, { title: homework.title })}
                  className="text-ink-faint hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </ConfirmButton>
              </form>
            </>
          ) : null}
        </div>
      </div>

      {homework.instructions ? (
        <div className="mt-5 rounded-card border border-line bg-white p-5 shadow-card">
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink-soft">
            {homework.instructions}
          </p>
        </div>
      ) : null}

      {linkedLesson ? (
        <Link
          href={`/courses/${courseId}/lessons/${(linkedLesson as Pick<Lesson, "id" | "title">).id}`}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:text-brand-800"
        >
          <CirclePlay className="h-4 w-4" />
          {fill(t.homework.watchLinked, {
            title: (linkedLesson as Pick<Lesson, "id" | "title">).title,
          })}
        </Link>
      ) : null}

      {!isStaff && isWriting ? (
        <div className="mt-6 space-y-5">
          {!writingTask ? (
            <div className="rounded-card border border-line bg-brand-950 p-8 text-center shadow-card-lg">
              <span className="mx-auto flex h-14 w-14 rotate-45 items-center justify-center rounded-[26%] border-2 border-accent-500/70 bg-white/5">
                <PenLine className="h-6 w-6 -rotate-45 text-accent-400" />
              </span>
              <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-brand-200">
                {t.writing.noTaskYet}
              </p>
            </div>
          ) : writingFeedback?.status === "published" && writingSubmission ? (
            <WritingResult
              task={writingTask}
              submission={writingSubmission}
              feedback={writingFeedback}
            />
          ) : (
            <WritingEntryPanel
              task={writingTask}
              submission={writingSubmission}
              courseId={courseId}
              homeworkId={homework.id}
            />
          )}
        </div>
      ) : null}

      {!isStaff && !isWriting ? (
        <div className="mt-6 space-y-5">
          {sub && sub.status !== "in_progress" ? (
            <>
              {sub.status === "marked" || sub.status === "returned" ? (
                <div className="overflow-hidden rounded-card border border-line bg-white shadow-card">
                  <div className="flex flex-wrap items-center gap-5 border-b border-line bg-brand-950 px-6 py-5">
                    <span className="flex h-16 w-16 rotate-45 items-center justify-center rounded-[26%] bg-accent-500 shadow-card">
                      <span className="-rotate-45 text-lg font-bold tabular-nums text-white">
                        {sub.score != null ? String(sub.score) : "✓"}
                      </span>
                    </span>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-300">
                        {t.homework.yourResult}
                      </p>
                      <p className="mt-1 text-2xl font-bold tabular-nums text-white">
                        {sub.score != null ? sub.score : t.homework.marked}
                        {sub.max_score != null ? (
                          <span className="text-brand-300"> / {sub.max_score}</span>
                        ) : null}
                      </p>
                    </div>
                  </div>
                  {sub.feedback_summary ? (
                    <div className="px-6 py-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">
                        {t.homework.teacherFeedback}
                      </p>
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                        {sub.feedback_summary}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : (
                <Alert tone="success">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" />
                    {fill(t.homework.submittedAlert, {
                      when: sub.submitted_at
                        ? formatDayTime(sub.submitted_at, locale)
                        : "",
                    })}
                  </span>
                </Alert>
              )}
              {sub.auto_marked && sub.breakdown && studentResultKeys ? (
                <TestResult
                  sets={sets}
                  questionsBySet={questionsBySet}
                  breakdown={sub.breakdown}
                  keys={studentResultKeys}
                />
              ) : (
                <div className="rounded-card border border-line bg-white p-5 shadow-card">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-faint">
                    {t.homework.yourAnswers}
                  </p>
                  <AnswerReview
                    mode={mode}
                    sets={sets}
                    questionsBySet={questionsBySet}
                    answers={sub.answers}
                  />
                </div>
              )}
            </>
          ) : isSets ? (
            <StartTestPanel
              courseId={courseId}
              homeworkId={homework.id}
              title={homework.title}
              limitMinutes={homework.time_limit_minutes}
              totalQuestions={allQuestions.length}
              sectionsCount={sets.length}
              hwType={homework.homework_type}
              instructions={homework.instructions}
              hasDraft={Boolean(sub)}
            />
          ) : (
            <>
              {homework.time_limit_minutes ? (
                <Alert tone="info">
                  {fill(t.homework.aimFor, { n: homework.time_limit_minutes })}
                </Alert>
              ) : null}
              <SubmissionWorkspace
                homeworkId={homework.id}
                courseId={courseId}
                mode={mode}
                sets={sets}
                questionsBySet={questionsBySet}
                savedAnswers={sub?.answers ?? {}}
              />
            </>
          )}
        </div>
      ) : null}

      {isStaff ? (
        <div className="mt-8 space-y-6">
          <details className="rounded-card border border-dashed border-brand-200 bg-brand-50/40 open:border-solid open:bg-white">
            <summary className="flex cursor-pointer select-none items-center gap-2 px-4 py-3 text-sm font-medium text-brand-700 [&::-webkit-details-marker]:hidden">
              <Pencil className="h-4 w-4" />
              {t.homework.editDetails}
            </summary>
            <div className="border-t border-line p-4">
              <HomeworkEditForm
                homework={homework}
                lessons={lessons}
                defaultDate={tashkentToday()}
              />
            </div>
          </details>

          {isSets ? (
            <section className="space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">
                {t.homework.sections.header}
              </h2>
              {sets.map((set, setIndex) => {
                const questions = questionsBySet[set.id] ?? [];
                return (
                  <div
                    key={set.id}
                    className="overflow-hidden rounded-card border border-line bg-white shadow-card"
                  >
                    <header className="flex flex-wrap items-center gap-3 border-b border-line bg-surface/60 px-4 py-3">
                      <h3 className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                        {set.title ||
                          fill(t.homework.workspace.sectionN, { n: setIndex + 1 })}
                      </h3>
                      <span className="text-xs tabular-nums text-ink-faint">
                        {fill(
                          plural(locale, questions.length, {
                            one: t.homework.sections.questionsCountOne,
                            other: t.homework.sections.questionsCount,
                          }),
                          { n: questions.length },
                        )}
                      </span>
                      <form action={deleteQuestionSetAction}>
                        <input type="hidden" name="question_set_id" value={set.id} />
                        <input type="hidden" name="course_id" value={courseId} />
                        <input type="hidden" name="homework_id" value={homework.id} />
                        <ConfirmButton
                          variant="ghost"
                          size="sm"
                          type="submit"
                          message={fill(t.homework.sections.deleteSetConfirm, {
                            n: questions.length,
                          })}
                          className="text-ink-faint hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </ConfirmButton>
                      </form>
                    </header>
                    {set.passage_text ? (
                      <details className="border-b border-line">
                        <summary className="cursor-pointer select-none px-4 py-2 text-xs font-medium text-ink-faint [&::-webkit-details-marker]:hidden">
                          {t.homework.sections.passageToggle}
                        </summary>
                        <p className="whitespace-pre-line bg-brand-50/30 px-5 py-4 text-sm leading-relaxed text-ink-soft">
                          {set.passage_text}
                        </p>
                      </details>
                    ) : null}
                    {set.audio_url ? (
                      <p className="border-b border-line px-4 py-2 text-xs">
                        <a
                          href={set.audio_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4"
                        >
                          {t.homework.sections.audioLink}
                        </a>
                      </p>
                    ) : null}
                    {questions.length === 0 ? (
                      <p className="px-4 py-5 text-sm text-ink-faint">
                        {t.homework.sections.noQuestions}
                      </p>
                    ) : (
                      <ul className="divide-y divide-line">
                        {questions.map((q, i) => (
                          <li key={q.id} className="flex items-start gap-3 px-4 py-3">
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold tabular-nums text-brand-700">
                              {i + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium leading-relaxed text-ink">
                                {q.prompt}
                              </p>
                              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-ink-faint">
                                <span>
                                  {t.labels.questionTypes[
                                    q.question_type as keyof typeof t.labels.questionTypes
                                  ] ?? q.question_type}
                                </span>
                                <span>
                                  ·{" "}
                                  {fill(
                                    plural(locale, Number(q.marks), {
                                      one: t.homework.panel.marksOne,
                                      other: t.homework.panel.marksMany,
                                    }),
                                    { n: Number(q.marks) },
                                  )}
                                </span>
                                <span className="text-emerald-700">
                                  · {t.homework.review.key}: {keyLabel(keys.get(q.id))}
                                </span>
                              </p>
                            </div>
                            <form action={deleteQuestionAction}>
                              <input type="hidden" name="question_id" value={q.id} />
                              <input type="hidden" name="course_id" value={courseId} />
                              <input type="hidden" name="homework_id" value={homework.id} />
                              <ConfirmButton
                                variant="ghost"
                                size="sm"
                                type="submit"
                                message={t.homework.sections.deleteQuestionConfirm}
                                className="text-ink-faint hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </ConfirmButton>
                            </form>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="border-t border-line bg-surface/40 p-3">
                      <details className="group/add rounded-card border border-dashed border-brand-200 bg-brand-50/40 open:border-solid open:bg-white">
                        <summary className="flex cursor-pointer select-none items-center gap-2 px-4 py-3 text-sm font-medium text-brand-700 [&::-webkit-details-marker]:hidden">
                          <Plus className="h-4 w-4" />
                          {t.homework.sections.addQuestion}
                        </summary>
                        <div className="border-t border-line p-4">
                          <QuestionForm questionSetId={set.id} />
                        </div>
                      </details>
                    </div>
                  </div>
                );
              })}
              <details className="rounded-card border border-dashed border-brand-200 bg-brand-50/40 open:border-solid open:bg-white">
                <summary className="flex cursor-pointer select-none items-center gap-2 px-4 py-3 text-sm font-medium text-brand-700 [&::-webkit-details-marker]:hidden">
                  <ListPlus className="h-4 w-4" />
                  {t.homework.sections.addSection}
                </summary>
                <div className="border-t border-line p-4">
                  <QuestionSetForm homeworkId={homework.id} />
                </div>
              </details>
            </section>
          ) : null}

          {isWriting ? (
            <section className="space-y-4">
              <details
                className="rounded-card border border-dashed border-brand-200 bg-brand-50/40 open:border-solid open:bg-white"
                open={!writingTask}
              >
                <summary className="flex cursor-pointer select-none items-center gap-2 px-4 py-3 text-sm font-medium text-brand-700 [&::-webkit-details-marker]:hidden">
                  <PenLine className="h-4 w-4" />
                  {writingTask ? t.writing.form.editTask : t.writing.form.defineTask}
                </summary>
                <div className="border-t border-line p-4">
                  <WritingTaskForm
                    homeworkId={homework.id}
                    courseId={courseId}
                    initial={writingTask}
                  />
                </div>
              </details>
              {writingTask ? (
                <WritingSubmissionsPanel
                  supabase={supabase}
                  task={writingTask}
                  courseId={courseId}
                  homeworkId={homework.id}
                />
              ) : null}
            </section>
          ) : (
            <SubmissionsPanel
              supabase={supabase}
              homework={homework}
              mode={mode}
              sets={sets}
              questionsBySet={questionsBySet}
              keys={keys}
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
