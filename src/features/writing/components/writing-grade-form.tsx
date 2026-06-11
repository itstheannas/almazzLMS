"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  gradeWritingAction,
  type WritingFormState,
} from "@/features/writing/actions";
import { overallBand } from "@/lib/writing/engine";
import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import type { WritingFeedback } from "@/types/database";

const CRITERIA = [
  { name: "ta_tr_score", key: "taShort" },
  { name: "cc_score", key: "ccShort" },
  { name: "lr_score", key: "lrShort" },
  { name: "gra_score", key: "graShort" },
] as const;

export function WritingGradeForm({
  submissionId,
  courseId,
  homeworkId,
  feedback,
}: {
  submissionId: string;
  courseId: string;
  homeworkId: string;
  feedback: WritingFeedback | null;
}) {
  const t = useT();
  const [state, formAction, pending] = useActionState<WritingFormState, FormData>(
    gradeWritingAction,
    null,
  );
  const [scores, setScores] = useState<Record<string, string>>({
    ta_tr_score: feedback?.ta_tr_score != null ? String(feedback.ta_tr_score) : "",
    cc_score: feedback?.cc_score != null ? String(feedback.cc_score) : "",
    lr_score: feedback?.lr_score != null ? String(feedback.lr_score) : "",
    gra_score: feedback?.gra_score != null ? String(feedback.gra_score) : "",
  });

  useEffect(() => {
    if (state?.success) toast.success(state.success);
  }, [state]);

  const parsed = CRITERIA.map(({ name }) =>
    scores[name] === "" ? null : Number(scores[name]),
  );
  const preview = overallBand(parsed[0], parsed[1], parsed[2], parsed[3]);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="submission_id" value={submissionId} />
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="homework_id" value={homeworkId} />

      <div className="flex flex-wrap items-end gap-3">
        {CRITERIA.map(({ name, key }) => (
          <div key={name} className="space-y-1.5">
            <Label className="text-[11px]">{t.writing.criteria[key]}</Label>
            <Input
              name={name}
              type="number"
              min={1}
              max={9}
              step="0.5"
              value={scores[name]}
              onChange={(e) =>
                setScores((prev) => ({ ...prev, [name]: e.target.value }))
              }
              className="w-20 text-center tabular-nums"
            />
          </div>
        ))}
        <div className="flex items-center gap-2.5 pb-0.5 pl-2">
          <span className="flex h-11 w-11 rotate-45 items-center justify-center rounded-[26%] bg-brand-950">
            <span className="-rotate-45 text-sm font-bold tabular-nums text-accent-400">
              {preview != null ? preview.toFixed(1) : "—"}
            </span>
          </span>
          <span className="text-xs leading-tight text-ink-faint">
            {t.writing.overallBand}
            <br />
            {t.writing.computedNote}
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-1.5">
          <Label>{t.writing.strengths}</Label>
          <Textarea
            name="strengths"
            rows={3}
            defaultValue={feedback?.strengths ?? ""}
          />
        </div>
        <div className="space-y-1.5">
          <Label>{t.writing.weaknesses}</Label>
          <Textarea
            name="weaknesses"
            rows={3}
            defaultValue={feedback?.weaknesses ?? ""}
          />
        </div>
        <div className="space-y-1.5">
          <Label>{t.writing.actionPlan}</Label>
          <Textarea
            name="action_plan"
            rows={3}
            defaultValue={feedback?.action_plan ?? ""}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>{t.writing.grade.commentsLabel}</Label>
        <Textarea
          name="teacher_comments"
          rows={3}
          defaultValue={feedback?.teacher_comments ?? ""}
          placeholder={t.writing.grade.commentsPlaceholder}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          name="intent"
          value="save"
          variant="secondary"
          disabled={pending}
        >
          {pending ? t.common.saving : t.writing.grade.saveDraft}
        </Button>
        <ConfirmButton
          type="submit"
          name="intent"
          value="publish"
          variant="accent"
          disabled={pending}
          message={t.writing.grade.publishConfirm}
        >
          {t.writing.grade.publish}
        </ConfirmButton>
        <p className="text-xs text-ink-faint">{t.writing.grade.publishNote}</p>
      </div>
    </form>
  );
}
