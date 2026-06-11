"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  gradeSpeakingAction,
  type SpeakingFormState,
} from "@/features/speaking/actions";
import { overallBand } from "@/lib/writing/engine";
import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import type { SpeakingFeedback } from "@/types/database";

const CRITERIA = [
  { name: "fluency_score", key: "fcShort" },
  { name: "lexical_score", key: "lrShort" },
  { name: "grammar_score", key: "graShort" },
  { name: "pronunciation_score", key: "prShort" },
] as const;

export function SpeakingGradeForm({
  bookingId,
  courseId,
  feedback,
}: {
  bookingId: string;
  courseId: string;
  feedback: SpeakingFeedback | null;
}) {
  const t = useT();
  const [state, formAction, pending] = useActionState<SpeakingFormState, FormData>(
    gradeSpeakingAction,
    null,
  );
  const [scores, setScores] = useState<Record<string, string>>({
    fluency_score:
      feedback?.fluency_score != null ? String(feedback.fluency_score) : "",
    lexical_score:
      feedback?.lexical_score != null ? String(feedback.lexical_score) : "",
    grammar_score:
      feedback?.grammar_score != null ? String(feedback.grammar_score) : "",
    pronunciation_score:
      feedback?.pronunciation_score != null
        ? String(feedback.pronunciation_score)
        : "",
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
      <input type="hidden" name="booking_id" value={bookingId} />
      <input type="hidden" name="course_id" value={courseId} />

      <div className="flex flex-wrap items-end gap-3">
        {CRITERIA.map(({ name, key }) => (
          <div key={name} className="space-y-1.5">
            <Label className="text-[11px]">{t.speaking.criteria[key]}</Label>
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>{t.speaking.grade.commentsLabel}</Label>
          <Textarea
            name="comments"
            rows={3}
            defaultValue={feedback?.comments ?? ""}
            placeholder={t.speaking.grade.commentsPlaceholder}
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
        <Label>{t.speaking.grade.recordingUrl}</Label>
        <Input
          name="recording_url"
          type="url"
          inputMode="url"
          defaultValue={feedback?.recording_url ?? ""}
          placeholder="https://…"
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
          message={t.speaking.grade.publishConfirm}
        >
          {t.writing.grade.publish}
        </ConfirmButton>
        <p className="text-xs text-ink-faint">{t.writing.grade.publishNote}</p>
      </div>
    </form>
  );
}
