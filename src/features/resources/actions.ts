"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/permissions";
import { getI18n } from "@/lib/i18n/server";
import { resourceSchema } from "@/lib/validation/resources";

export type ResourceFormState = { error?: string; success?: string } | null;

const resourcesPath = (courseId: string) => `/courses/${courseId}?tab=resources`;

export async function addResourceAction(
  _prev: ResourceFormState,
  formData: FormData,
): Promise<ResourceFormState> {
  const { supabase } = await requireRole("admin", "teacher");
  const { t } = await getI18n();
  const parsed = resourceSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }
  const d = parsed.data;
  const { error } = await supabase.from("resources").insert({
    course_id: d.course_id,
    title: d.title,
    description: d.description || null,
    resource_type: d.resource_type,
    skill: d.skill || null,
    url: d.url,
  });
  if (error) return { error: t.resources.actions.addFailed };
  revalidatePath(resourcesPath(d.course_id));
  return { success: t.resources.actions.added };
}

export async function deleteResourceAction(formData: FormData): Promise<void> {
  const { supabase } = await requireRole("admin", "teacher");
  const resourceId = String(formData.get("resource_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!resourceId || !courseId) return;
  await supabase.from("resources").delete().eq("id", resourceId);
  revalidatePath(resourcesPath(courseId));
}
