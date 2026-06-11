"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  createQuestionAction,
  createQuestionSetAction,
  type HomeworkFormState,
} from "@/features/homework/actions";
import {
  QUESTION_TYPES,
  TFNG_VALUES,
  YNNG_VALUES,
} from "@/lib/validation/homework";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

export function QuestionSetForm({ homeworkId }: { homeworkId: string }) {
  const [state, formAction, pending] = useActionState<HomeworkFormState, FormData>(
    createQuestionSetAction,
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
      <input type="hidden" name="homework_id" value={homeworkId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Section title (optional)</Label>
          <Input name="title" placeholder="Part 1 · Questions 1–4" />
        </div>
        <div className="space-y-1.5">
          <Label>Audio link (optional, for Listening)</Label>
          <Input
            name="audio_url"
            type="url"
            inputMode="url"
            placeholder="https://drive.google.com/…"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Reading passage (optional)</Label>
        <Textarea
          name="passage_text"
          rows={5}
          placeholder="Paste the passage students will read for this section."
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add section"}
      </Button>
    </form>
  );
}

export function QuestionForm({ questionSetId }: { questionSetId: string }) {
  const [state, formAction, pending] = useActionState<HomeworkFormState, FormData>(
    createQuestionAction,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const [type, setType] = useState<string>("multiple_choice");

  useEffect(() => {
    if (state?.success) {
      toast.success(state.success);
      formRef.current?.reset();
    }
  }, [state]);

  const isMcq = type === "multiple_choice";
  const isTfng = type === "true_false_ng" || type === "yes_no_ng";
  const choiceValues = type === "yes_no_ng" ? YNNG_VALUES : TFNG_VALUES;

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="question_set_id" value={questionSetId} />
      <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
        <div className="space-y-1.5">
          <Label>Question type</Label>
          <Select
            name="question_type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {QUESTION_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Marks</Label>
          <Input
            name="marks"
            type="number"
            min={0.5}
            max={20}
            step="0.5"
            defaultValue={1}
            required
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Question</Label>
        <Textarea
          name="prompt"
          rows={2}
          placeholder={
            type === "fill_blank"
              ? "The weekly rent is £______."
              : "What type of room does the student want?"
          }
          required
        />
      </div>
      {isMcq ? (
        <>
          <div className="space-y-1.5">
            <Label>Options — one per line (letters added automatically)</Label>
            <Textarea
              name="options_text"
              rows={3}
              placeholder={"Single room\nShared twin room\nStudio apartment"}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Correct option letter</Label>
            <Input
              name="correct_value"
              maxLength={1}
              placeholder="A"
              className="w-24 uppercase"
            />
          </div>
        </>
      ) : isTfng ? (
        <div className="space-y-1.5">
          <Label>Correct answer</Label>
          <Select name="correct_value" defaultValue={choiceValues[0]}>
            {choiceValues.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </Select>
        </div>
      ) : (
        <div className="space-y-1.5">
          <Label>Accepted answers — one per line</Label>
          <Textarea
            name="accepted_text"
            rows={3}
            placeholder={"95\n£95"}
          />
          <p className="text-xs text-ink-faint">
            Marking ignores capitalisation; list every spelling you&rsquo;ll accept.
          </p>
        </div>
      )}
      <div className="space-y-1.5">
        <Label>Explanation for students (optional)</Label>
        <Input
          name="explanation"
          placeholder="Shown after marking: why this is the answer."
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add question"}
      </Button>
    </form>
  );
}
