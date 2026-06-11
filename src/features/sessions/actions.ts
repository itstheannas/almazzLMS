"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/permissions";
import { recordingSchema, sessionSchema } from "@/lib/validation/session";
import { tashkentInputToIso } from "@/lib/datetime";

export type SessionFormState = { error?: string; success?: string } | null;

export async function createSessionAction(
  _prev: SessionFormState,
  formData: FormData,
): Promise<SessionFormState> {
  const { supabase, user } = await requireRole("admin", "teacher");
  const parsed = sessionSchema.safeParse({
    course_id: formData.get("course_id"),
    title: formData.get("title"),
    description: formData.get("description"),
    platform: formData.get("platform"),
    join_url: formData.get("join_url"),
    scheduled_start: formData.get("scheduled_start"),
    scheduled_end: formData.get("scheduled_end"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form" };
  }
  const d = parsed.data;

  const { error } = await supabase.from("live_sessions").insert({
    course_id: d.course_id,
    title: d.title,
    description: d.description || null,
    platform: d.platform,
    join_url: d.join_url || null,
    scheduled_start: tashkentInputToIso(d.scheduled_start),
    scheduled_end: tashkentInputToIso(d.scheduled_end),
    teacher_id: user.id,
    status: "scheduled",
  });
  if (error) return { error: "Could not schedule the class." };

  revalidatePath(`/courses/${d.course_id}`);
  return { success: `“${d.title}” is on the schedule.` };
}

export async function cancelSessionAction(formData: FormData) {
  const { supabase } = await requireRole("admin", "teacher");
  const sessionId = String(formData.get("session_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!sessionId || !courseId) return;

  await supabase
    .from("live_sessions")
    .update({ status: "cancelled" })
    .eq("id", sessionId);
  revalidatePath(`/courses/${courseId}`);
}

export async function deleteSessionAction(formData: FormData) {
  const { supabase } = await requireRole("admin", "teacher");
  const sessionId = String(formData.get("session_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!sessionId || !courseId) return;

  await supabase.from("live_sessions").delete().eq("id", sessionId);
  revalidatePath(`/courses/${courseId}`);
}

export async function saveRecordingAction(
  _prev: SessionFormState,
  formData: FormData,
): Promise<SessionFormState> {
  const { supabase } = await requireRole("admin", "teacher");
  const parsed = recordingSchema.safeParse({
    session_id: formData.get("session_id"),
    recording_url: formData.get("recording_url"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Paste a valid link" };
  }

  const { data, error } = await supabase
    .from("live_sessions")
    .update({ recording_url: parsed.data.recording_url, status: "completed" })
    .eq("id", parsed.data.session_id)
    .select("course_id")
    .single<{ course_id: string }>();
  if (error || !data) return { error: "Could not save the recording link." };

  revalidatePath(`/courses/${data.course_id}`);
  return { success: "Recording attached — students can watch it now." };
}
