"use server";

import { revalidatePath } from "next/cache";
import { requireRole, requireUser } from "@/lib/permissions";
import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import {
  lessonSchema,
  moduleSchema,
  updateLessonSchema,
} from "@/lib/validation/lesson";
import { tashkentInputToIso } from "@/lib/datetime";
import type { Lesson } from "@/types/database";

export type ContentFormState = { error?: string; success?: string } | null;

function coursePath(courseId: string) {
  return `/courses/${courseId}`;
}

export async function createModuleAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  const { t } = await getI18n();
  const { supabase } = await requireRole("admin", "teacher");
  const parsed = moduleSchema.safeParse({
    course_id: formData.get("course_id"),
    title: formData.get("title"),
    description: formData.get("description"),
    available_from: formData.get("available_from"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }
  const d = parsed.data;

  const { count } = await supabase
    .from("modules")
    .select("id", { count: "exact", head: true })
    .eq("course_id", d.course_id);

  const { error } = await supabase.from("modules").insert({
    course_id: d.course_id,
    title: d.title,
    description: d.description || null,
    available_from: d.available_from || null,
    order_index: count ?? 0,
  });
  if (error) return { error: t.lessons.moduleFailed };

  revalidatePath(coursePath(d.course_id));
  return { success: fill(t.lessons.moduleAdded, { title: d.title }) };
}

export async function deleteModuleAction(formData: FormData) {
  const { supabase } = await requireRole("admin", "teacher");
  const moduleId = String(formData.get("module_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!moduleId || !courseId) return;

  const { count } = await supabase
    .from("lessons")
    .select("id", { count: "exact", head: true })
    .eq("module_id", moduleId);
  if ((count ?? 0) > 0) return;

  await supabase.from("modules").delete().eq("id", moduleId);
  revalidatePath(coursePath(courseId));
}

export async function createLessonAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  const { t } = await getI18n();
  const { supabase } = await requireRole("admin", "teacher");
  const parsed = lessonSchema.safeParse({
    course_id: formData.get("course_id"),
    module_id: formData.get("module_id") ?? "",
    title: formData.get("title"),
    description: formData.get("description"),
    skill: formData.get("skill"),
    content_type: formData.get("content_type"),
    recording_url: formData.get("recording_url"),
    duration_minutes: formData.get("duration_minutes") || undefined,
    available_from: formData.get("available_from"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }
  const d = parsed.data;

  let siblings = supabase
    .from("lessons")
    .select("order_index")
    .eq("course_id", d.course_id)
    .order("order_index", { ascending: false })
    .limit(1);
  siblings = d.module_id
    ? siblings.eq("module_id", d.module_id)
    : siblings.is("module_id", null);
  const { data: top } = await siblings;
  const nextIndex = ((top?.[0]?.order_index as number | undefined) ?? -1) + 1;

  const { error } = await supabase.from("lessons").insert({
    course_id: d.course_id,
    module_id: d.module_id || null,
    title: d.title,
    description: d.description || null,
    skill: d.skill,
    content_type: d.content_type,
    recording_url: d.recording_url || null,
    duration_minutes: d.duration_minutes ?? null,
    available_from: d.available_from
      ? tashkentInputToIso(d.available_from)
      : null,
    order_index: nextIndex,
    is_published: false,
  });
  if (error) return { error: t.lessons.lessonFailed };

  revalidatePath(coursePath(d.course_id));
  return { success: fill(t.lessons.lessonAdded, { title: d.title }) };
}

export async function updateLessonAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  const { t } = await getI18n();
  const { supabase } = await requireRole("admin", "teacher");
  const parsed = updateLessonSchema.safeParse({
    lesson_id: formData.get("lesson_id"),
    module_id: formData.get("module_id") ?? "",
    title: formData.get("title"),
    description: formData.get("description"),
    skill: formData.get("skill"),
    content_type: formData.get("content_type"),
    recording_url: formData.get("recording_url"),
    duration_minutes: formData.get("duration_minutes") || undefined,
    available_from: formData.get("available_from"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }
  const d = parsed.data;

  const { data: updated, error } = await supabase
    .from("lessons")
    .update({
      module_id: d.module_id || null,
      title: d.title,
      description: d.description || null,
      skill: d.skill,
      content_type: d.content_type,
      recording_url: d.recording_url || null,
      duration_minutes: d.duration_minutes ?? null,
      available_from: d.available_from
        ? tashkentInputToIso(d.available_from)
        : null,
    })
    .eq("id", d.lesson_id)
    .select("course_id")
    .single<{ course_id: string }>();
  if (error || !updated) return { error: t.lessons.lessonSaveFailed };

  revalidatePath(coursePath(updated.course_id));
  revalidatePath(`${coursePath(updated.course_id)}/lessons/${d.lesson_id}`);
  return { success: t.lessons.lessonSaved };
}

export async function toggleLessonPublishedAction(formData: FormData) {
  const { supabase } = await requireRole("admin", "teacher");
  const lessonId = String(formData.get("lesson_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const publish = String(formData.get("publish") ?? "") === "true";
  if (!lessonId || !courseId) return;

  await supabase
    .from("lessons")
    .update({ is_published: publish })
    .eq("id", lessonId);
  revalidatePath(coursePath(courseId));
}

export async function moveLessonAction(formData: FormData) {
  const { supabase } = await requireRole("admin", "teacher");
  const lessonId = String(formData.get("lesson_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const direction = String(formData.get("direction") ?? "");
  if (!lessonId || !courseId || !["up", "down"].includes(direction)) return;

  const { data: current } = await supabase
    .from("lessons")
    .select("id, module_id, order_index")
    .eq("id", lessonId)
    .single<Pick<Lesson, "id" | "module_id" | "order_index">>();
  if (!current) return;

  let query = supabase
    .from("lessons")
    .select("id, order_index")
    .eq("course_id", courseId)
    .order("order_index");
  query = current.module_id
    ? query.eq("module_id", current.module_id)
    : query.is("module_id", null);
  const { data: siblings } = await query;
  if (!siblings) return;

  const index = siblings.findIndex((l) => l.id === lessonId);
  const swapWith = direction === "up" ? siblings[index - 1] : siblings[index + 1];
  if (index < 0 || !swapWith) return;

  await Promise.all([
    supabase
      .from("lessons")
      .update({ order_index: swapWith.order_index })
      .eq("id", current.id),
    supabase
      .from("lessons")
      .update({ order_index: current.order_index })
      .eq("id", swapWith.id),
  ]);
  revalidatePath(coursePath(courseId));
}

export async function deleteLessonAction(formData: FormData) {
  const { supabase } = await requireRole("admin", "teacher");
  const lessonId = String(formData.get("lesson_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!lessonId || !courseId) return;

  await supabase.from("lessons").delete().eq("id", lessonId);
  revalidatePath(coursePath(courseId));
}

export type WatchState = { watched: boolean } | null;

export async function toggleWatchedAction(
  _prev: WatchState,
  formData: FormData,
): Promise<WatchState> {
  const { supabase, profile, user } = await requireUser();
  if (profile.role !== "student") return null;

  const lessonId = String(formData.get("lesson_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const watched = String(formData.get("watched") ?? "") === "true";
  if (!lessonId) return null;

  const { error } = await supabase.from("lesson_progress").upsert(
    {
      lesson_id: lessonId,
      student_id: user.id,
      watched,
      watched_at: watched ? new Date().toISOString() : null,
      progress_percent: watched ? 100 : 0,
    },
    { onConflict: "lesson_id,student_id" },
  );
  if (error) return null;

  if (courseId) {
    revalidatePath(coursePath(courseId));
    revalidatePath(`${coursePath(courseId)}/lessons/${lessonId}`);
  }
  return { watched };
}
