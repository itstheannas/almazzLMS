"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { CalendarPlus, CalendarX } from "lucide-react";
import {
  bookSlotAction,
  cancelBookingAction,
  type SpeakingFormState,
} from "@/features/speaking/actions";
import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";

export function BookSlotButton({
  slotId,
  courseId,
}: {
  slotId: string;
  courseId: string;
}) {
  const t = useT();
  const [state, formAction, pending] = useActionState<SpeakingFormState, FormData>(
    bookSlotAction,
    null,
  );
  useEffect(() => {
    if (state?.error) toast.error(state.error);
    if (state?.success) toast.success(state.success);
  }, [state]);
  return (
    <form action={formAction}>
      <input type="hidden" name="slot_id" value={slotId} />
      <input type="hidden" name="course_id" value={courseId} />
      <Button type="submit" variant="accent" size="sm" disabled={pending}>
        <CalendarPlus className="h-4 w-4" />
        {pending ? t.speaking.booking : t.speaking.bookCta}
      </Button>
    </form>
  );
}

export function CancelBookingButton({
  bookingId,
  courseId,
}: {
  bookingId: string;
  courseId: string;
}) {
  const t = useT();
  const [state, formAction, pending] = useActionState<SpeakingFormState, FormData>(
    cancelBookingAction,
    null,
  );
  useEffect(() => {
    if (state?.error) toast.error(state.error);
    if (state?.success) toast.success(state.success);
  }, [state]);
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!window.confirm(t.speaking.cancelConfirm)) e.preventDefault();
      }}
    >
      <input type="hidden" name="booking_id" value={bookingId} />
      <input type="hidden" name="course_id" value={courseId} />
      <Button
        type="submit"
        variant="ghost"
        size="sm"
        disabled={pending}
        className="text-ink-faint hover:text-red-600"
      >
        <CalendarX className="h-4 w-4" />
        {pending ? t.speaking.cancelling : t.speaking.cancelCta}
      </Button>
    </form>
  );
}
