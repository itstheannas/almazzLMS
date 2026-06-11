"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/permissions";
import { createServiceClient } from "@/lib/supabase/admin";
import { tashkentToday } from "@/lib/datetime";
import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import { createCourseSchema } from "@/lib/validation/course";
import { emailLookupSchema } from "@/lib/validation/membership";
import type {
  Course,
  Homework,
  Lesson,
  Module,
  Profile,
  Question,
  QuestionSet,
  WritingTask,
} from "@/types/database";

export type CourseFormState = { error?: string; success?: string } | null;

function slugify(title: string) {
  const base = title
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "course"}-${suffix}`;
}

export async function createCourseAction(
  _prev: CourseFormState,
  formData: FormData,
): Promise<CourseFormState> {
  const { t } = await getI18n();
  const { supabase, user } = await requireRole("admin");

  const parsed = createCourseSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    course_type: formData.get("course_type"),
    level: formData.get("level"),
    language: formData.get("language"),
    start_date: formData.get("start_date"),
    end_date: formData.get("end_date"),
    capacity: formData.get("capacity") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }

  const d = parsed.data;
  const { data: course, error } = await supabase
    .from("courses")
    .insert({
      title: d.title,
      slug: slugify(d.title),
      description: d.description || null,
      course_type: d.course_type,
      level: d.level,
      language: d.language,
      start_date: d.start_date,
      end_date: d.end_date || null,
      capacity: d.capacity ?? null,
      status: "draft",
      created_by: user.id,
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !course) {
    return { error: t.courses.createCourseFailed };
  }

  redirect(`/courses/${course.id}`);
}

export async function setCourseStatusAction(formData: FormData) {
  const { supabase } = await requireRole("admin");
  const courseId = String(formData.get("course_id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!courseId || !["draft", "active", "archived"].includes(status)) return;

  await supabase.from("courses").update({ status }).eq("id", courseId);
  revalidatePath(`/courses/${courseId}`);
  revalidatePath("/courses");
}

export async function assignTeacherAction(
  _prev: CourseFormState,
  formData: FormData,
): Promise<CourseFormState> {
  const { t } = await getI18n();
  const { supabase } = await requireRole("admin");
  const courseId = String(formData.get("course_id") ?? "");
  const parsed = emailLookupSchema.safeParse({ email: formData.get("email") });
  if (!courseId) return { error: t.courses.missingCourse };
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.auth.checkEmail };
  }

  const { data: teacher } = await supabase
    .from("profiles")
    .select("id, role, full_name")
    .eq("email", parsed.data.email)
    .single<Pick<Profile, "id" | "role" | "full_name">>();

  if (!teacher) {
    return { error: t.courses.noAccountEmail };
  }
  if (teacher.role !== "teacher" && teacher.role !== "admin") {
    return { error: `${teacher.full_name} is not a teacher account.` };
  }

  const { error } = await supabase.from("course_teachers").insert({
    course_id: courseId,
    teacher_id: teacher.id,
  });

  if (error) {
    return { error: t.courses.alreadyTeacher };
  }

  revalidatePath(`/courses/${courseId}`);
  return { success: fill(t.courses.teacherAssigned, { name: teacher.full_name }) };
}

export async function removeTeacherAction(formData: FormData) {
  const { supabase } = await requireRole("admin");
  const id = String(formData.get("id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!id) return;

  await supabase.from("course_teachers").delete().eq("id", id);
  revalidatePath(`/courses/${courseId}`);
}

export async function enrollStudentAction(
  _prev: CourseFormState,
  formData: FormData,
): Promise<CourseFormState> {
  const { t } = await getI18n();
  const { supabase, profile } = await requireRole("admin", "teacher");
  const courseId = String(formData.get("course_id") ?? "");
  const parsed = emailLookupSchema.safeParse({ email: formData.get("email") });
  if (!courseId) return { error: t.courses.missingCourse };
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.auth.checkEmail };
  }

  if (profile.role === "teacher") {
    const { data: mine } = await supabase
      .from("course_teachers")
      .select("id")
      .eq("course_id", courseId)
      .eq("teacher_id", profile.id)
      .maybeSingle();
    if (!mine) return { error: t.courses.notYourCourse };
  }

  const { data: student } = await supabase
    .from("profiles")
    .select("id, role, full_name, status")
    .eq("email", parsed.data.email)
    .single<Pick<Profile, "id" | "role" | "full_name" | "status">>();

  if (!student) {
    return { error: t.courses.noAccountEmail };
  }
  if (student.role !== "student") {
    return { error: `${student.full_name} is not a student account.` };
  }
  if (student.status !== "active") {
    return { error: `${student.full_name}'s account is inactive.` };
  }

  const { error } = await supabase.from("enrollments").insert({
    course_id: courseId,
    student_id: student.id,
  });

  if (error) {
    return { error: t.courses.alreadyEnrolled };
  }

  revalidatePath(`/courses/${courseId}`);
  return { success: fill(t.courses.studentEnrolled, { name: student.full_name }) };
}

export async function setEnrollmentStatusAction(formData: FormData) {
  const { supabase } = await requireRole("admin", "teacher");
  const id = String(formData.get("id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !["active", "completed", "dropped"].includes(status)) return;

  await supabase
    .from("enrollments")
    .update({
      status,
      completed_at: status === "completed" ? new Date().toISOString() : null,
    })
    .eq("id", id);
  revalidatePath(`/courses/${courseId}`);
}

export async function duplicateCourseAction(formData: FormData) {
  const { t } = await getI18n();
  const { user } = await requireRole("admin");
  const courseId = String(formData.get("course_id") ?? "");
  if (!courseId) redirect("/courses");

  const service = createServiceClient();
  const { data: sourceData } = await service
    .from("courses")
    .select("*")
    .eq("id", courseId)
    .maybeSingle();
  const source = sourceData as Course | null;
  if (!source) redirect("/courses");

  const title = `${source.title}${t.courses.copyTitleSuffix}`.slice(0, 160);
  const { data: createdData, error: courseError } = await service
    .from("courses")
    .insert({
      title,
      slug: `${slugify(source.title).slice(0, 40)}-${Math.random().toString(36).slice(2, 7)}`,
      description: source.description,
      course_type: source.course_type,
      level: source.level,
      language: source.language,
      status: "draft",
      start_date: tashkentToday(),
      end_date: null,
      capacity: source.capacity,
      created_by: user.id,
    })
    .select("id")
    .single();
  if (courseError || !createdData) redirect(`/courses/${courseId}?duplicated=failed`);
  const newCourseId = createdData.id as string;

  const fail = async () => {
    await service.from("courses").delete().eq("id", newCourseId);
    redirect(`/courses/${courseId}?duplicated=failed`);
  };

  const { data: moduleRows } = await service
    .from("modules")
    .select("*")
    .eq("course_id", courseId)
    .order("order_index");
  const moduleMap = new Map<string, string>();
  for (const m of (moduleRows ?? []) as Module[]) {
    const { data: inserted, error } = await service
      .from("modules")
      .insert({
        course_id: newCourseId,
        title: m.title,
        description: m.description,
        order_index: m.order_index,
        available_from: null,
      })
      .select("id")
      .single();
    if (error || !inserted) return fail();
    moduleMap.set(m.id, inserted.id as string);
  }

  const { data: lessonRows } = await service
    .from("lessons")
    .select("*")
    .eq("course_id", courseId)
    .order("order_index");
  const lessonMap = new Map<string, string>();
  for (const l of (lessonRows ?? []) as Lesson[]) {
    const { data: inserted, error } = await service
      .from("lessons")
      .insert({
        course_id: newCourseId,
        module_id: l.module_id ? (moduleMap.get(l.module_id) ?? null) : null,
        title: l.title,
        description: l.description,
        skill: l.skill,
        content_type: l.content_type,
        recording_url: l.recording_url,
        duration_minutes: l.duration_minutes,
        order_index: l.order_index,
        is_published: l.is_published,
        available_from: null,
        created_by: user.id,
      })
      .select("id")
      .single();
    if (error || !inserted) return fail();
    lessonMap.set(l.id, inserted.id as string);
  }

  const { data: hwRows } = await service
    .from("homework")
    .select("*")
    .eq("course_id", courseId)
    .order("created_at");
  for (const hw of (hwRows ?? []) as Homework[]) {
    const { data: insertedHw, error: hwError } = await service
      .from("homework")
      .insert({
        course_id: newCourseId,
        lesson_id: hw.lesson_id ? (lessonMap.get(hw.lesson_id) ?? null) : null,
        title: hw.title,
        instructions: hw.instructions,
        skill: hw.skill,
        homework_type: hw.homework_type,
        grading: hw.grading,
        assigned_date: tashkentToday(),
        due_at: null,
        time_limit_minutes: hw.time_limit_minutes,
        max_score: hw.max_score,
        is_published: false,
        created_by: user.id,
      })
      .select("id")
      .single();
    if (hwError || !insertedHw) return fail();
    const newHwId = insertedHw.id as string;

    const { data: wtRows } = await service
      .from("writing_tasks")
      .select("*")
      .eq("homework_id", hw.id)
      .order("created_at");
    for (const wt of (wtRows ?? []) as WritingTask[]) {
      const { error: wtError } = await service.from("writing_tasks").insert({
        homework_id: newHwId,
        task_type: wt.task_type,
        prompt: wt.prompt,
        instructions: wt.instructions,
        prompt_image_url: wt.prompt_image_url,
        min_words: wt.min_words,
        suggested_time_minutes: wt.suggested_time_minutes,
      });
      if (wtError) return fail();
    }

    const { data: setRows } = await service
      .from("question_sets")
      .select("*")
      .eq("homework_id", hw.id)
      .order("order_index");
    for (const set of (setRows ?? []) as QuestionSet[]) {
      const { data: insertedSet, error: setError } = await service
        .from("question_sets")
        .insert({
          homework_id: newHwId,
          title: set.title,
          passage_text: set.passage_text,
          audio_url: set.audio_url,
          order_index: set.order_index,
        })
        .select("id")
        .single();
      if (setError || !insertedSet) return fail();

      const { data: questionRows } = await service
        .from("questions")
        .select("*, question_answers(correct_answer, explanation)")
        .eq("question_set_id", set.id)
        .order("order_index");
      for (const q of (questionRows ?? []) as (Question & {
        question_answers: {
          correct_answer: unknown;
          explanation: string | null;
        }[] | null;
      })[]) {
        const { data: insertedQ, error: qError } = await service
          .from("questions")
          .insert({
            question_set_id: insertedSet.id as string,
            question_type: q.question_type,
            prompt: q.prompt,
            options: q.options,
            marks: q.marks,
            order_index: q.order_index,
          })
          .select("id")
          .single();
        if (qError || !insertedQ) return fail();
        const keyRow = q.question_answers?.[0];
        if (keyRow?.correct_answer) {
          const { error: keyError } = await service
            .from("question_answers")
            .insert({
              question_id: insertedQ.id as string,
              correct_answer: keyRow.correct_answer,
              explanation: keyRow.explanation,
            });
          if (keyError) return fail();
        }
      }
    }
  }

  revalidatePath("/courses");
  redirect(`/courses/${newCourseId}?duplicated=1`);
}
