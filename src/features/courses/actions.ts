"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/permissions";
import { createCourseSchema } from "@/lib/validation/course";
import { emailLookupSchema } from "@/lib/validation/membership";
import type { Profile } from "@/types/database";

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
    return { error: parsed.error.issues[0]?.message ?? "Check the form" };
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
    return { error: "Could not create the course. Try a different title." };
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
  const { supabase } = await requireRole("admin");
  const courseId = String(formData.get("course_id") ?? "");
  const parsed = emailLookupSchema.safeParse({ email: formData.get("email") });
  if (!courseId) return { error: "Missing course" };
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the email" };
  }

  const { data: teacher } = await supabase
    .from("profiles")
    .select("id, role, full_name")
    .eq("email", parsed.data.email)
    .single<Pick<Profile, "id" | "role" | "full_name">>();

  if (!teacher) {
    return { error: "No account with that email. Create it in People first." };
  }
  if (teacher.role !== "teacher" && teacher.role !== "admin") {
    return { error: `${teacher.full_name} is not a teacher account.` };
  }

  const { error } = await supabase.from("course_teachers").insert({
    course_id: courseId,
    teacher_id: teacher.id,
  });

  if (error) {
    return { error: "That teacher is already assigned to this course." };
  }

  revalidatePath(`/courses/${courseId}`);
  return { success: `${teacher.full_name} assigned to the course.` };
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
  const { supabase, profile } = await requireRole("admin", "teacher");
  const courseId = String(formData.get("course_id") ?? "");
  const parsed = emailLookupSchema.safeParse({ email: formData.get("email") });
  if (!courseId) return { error: "Missing course" };
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the email" };
  }

  if (profile.role === "teacher") {
    const { data: mine } = await supabase
      .from("course_teachers")
      .select("id")
      .eq("course_id", courseId)
      .eq("teacher_id", profile.id)
      .maybeSingle();
    if (!mine) return { error: "You are not assigned to this course." };
  }

  const { data: student } = await supabase
    .from("profiles")
    .select("id, role, full_name, status")
    .eq("email", parsed.data.email)
    .single<Pick<Profile, "id" | "role" | "full_name" | "status">>();

  if (!student) {
    return { error: "No account with that email. Create it in People first." };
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
    return { error: "That student is already enrolled in this course." };
  }

  revalidatePath(`/courses/${courseId}`);
  return { success: `${student.full_name} enrolled.` };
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
