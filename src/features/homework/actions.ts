"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole, requireUser } from "@/lib/permissions";
import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import {
  gradeSchema,
  homeworkSchema,
  questionSchema,
  questionSetSchema,
  updateHomeworkSchema,
} from "@/lib/validation/homework";
import { tashkentInputToIso } from "@/lib/datetime";
import type { Homework, HomeworkSubmission } from "@/types/database";

export type HomeworkFormState = { error?: string; success?: string } | null;

function homeworkPath(courseId: string, homeworkId: string) {
  return `/courses/${courseId}/homework/${homeworkId}`;
}

function gradingFor(type: string) {
  return type === "reading_set" || type === "listening_set" ? "auto" : "teacher";
}

export async function createHomeworkAction(
  _prev: HomeworkFormState,
  formData: FormData,
): Promise<HomeworkFormState> {
  const { t } = await getI18n();
  const { supabase, user } = await requireRole("admin", "teacher");
  const parsed = homeworkSchema.safeParse({
    course_id: formData.get("course_id"),
    title: formData.get("title"),
    instructions: formData.get("instructions"),
    skill: formData.get("skill"),
    homework_type: formData.get("homework_type"),
    lesson_id: formData.get("lesson_id") ?? "",
    assigned_date: formData.get("assigned_date"),
    due_at: formData.get("due_at"),
    time_limit_minutes: formData.get("time_limit_minutes") || undefined,
    max_score: formData.get("max_score") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }
  const d = parsed.data;

  const { data: created, error } = await supabase
    .from("homework")
    .insert({
      course_id: d.course_id,
      title: d.title,
      instructions: d.instructions || null,
      skill: d.skill,
      homework_type: d.homework_type,
      lesson_id: d.lesson_id || null,
      assigned_date: d.assigned_date,
      due_at: d.due_at ? tashkentInputToIso(d.due_at) : null,
      time_limit_minutes: d.time_limit_minutes ?? null,
      max_score: d.max_score ?? null,
      grading: gradingFor(d.homework_type),
      is_published: false,
      created_by: user.id,
    })
    .select("id")
    .single<{ id: string }>();
  if (error || !created) return { error: t.homework.actions.createFailed };

  redirect(homeworkPath(d.course_id, created.id));
}

export async function updateHomeworkAction(
  _prev: HomeworkFormState,
  formData: FormData,
): Promise<HomeworkFormState> {
  const { t } = await getI18n();
  const { supabase } = await requireRole("admin", "teacher");
  const parsed = updateHomeworkSchema.safeParse({
    homework_id: formData.get("homework_id"),
    title: formData.get("title"),
    instructions: formData.get("instructions"),
    skill: formData.get("skill"),
    homework_type: formData.get("homework_type"),
    lesson_id: formData.get("lesson_id") ?? "",
    assigned_date: formData.get("assigned_date"),
    due_at: formData.get("due_at"),
    time_limit_minutes: formData.get("time_limit_minutes") || undefined,
    max_score: formData.get("max_score") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }
  const d = parsed.data;

  const { data: updated, error } = await supabase
    .from("homework")
    .update({
      title: d.title,
      instructions: d.instructions || null,
      skill: d.skill,
      homework_type: d.homework_type,
      lesson_id: d.lesson_id || null,
      assigned_date: d.assigned_date,
      due_at: d.due_at ? tashkentInputToIso(d.due_at) : null,
      time_limit_minutes: d.time_limit_minutes ?? null,
      max_score: d.max_score ?? null,
      grading: gradingFor(d.homework_type),
    })
    .eq("id", d.homework_id)
    .select("course_id")
    .single<{ course_id: string }>();
  if (error || !updated) return { error: t.homework.actions.saveFailed };

  revalidatePath(homeworkPath(updated.course_id, d.homework_id));
  revalidatePath(`/courses/${updated.course_id}`);
  return { success: t.homework.actions.saved };
}

export async function toggleHomeworkPublishedAction(formData: FormData) {
  const { supabase } = await requireRole("admin", "teacher");
  const homeworkId = String(formData.get("homework_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const publish = String(formData.get("publish") ?? "") === "true";
  if (!homeworkId || !courseId) return;

  await supabase
    .from("homework")
    .update({ is_published: publish })
    .eq("id", homeworkId);
  revalidatePath(homeworkPath(courseId, homeworkId));
  revalidatePath(`/courses/${courseId}`);
}

export async function deleteHomeworkAction(formData: FormData) {
  const { supabase } = await requireRole("admin", "teacher");
  const homeworkId = String(formData.get("homework_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!homeworkId || !courseId) return;

  await supabase.from("homework").delete().eq("id", homeworkId);
  revalidatePath(`/courses/${courseId}`);
  redirect(`/courses/${courseId}?tab=homework`);
}

export async function createQuestionSetAction(
  _prev: HomeworkFormState,
  formData: FormData,
): Promise<HomeworkFormState> {
  const { t } = await getI18n();
  const { supabase } = await requireRole("admin", "teacher");
  const parsed = questionSetSchema.safeParse({
    homework_id: formData.get("homework_id"),
    title: formData.get("title"),
    passage_text: formData.get("passage_text"),
    audio_url: formData.get("audio_url"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }
  const d = parsed.data;

  const { data: hw } = await supabase
    .from("homework")
    .select("course_id")
    .eq("id", d.homework_id)
    .single<{ course_id: string }>();
  if (!hw) return { error: t.homework.actions.notFound };

  const { count } = await supabase
    .from("question_sets")
    .select("id", { count: "exact", head: true })
    .eq("homework_id", d.homework_id);

  const { error } = await supabase.from("question_sets").insert({
    homework_id: d.homework_id,
    title: d.title || null,
    passage_text: d.passage_text || null,
    audio_url: d.audio_url || null,
    order_index: count ?? 0,
  });
  if (error) return { error: t.homework.actions.sectionFailed };

  revalidatePath(homeworkPath(hw.course_id, d.homework_id));
  return { success: t.homework.actions.sectionAdded };
}

export async function deleteQuestionSetAction(formData: FormData) {
  const { supabase } = await requireRole("admin", "teacher");
  const setId = String(formData.get("question_set_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const homeworkId = String(formData.get("homework_id") ?? "");
  if (!setId || !courseId || !homeworkId) return;

  await supabase.from("question_sets").delete().eq("id", setId);
  revalidatePath(homeworkPath(courseId, homeworkId));
}

export async function createQuestionAction(
  _prev: HomeworkFormState,
  formData: FormData,
): Promise<HomeworkFormState> {
  const { t } = await getI18n();
  const { supabase } = await requireRole("admin", "teacher");
  const parsed = questionSchema.safeParse({
    question_set_id: formData.get("question_set_id"),
    question_type: formData.get("question_type"),
    prompt: formData.get("prompt"),
    marks: formData.get("marks") || 1,
    options_text: formData.get("options_text"),
    correct_value: formData.get("correct_value"),
    accepted_text: formData.get("accepted_text"),
    explanation: formData.get("explanation"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }
  const d = parsed.data;

  let options: string[] | null = null;
  let correctAnswer: { value?: string; accept?: string[] };
  if (d.question_type === "multiple_choice") {
    const lines = (d.options_text ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    options = lines.map(
      (line, i) => `${String.fromCharCode(65 + i)}  ${line}`,
    );
    correctAnswer = { value: (d.correct_value ?? "").trim().toUpperCase() };
  } else if (
    d.question_type === "true_false_ng" ||
    d.question_type === "yes_no_ng"
  ) {
    correctAnswer = { value: d.correct_value };
  } else {
    correctAnswer = {
      accept: (d.accepted_text ?? "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    };
  }

  const [{ data: setRow }, { data: top }] = await Promise.all([
    supabase
      .from("question_sets")
      .select("homework_id, homework:homework_id(course_id)")
      .eq("id", d.question_set_id)
      .single<{ homework_id: string; homework: { course_id: string } }>(),
    supabase
      .from("questions")
      .select("order_index")
      .eq("question_set_id", d.question_set_id)
      .order("order_index", { ascending: false })
      .limit(1),
  ]);
  if (!setRow) return { error: t.homework.actions.sectionNotFound };
  const nextIndex = ((top?.[0]?.order_index as number | undefined) ?? -1) + 1;

  const { data: question, error } = await supabase
    .from("questions")
    .insert({
      question_set_id: d.question_set_id,
      question_type: d.question_type,
      prompt: d.prompt,
      options,
      order_index: nextIndex,
      marks: d.marks,
    })
    .select("id")
    .single<{ id: string }>();
  if (error || !question) return { error: t.homework.actions.questionFailed };

  const { error: answerError } = await supabase
    .from("question_answers")
    .insert({
      question_id: question.id,
      correct_answer: correctAnswer,
      explanation: d.explanation || null,
    });
  if (answerError) {
    await supabase.from("questions").delete().eq("id", question.id);
    return { error: t.homework.actions.keyRolledBack };
  }

  revalidatePath(homeworkPath(setRow.homework.course_id, setRow.homework_id));
  return { success: t.homework.actions.questionAdded };
}

export async function deleteQuestionAction(formData: FormData) {
  const { supabase } = await requireRole("admin", "teacher");
  const questionId = String(formData.get("question_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const homeworkId = String(formData.get("homework_id") ?? "");
  if (!questionId || !courseId || !homeworkId) return;

  await supabase.from("questions").delete().eq("id", questionId);
  revalidatePath(homeworkPath(courseId, homeworkId));
}

function collectAnswers(formData: FormData): Record<string, string> {
  const answers: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("q_") && typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed) answers[key.slice(2)] = trimmed.slice(0, 2000);
    }
  }
  const text = formData.get("answer_text");
  if (typeof text === "string" && text.trim()) {
    answers.text = text.trim().slice(0, 20000);
  }
  const link = formData.get("answer_link");
  if (typeof link === "string" && link.trim()) {
    answers.link = link.trim().slice(0, 500);
  }
  return answers;
}

export async function submitHomeworkAction(
  _prev: HomeworkFormState,
  formData: FormData,
): Promise<HomeworkFormState> {
  const { t } = await getI18n();
  const { supabase, profile, user } = await requireUser();
  if (profile.role !== "student") return null;

  const homeworkId = String(formData.get("homework_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const intent = String(formData.get("intent") ?? "save");
  if (!homeworkId || !courseId) return { error: t.homework.actions.missingHomework };

  const answers = collectAnswers(formData);
  const link = answers.link;
  if (link && !/^https?:\/\//.test(link)) {
    return { error: t.homework.actions.linkHttp };
  }

  const submitting = intent === "submit";
  const payload: Partial<HomeworkSubmission> & {
    homework_id: string;
    student_id: string;
  } = {
    homework_id: homeworkId,
    student_id: user.id,
    answers,
    status: submitting ? "submitted" : "in_progress",
    submitted_at: submitting ? new Date().toISOString() : null,
  };

  const { error } = await supabase
    .from("homework_submissions")
    .upsert(payload, { onConflict: "homework_id,student_id" });
  if (error) {
    return { error: t.homework.actions.lockedMsg };
  }

  revalidatePath(homeworkPath(courseId, homeworkId));
  revalidatePath(`/courses/${courseId}`);
  return {
    success: submitting
      ? t.homework.actions.submittedMsg
      : t.homework.actions.draftSavedMsg,
  };
}

export async function reopenSubmissionAction(formData: FormData) {
  const { supabase } = await requireRole("admin", "teacher");
  const submissionId = String(formData.get("submission_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const homeworkId = String(formData.get("homework_id") ?? "");
  if (!submissionId || !courseId || !homeworkId) return;

  await supabase
    .from("homework_submissions")
    .update({ status: "in_progress" })
    .eq("id", submissionId);
  revalidatePath(homeworkPath(courseId, homeworkId));
}

export async function gradeSubmissionAction(
  _prev: HomeworkFormState,
  formData: FormData,
): Promise<HomeworkFormState> {
  const { t } = await getI18n();
  const { supabase, user } = await requireRole("admin", "teacher");
  const parsed = gradeSchema.safeParse({
    submission_id: formData.get("submission_id"),
    score: formData.get("score"),
    feedback_summary: formData.get("feedback_summary"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.homework.actions.checkScore };
  }
  const d = parsed.data;

  const { data: submission } = await supabase
    .from("homework_submissions")
    .select("homework_id, homework:homework_id(course_id, max_score)")
    .eq("id", d.submission_id)
    .single<{
      homework_id: string;
      homework: Pick<Homework, "course_id" | "max_score">;
    }>();
  if (!submission) return { error: t.homework.actions.submissionNotFound };

  const max = submission.homework.max_score;
  if (max != null && d.score > Number(max)) {
    return { error: fill(t.homework.actions.scoreAboveMax, { max }) };
  }

  const { error } = await supabase
    .from("homework_submissions")
    .update({
      score: d.score,
      max_score: max ?? null,
      feedback_summary: d.feedback_summary || null,
      status: "marked",
      marked_at: new Date().toISOString(),
      marked_by: user.id,
    })
    .eq("id", d.submission_id);
  if (error) return { error: t.homework.actions.gradeFailed };

  revalidatePath(
    homeworkPath(submission.homework.course_id, submission.homework_id),
  );
  return { success: t.homework.actions.gradeSaved };
}
