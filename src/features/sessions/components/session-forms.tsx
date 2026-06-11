"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  createSessionAction,
  saveRecordingAction,
  type SessionFormState,
} from "@/features/sessions/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { useT } from "@/lib/i18n/client";

export function SessionForm({ courseId }: { courseId: string }) {
  const t = useT();
  const [state, formAction, pending] = useActionState<SessionFormState, FormData>(
    createSessionAction,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) {
      toast.success(state.success);
      formRef.current?.reset();
      formRef.current?.closest("details")?.removeAttribute("open");
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="course_id" value={courseId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label>{t.sessions.classTitle}</Label>
          <Input
            name="title"
            placeholder={t.sessions.classTitlePlaceholder}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>{t.sessions.starts}</Label>
          <Input name="scheduled_start" type="datetime-local" required />
        </div>
        <div className="space-y-1.5">
          <Label>{t.sessions.ends}</Label>
          <Input name="scheduled_end" type="datetime-local" required />
        </div>
        <div className="space-y-1.5">
          <Label>{t.sessions.platform}</Label>
          <Select name="platform" defaultValue="google_meet">
            {(
              Object.keys(t.labels.sessionPlatforms) as Array<
                keyof typeof t.labels.sessionPlatforms
              >
            ).map((value) => (
              <option key={value} value={value}>
                {t.labels.sessionPlatforms[value]}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>{t.sessions.joinLink}</Label>
          <Input
            name="join_url"
            type="url"
            inputMode="url"
            placeholder="https://meet.google.com/…"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>{t.sessions.prepare}</Label>
        <Textarea
          name="description"
          rows={2}
          placeholder={t.sessions.preparePlaceholder}
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? t.common.scheduling : t.sessions.scheduleCta}
      </Button>
    </form>
  );
}

export function RecordingForm({ sessionId }: { sessionId: string }) {
  const t = useT();
  const [state, formAction, pending] = useActionState<SessionFormState, FormData>(
    saveRecordingAction,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) {
      toast.success(state.success);
      formRef.current?.closest("details")?.removeAttribute("open");
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-2">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="session_id" value={sessionId} />
      <div className="flex gap-2">
        <Input
          name="recording_url"
          type="url"
          inputMode="url"
          placeholder={t.sessions.recordingPlaceholder}
          required
          className="flex-1"
        />
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? t.common.saving : t.sessions.attach}
        </Button>
      </div>
    </form>
  );
}
