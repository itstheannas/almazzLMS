"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import {
  createSlotAction,
  type SpeakingFormState,
} from "@/features/speaking/actions";
import {
  SLOT_DURATIONS,
  SPEAKING_PLATFORMS,
} from "@/lib/validation/speaking";
import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

export function SlotForm({ courseId }: { courseId: string }) {
  const t = useT();
  const [state, formAction, pending] = useActionState<SpeakingFormState, FormData>(
    createSlotAction,
    null,
  );
  useEffect(() => {
    if (state?.success) toast.success(state.success);
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="course_id" value={courseId} />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label>{t.speaking.form.start}</Label>
          <Input name="start_time" type="datetime-local" required />
        </div>
        <div className="space-y-1.5">
          <Label>{t.speaking.form.duration}</Label>
          <Select name="duration_minutes" defaultValue="20">
            {SLOT_DURATIONS.map((m) => (
              <option key={m} value={m}>
                {m} {t.player.minShort}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>{t.speaking.form.capacity}</Label>
          <Input
            name="capacity"
            type="number"
            min={1}
            max={12}
            defaultValue={1}
            required
          />
          <p className="text-xs text-ink-faint">{t.speaking.form.capacityHint}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>{t.speaking.form.platform}</Label>
          <Select name="platform" defaultValue="google_meet">
            {SPEAKING_PLATFORMS.map((value) => (
              <option key={value} value={value}>
                {t.labels.speakingPlatforms[value]}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>{t.speaking.form.joinUrl}</Label>
          <Input
            name="join_url"
            type="url"
            inputMode="url"
            placeholder="https://meet.google.com/…"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>{t.speaking.form.notes}</Label>
        <Textarea
          name="notes"
          rows={2}
          placeholder={t.speaking.form.notesPlaceholder}
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? t.common.creating : t.speaking.form.publishSlot}
      </Button>
    </form>
  );
}
