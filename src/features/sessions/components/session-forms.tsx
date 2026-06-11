"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  createSessionAction,
  saveRecordingAction,
  type SessionFormState,
} from "@/features/sessions/actions";
import { SESSION_PLATFORMS } from "@/lib/validation/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

export function SessionForm({ courseId }: { courseId: string }) {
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
          <Label>Class title</Label>
          <Input
            name="title"
            placeholder="Speaking drills: Part 2 cue cards"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Starts (Tashkent time)</Label>
          <Input name="scheduled_start" type="datetime-local" required />
        </div>
        <div className="space-y-1.5">
          <Label>Ends</Label>
          <Input name="scheduled_end" type="datetime-local" required />
        </div>
        <div className="space-y-1.5">
          <Label>Platform</Label>
          <Select name="platform" defaultValue="google_meet">
            {SESSION_PLATFORMS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Join link (optional)</Label>
          <Input
            name="join_url"
            type="url"
            inputMode="url"
            placeholder="https://meet.google.com/…"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>What to prepare (optional)</Label>
        <Textarea
          name="description"
          rows={2}
          placeholder="Review the Part 2 strategy lesson and bring one cue card."
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Scheduling…" : "Schedule class"}
      </Button>
    </form>
  );
}

export function RecordingForm({ sessionId }: { sessionId: string }) {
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
          placeholder="https://youtu.be/… recording link"
          required
          className="flex-1"
        />
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Attach"}
        </Button>
      </div>
    </form>
  );
}
