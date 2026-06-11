"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/permissions";
import { createServiceClient } from "@/lib/supabase/admin";
import { getI18n } from "@/lib/i18n/server";
import { markPaper, type AnswerKey } from "@/lib/marking/engine";
import type {
  Homework,
  HomeworkSubmission,
  Question,
} from "@/types/database";

export type TestActionState = { error?: string; savedAt?: string } | null;

const GRACE_MS = 90_000;

function testPath(courseId: string, homeworkId: string) {
  return `/courses/${courseId}/homework/${homeworkId}/test`;
}

function detailPath(courseId: string, homeworkId: string) {
  return `/courses/${courseId}/homework/${homeworkId}`;
}

function collectTestAnswers(formData: FormData): Record<string, string> {
  const answers: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("q_") && typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed) answers[key.slice(2)] = trimmed.slice(0, 500);
    }
  }
  return answers;
}

async function loadOwnTestContext(homeworkId: string) {
  const { supabase, profile, user } = await requireUser();
  if (profile.role !== "student") return null;

  const { data: homeworkData } = await supabase
    .from("homework")
    .select("*")
    .eq("id", homeworkId)
    .maybeSingle();
  const homework = homeworkData as Homework | null;
  if (
    !homework ||
    (homework.homework_type !== "reading_set" &&
      homework.homework_type !== "listening_set")
  ) {
    return null;
  }

  const { data: submissionData } = await supabase
    .from("homework_submissions")
    .select("*")
    .eq("homework_id", homeworkId)
    .eq("student_id", user.id)
    .maybeSingle();

  return {
    supabase,
    user,
    homework,
    submission: submissionData as HomeworkSubmission | null,
  };
}

export async function startTestAction(
  _prev: TestActionState,
  formData: FormData,
): Promise<TestActionState> {
  const { t } = await getI18n();
  const homeworkId = String(formData.get("homework_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!homeworkId || !courseId)
    return { error: t.homework.actions.missingHomework };

  const ctx = await loadOwnTestContext(homeworkId);
  if (!ctx) return { error: t.homework.actions.notFound };

  if (ctx.submission && ctx.submission.status !== "in_progress") {
    redirect(detailPath(courseId, homeworkId));
  }

  if (!ctx.submission) {
    const service = createServiceClient();
    const { error } = await service.from("homework_submissions").insert({
      homework_id: homeworkId,
      student_id: ctx.user.id,
    });
    if (error && !error.message.includes("duplicate")) {
      return { error: t.player.startFailed };
    }
  }

  redirect(testPath(courseId, homeworkId));
}

export async function saveTestProgressAction(
  _prev: TestActionState,
  formData: FormData,
): Promise<TestActionState> {
  const { t } = await getI18n();
  const homeworkId = String(formData.get("homework_id") ?? "");
  if (!homeworkId) return { error: t.homework.actions.missingHomework };

  const ctx = await loadOwnTestContext(homeworkId);
  if (!ctx?.submission || ctx.submission.status !== "in_progress") {
    return { error: t.player.attemptClosed };
  }

  const answers = collectTestAnswers(formData);
  const { error } = await ctx.supabase
    .from("homework_submissions")
    .update({ answers })
    .eq("id", ctx.submission.id);
  if (error) return { error: t.player.saveFailed };

  return { savedAt: new Date().toISOString() };
}

export async function submitTestAction(
  _prev: TestActionState,
  formData: FormData,
): Promise<TestActionState> {
  const { t } = await getI18n();
  const homeworkId = String(formData.get("homework_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!homeworkId || !courseId)
    return { error: t.homework.actions.missingHomework };

  const ctx = await loadOwnTestContext(homeworkId);
  if (!ctx) return { error: t.homework.actions.notFound };
  if (!ctx.submission) return { error: t.player.attemptClosed };
  if (ctx.submission.status !== "in_progress") {
    redirect(detailPath(courseId, homeworkId));
  }

  const { data: setData } = await ctx.supabase
    .from("question_sets")
    .select("id")
    .eq("homework_id", homeworkId)
    .order("order_index");
  const setIds = ((setData ?? []) as { id: string }[]).map((s) => s.id);

  let questions: Question[] = [];
  if (setIds.length > 0) {
    const { data: questionData } = await ctx.supabase
      .from("questions")
      .select("id, question_type, marks, question_set_id, order_index")
      .in("question_set_id", setIds)
      .order("order_index");
    questions = (questionData ?? []) as Question[];
  }
  if (questions.length === 0) return { error: t.player.attemptClosed };

  const service = createServiceClient();
  const { data: keyData } = await service
    .from("question_answers")
    .select("question_id, correct_answer")
    .in("question_id", questions.map((q) => q.id));
  const keys = new Map<string, AnswerKey>(
    ((keyData ?? []) as { question_id: string; correct_answer: AnswerKey }[]).map(
      (row) => [row.question_id, row.correct_answer],
    ),
  );

  const answers = collectTestAnswers(formData);
  const result = markPaper(
    questions.map((q) => ({
      id: q.id,
      question_type: q.question_type,
      marks: Number(q.marks) || 0,
    })),
    keys,
    answers,
  );

  const startedAt = new Date(ctx.submission.started_at).getTime();
  const now = Date.now();
  const limitMs = ctx.homework.time_limit_minutes
    ? ctx.homework.time_limit_minutes * 60_000
    : null;
  const late = limitMs !== null && now > startedAt + limitMs + GRACE_MS;

  const breakdownItems: Record<string, { g: string | null; c: 0 | 1 }> = {};
  for (const item of result.items) {
    breakdownItems[item.id] = { g: item.given, c: item.correct ? 1 : 0 };
  }

  const { error } = await service
    .from("homework_submissions")
    .update({
      answers,
      status: "marked",
      submitted_at: new Date(now).toISOString(),
      marked_at: new Date(now).toISOString(),
      score: result.score,
      max_score: result.maxScore,
      auto_marked: true,
      breakdown: {
        v: 1,
        items: breakdownItems,
        meta: {
          sec: Math.round((now - startedAt) / 1000),
          late,
          correct: result.correctCount,
          total: result.total,
        },
      },
    })
    .eq("id", ctx.submission.id)
    .eq("status", "in_progress");
  if (error) return { error: t.player.submitFailed };

  revalidatePath(detailPath(courseId, homeworkId));
  revalidatePath(`/courses/${courseId}`);
  redirect(`${detailPath(courseId, homeworkId)}?result=1`);
}
