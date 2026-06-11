"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/permissions";
import { announcementSchema } from "@/lib/validation/session";

export type AnnouncementFormState = { error?: string; success?: string } | null;

export async function createAnnouncementAction(
  _prev: AnnouncementFormState,
  formData: FormData,
): Promise<AnnouncementFormState> {
  const { supabase, user } = await requireRole("admin", "teacher");
  const parsed = announcementSchema.safeParse({
    course_id: formData.get("course_id"),
    title: formData.get("title"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form" };
  }
  const d = parsed.data;

  const { error } = await supabase.from("announcements").insert({
    course_id: d.course_id,
    title: d.title,
    body: d.body,
    audience: "course",
    created_by: user.id,
  });
  if (error) return { error: "Could not post the announcement." };

  revalidatePath(`/courses/${d.course_id}`);
  return { success: "Announcement posted." };
}

export async function deleteAnnouncementAction(formData: FormData) {
  const { supabase } = await requireRole("admin", "teacher");
  const announcementId = String(formData.get("announcement_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!announcementId || !courseId) return;

  await supabase.from("announcements").delete().eq("id", announcementId);
  revalidatePath(`/courses/${courseId}`);
}
