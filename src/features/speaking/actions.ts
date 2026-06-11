"use server";

import { revalidatePath } from "next/cache";
import { requireRole, requireUser } from "@/lib/permissions";
import { getI18n } from "@/lib/i18n/server";
import { tashkentInputToIso } from "@/lib/datetime";
import {
  speakingGradeSchema,
  speakingSlotSchema,
} from "@/lib/validation/speaking";

export type SpeakingFormState = { error?: string; success?: string } | null;

const speakingPath = (courseId: string) => `/courses/${courseId}?tab=speaking`;

function mapRpcError(message: string, t: Awaited<ReturnType<typeof getI18n>>["t"]) {
  if (message.includes("no longer open") || message.includes("already full")) {
    return t.speaking.actions.slotFull;
  }
  if (message.includes("already started")) return t.speaking.actions.slotStarted;
  if (message.includes("overlapping")) return t.speaking.actions.overlap;
  if (message.includes("2 hours")) return t.speaking.actions.tooLateToCancel;
  if (message.includes("not active")) return t.speaking.actions.bookingInactive;
  return t.speaking.actions.failed;
}

export async function createSlotAction(
  _prev: SpeakingFormState,
  formData: FormData,
): Promise<SpeakingFormState> {
  const { supabase, user } = await requireRole("admin", "teacher");
  const { t } = await getI18n();
  const parsed = speakingSlotSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }
  const d = parsed.data;
  const startIso = tashkentInputToIso(d.start_time);
  if (new Date(startIso).getTime() <= Date.now()) {
    return { error: t.speaking.actions.startInPast };
  }
  const endIso = new Date(
    new Date(startIso).getTime() + d.duration_minutes * 60_000,
  ).toISOString();

  const { error } = await supabase.from("speaking_slots").insert({
    course_id: d.course_id,
    teacher_id: user.id,
    start_time: startIso,
    end_time: endIso,
    capacity: d.capacity,
    platform: d.platform,
    join_url: d.join_url || null,
    notes: d.notes || null,
  });
  if (error) return { error: t.speaking.actions.slotCreateFailed };
  revalidatePath(speakingPath(d.course_id));
  return { success: t.speaking.actions.slotCreated };
}

export async function cancelSlotAction(formData: FormData): Promise<void> {
  const { supabase } = await requireRole("admin", "teacher");
  const slotId = String(formData.get("slot_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!slotId || !courseId) return;
  await supabase
    .from("speaking_slots")
    .update({ status: "cancelled" })
    .eq("id", slotId);
  revalidatePath(speakingPath(courseId));
}

export async function completeSlotAction(formData: FormData): Promise<void> {
  const { supabase } = await requireRole("admin", "teacher");
  const slotId = String(formData.get("slot_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!slotId || !courseId) return;
  await supabase
    .from("speaking_slots")
    .update({ status: "completed" })
    .eq("id", slotId);
  revalidatePath(speakingPath(courseId));
}

export async function bookSlotAction(
  _prev: SpeakingFormState,
  formData: FormData,
): Promise<SpeakingFormState> {
  const { supabase } = await requireUser();
  const { t } = await getI18n();
  const slotId = String(formData.get("slot_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!slotId || !courseId) return { error: t.speaking.actions.failed };
  const { error } = await supabase.rpc("book_speaking_slot", {
    p_slot_id: slotId,
  });
  if (error) return { error: mapRpcError(error.message, t) };
  revalidatePath(speakingPath(courseId));
  return { success: t.speaking.actions.booked };
}

export async function cancelBookingAction(
  _prev: SpeakingFormState,
  formData: FormData,
): Promise<SpeakingFormState> {
  const { supabase } = await requireUser();
  const { t } = await getI18n();
  const bookingId = String(formData.get("booking_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!bookingId || !courseId) return { error: t.speaking.actions.failed };
  const { error } = await supabase.rpc("cancel_speaking_booking", {
    p_booking_id: bookingId,
  });
  if (error) return { error: mapRpcError(error.message, t) };
  revalidatePath(speakingPath(courseId));
  return { success: t.speaking.actions.bookingCancelled };
}

export async function markAttendanceAction(formData: FormData): Promise<void> {
  const { supabase } = await requireRole("admin", "teacher");
  const bookingId = String(formData.get("booking_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!bookingId || !courseId || !["attended", "no_show"].includes(status)) {
    return;
  }
  await supabase
    .from("speaking_bookings")
    .update({ status })
    .eq("id", bookingId);
  revalidatePath(speakingPath(courseId));
}

export async function gradeSpeakingAction(
  _prev: SpeakingFormState,
  formData: FormData,
): Promise<SpeakingFormState> {
  const { supabase } = await requireRole("admin", "teacher");
  const { t } = await getI18n();
  const parsed = speakingGradeSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }
  const d = parsed.data;
  const publishing = d.intent === "publish";
  if (
    publishing &&
    (d.fluency_score == null ||
      d.lexical_score == null ||
      d.grammar_score == null ||
      d.pronunciation_score == null)
  ) {
    return { error: t.speaking.actions.needAllBands };
  }

  const { error } = await supabase.from("speaking_feedback").upsert(
    {
      booking_id: d.booking_id,
      fluency_score: d.fluency_score,
      lexical_score: d.lexical_score,
      grammar_score: d.grammar_score,
      pronunciation_score: d.pronunciation_score,
      comments: d.comments || null,
      action_plan: d.action_plan || null,
      recording_url: d.recording_url || null,
      status: publishing ? "published" : "draft",
    },
    { onConflict: "booking_id" },
  );
  if (error) return { error: t.speaking.actions.gradeFailed };
  revalidatePath(speakingPath(d.course_id));
  return {
    success: publishing
      ? t.speaking.actions.published
      : t.speaking.actions.draftSavedMsg,
  };
}

export async function reopenSpeakingFeedbackAction(
  formData: FormData,
): Promise<void> {
  const { supabase } = await requireRole("admin", "teacher");
  const bookingId = String(formData.get("booking_id") ?? "");
  const courseId = String(formData.get("course_id") ?? "");
  if (!bookingId || !courseId) return;
  await supabase
    .from("speaking_feedback")
    .update({ status: "draft" })
    .eq("booking_id", bookingId);
  revalidatePath(speakingPath(courseId));
}
