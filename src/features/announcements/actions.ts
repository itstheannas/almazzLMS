"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/permissions";
import { getI18n } from "@/lib/i18n/server";
import { announcementSchema } from "@/lib/validation/session";

export type AnnouncementFormState = { error?: string; success?: string } | null;

export async function createAnnouncementAction(
  _prev: AnnouncementFormState,
  formData: FormData,
): Promise<AnnouncementFormState> {
  const { t } = await getI18n();
  const { supabase, user } = await requireRole("admin", "teacher");
  const parsed = announcementSchema.safeParse({
    course_id: formData.get("course_id"),
    title: formData.get("title"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }
  const d = parsed.data;

  const { error } = await supabase.from("announcements").insert({
    course_id: d.course_id,
    title: d.title,
    body: d.body,
    audience: "course",
    created_by: user.id,
  });
  if (error) return { error: t.announcements.postFailed };

  revalidatePath(`/courses/${d.course_id}`);
  return { success: t.announcements.posted };
}

export async function deleteAnnouncementAction(formData: FormData) {
  const { supabase } = await requireRole("admin", "teacher");
  const announcementId = String(formData.get("announcement_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!announcementId || !courseId) return;

  await supabase.from("announcements").delete().eq("id", announcementId);
  revalidatePath(`/courses/${courseId}`);
}
