"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  upsertWritingTaskAction,
  type WritingFormState,
} from "@/features/writing/actions";
import { DEFAULT_MIN_WORDS, WRITING_TASK_TYPES } from "@/lib/validation/writing";
import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import type { WritingTask } from "@/types/database";

export function WritingTaskForm({
  homeworkId,
  courseId,
  initial,
}: {
  homeworkId: string;
  courseId: string;
  initial: WritingTask | null;
}) {
  const t = useT();
  const [state, formAction, pending] = useActionState<WritingFormState, FormData>(
    upsertWritingTaskAction,
    null,
  );
  const [taskType, setTaskType] = useState<string>(
    initial?.task_type ?? "academic_task2",
  );
  const [minWords, setMinWords] = useState<string>(
    String(initial?.min_words ?? DEFAULT_MIN_WORDS.academic_task2),
  );
  const [minTouched, setMinTouched] = useState(Boolean(initial));

  useEffect(() => {
    if (state?.success) toast.success(state.success);
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="homework_id" value={homeworkId} />
      <input type="hidden" name="course_id" value={courseId} />
      {initial ? <input type="hidden" name="task_id" value={initial.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label>{t.writing.form.taskType}</Label>
          <Select
            name="task_type"
            value={taskType}
            onChange={(e) => {
              setTaskType(e.target.value);
              if (!minTouched) {
                setMinWords(String(DEFAULT_MIN_WORDS[e.target.value] ?? 250));
              }
            }}
          >
            {WRITING_TASK_TYPES.map((value) => (
              <option key={value} value={value}>
                {t.labels.writingTaskTypes[value]}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>{t.writing.form.minWords}</Label>
          <Input
            name="min_words"
            type="number"
            min={50}
            max={1000}
            value={minWords}
            onChange={(e) => {
              setMinTouched(true);
              setMinWords(e.target.value);
            }}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>{t.writing.form.suggestedTime}</Label>
          <Input
            name="suggested_time_minutes"
            type="number"
            min={5}
            max={120}
            defaultValue={initial?.suggested_time_minutes ?? ""}
            placeholder={taskType.endsWith("task1") ? "20" : "40"}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>{t.writing.form.prompt}</Label>
        <Textarea
          name="prompt"
          rows={4}
          defaultValue={initial?.prompt ?? ""}
          placeholder={t.writing.form.promptPlaceholder}
          required
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>{t.writing.form.imageUrl}</Label>
          <Input
            name="prompt_image_url"
            type="url"
            inputMode="url"
            defaultValue={initial?.prompt_image_url ?? ""}
            placeholder="https://…"
          />
          <p className="text-xs text-ink-faint">{t.writing.form.imageHint}</p>
        </div>
        <div className="space-y-1.5">
          <Label>{t.writing.form.instructions}</Label>
          <Textarea
            name="instructions"
            rows={2}
            defaultValue={initial?.instructions ?? ""}
            placeholder={t.writing.form.instructionsPlaceholder}
          />
        </div>
      </div>
      <Button type="submit" disabled={pending}>
        {pending
          ? t.common.saving
          : initial
            ? t.writing.form.saveTask
            : t.writing.form.createTask}
      </Button>
    </form>
  );
}
