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
import { useT } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/config";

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
  const t = useT();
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
          <Label>
            {t.homework.grade.score}
            {maxScore != null ? fill(t.homework.grade.outOf, { max: maxScore }) : ""}
          </Label>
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
          {pending ? t.common.saving : t.homework.grade.saveGrade}
        </Button>
      </div>
      <div className="space-y-1.5">
        <Label>{t.homework.grade.feedbackLabel}</Label>
        <Textarea
          name="feedback_summary"
          rows={3}
          defaultValue={initialFeedback ?? ""}
          placeholder={t.homework.grade.feedbackPlaceholder}
        />
      </div>
    </form>
  );
}
