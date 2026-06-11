"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole, requireUser } from "@/lib/permissions";
import { getI18n } from "@/lib/i18n/server";
import {
  writingGradeSchema,
  writingTaskSchema,
  WRITING_TEXT_MAX,
} from "@/lib/validation/writing";
import type {
  WritingSubmission,
  WritingTask,
} from "@/types/database";

export type WritingFormState = { error?: string; success?: string } | null;

export interface WritingSaveState {
  error?: string;
  savedAt?: string;
  words?: number;
}

const detailPath = (courseId: string, homeworkId: string) =>
  `/courses/${courseId}/homework/${homeworkId}`;

async function loadOwnWriting(homeworkId: string) {
  const { supabase, profile, user } = await requireUser();
  if (profile.role !== "student") return null;
  const { data: taskData } = await supabase
    .from("writing_tasks")
    .select("*")
    .eq("homework_id", homeworkId)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  const task = taskData as WritingTask | null;
  if (!task) return null;
  const { data: subData } = await supabase
    .from("writing_submissions")
    .select("*")
    .eq("writing_task_id", task.id)
    .eq("student_id", user.id)
    .order("attempt_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  return {
    supabase,
    user,
    task,
    submission: subData as WritingSubmission | null,
  };
}

export async function saveWritingDraftAction(
  formData: FormData,
): Promise<WritingSaveState> {
  const { t } = await getI18n();
  const homeworkId = String(formData.get("homework_id") ?? "");
  const text = String(formData.get("text") ?? "").slice(0, WRITING_TEXT_MAX);
  const ctx = await loadOwnWriting(homeworkId);
  if (!ctx) return { error: t.writing.actions.taskMissing };
  const { supabase, task, submission } = ctx;

  if (submission && !["draft", "returned"].includes(submission.status)) {
    return { error: t.writing.actions.attemptClosed };
  }

  if (submission) {
    const { data, error } = await supabase
      .from("writing_submissions")
      .update({ text })
      .eq("id", submission.id)
      .select("word_count")
      .maybeSingle();
    if (error || !data) return { error: t.writing.actions.saveFailed };
    return {
      savedAt: new Date().toISOString(),
      words: (data as { word_count: number }).word_count,
    };
  }

  const { data, error } = await supabase
    .from("writing_submissions")
    .insert({ writing_task_id: task.id, text })
    .select("word_count")
    .maybeSingle();
  if (error || !data) return { error: t.writing.actions.saveFailed };
  return {
    savedAt: new Date().toISOString(),
    words: (data as { word_count: number }).word_count,
  };
}

export async function submitWritingAction(formData: FormData): Promise<void> {
  const homeworkId = String(formData.get("homework_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const text = String(formData.get("text") ?? "").slice(0, WRITING_TEXT_MAX);
  const ctx = await loadOwnWriting(homeworkId);
  if (!ctx) redirect(detailPath(courseId, homeworkId));
  const { supabase, task, submission } = ctx;

  if (!submission) {
    await supabase
      .from("writing_submissions")
      .insert({ writing_task_id: task.id, text, status: "submitted" });
  } else if (["draft", "returned"].includes(submission.status)) {
    await supabase
      .from("writing_submissions")
      .update({ text, status: "submitted" })
      .eq("id", submission.id);
  }

  revalidatePath(detailPath(courseId, homeworkId));
  redirect(`${detailPath(courseId, homeworkId)}?written=1`);
}

export async function upsertWritingTaskAction(
  _prev: WritingFormState,
  formData: FormData,
): Promise<WritingFormState> {
  const { supabase } = await requireRole("admin", "teacher");
  const { t } = await getI18n();
  const parsed = writingTaskSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }
  const d = parsed.data;
  const row = {
    task_type: d.task_type,
    prompt: d.prompt,
    instructions: d.instructions || null,
    prompt_image_url: d.prompt_image_url || null,
    min_words: d.min_words,
    suggested_time_minutes: d.suggested_time_minutes,
  };

  if (d.task_id) {
    const { error } = await supabase
      .from("writing_tasks")
      .update(row)
      .eq("id", d.task_id);
    if (error) return { error: t.writing.actions.taskSaveFailed };
  } else {
    const { error } = await supabase
      .from("writing_tasks")
      .insert({ ...row, homework_id: d.homework_id });
    if (error) return { error: t.writing.actions.taskSaveFailed };
  }
  revalidatePath(detailPath(d.course_id, d.homework_id));
  return { success: t.writing.actions.taskSaved };
}

export async function gradeWritingAction(
  _prev: WritingFormState,
  formData: FormData,
): Promise<WritingFormState> {
  const { supabase } = await requireRole("admin", "teacher");
  const { t } = await getI18n();
  const parsed = writingGradeSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }
  const d = parsed.data;
  const publishing = d.intent === "publish";
  if (
    publishing &&
    (d.ta_tr_score == null ||
      d.cc_score == null ||
      d.lr_score == null ||
      d.gra_score == null)
  ) {
    return { error: t.writing.actions.needAllBands };
  }

  const { error } = await supabase.from("writing_feedback").upsert(
    {
      submission_id: d.submission_id,
      ta_tr_score: d.ta_tr_score,
      cc_score: d.cc_score,
      lr_score: d.lr_score,
      gra_score: d.gra_score,
      strengths: d.strengths || null,
      weaknesses: d.weaknesses || null,
      action_plan: d.action_plan || null,
      teacher_comments: d.teacher_comments || null,
      status: publishing ? "published" : "draft",
    },
    { onConflict: "submission_id" },
  );
  if (error) return { error: t.writing.actions.gradeFailed };

  if (publishing) {
    await supabase
      .from("writing_submissions")
      .update({ status: "marked" })
      .eq("id", d.submission_id);
  }
  revalidatePath(detailPath(d.course_id, d.homework_id));
  return {
    success: publishing
      ? t.writing.actions.published
      : t.writing.actions.draftSavedMsg,
  };
}

export async function reopenWritingAction(formData: FormData): Promise<void> {
  const { supabase } = await requireRole("admin", "teacher");
  const submissionId = String(formData.get("submission_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const homeworkId = String(formData.get("homework_id") ?? "");
  if (!submissionId || !courseId || !homeworkId) return;

  await supabase
    .from("writing_feedback")
    .update({ status: "draft" })
    .eq("submission_id", submissionId);
  await supabase
    .from("writing_submissions")
    .update({ status: "returned" })
    .eq("id", submissionId);
  revalidatePath(detailPath(courseId, homeworkId));
}

