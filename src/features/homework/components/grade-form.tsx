"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import {
  gradeSubmissionAction,
  type HomeworkFormState,
} from "@/features/homework/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

export function GradeForm({
  submissionId,
  maxScore,
  initialScore,
  initialFeedback,
}: {
  submissionId: string;
  maxScore: number | null;
  initialScore: number | null;
  initialFeedback: string | null;
}) {
  const [state, formAction, pending] = useActionState<HomeworkFormState, FormData>(
    gradeSubmissionAction,
    null,
  );

  useEffect(() => {
    if (state?.success) toast.success(state.success);
  }, [state]);

  return (
    <form action={formAction} className="space-y-3">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="submission_id" value={submissionId} />
      <div className="flex items-end gap-3">
        <div className="space-y-1.5">
          <Label>Score{maxScore != null ? ` (out of ${maxScore})` : ""}</Label>
          <Input
            name="score"
            type="number"
            min={0}
            max={maxScore ?? 9999}
            step="0.5"
            defaultValue={initialScore ?? ""}
            required
            className="w-28"
          />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save grade"}
        </Button>
      </div>
      <div className="space-y-1.5">
        <Label>Feedback for the student (optional)</Label>
        <Textarea
          name="feedback_summary"
          rows={3}
          defaultValue={initialFeedback ?? ""}
          placeholder="What went well, and the one thing to fix next time."
        />
      </div>
    </form>
  );
}
