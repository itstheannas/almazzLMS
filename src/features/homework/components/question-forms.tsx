"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  createQuestionAction,
  createQuestionSetAction,
  type HomeworkFormState,
} from "@/features/homework/actions";
import { TFNG_VALUES, YNNG_VALUES } from "@/lib/validation/homework";
import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

export function QuestionSetForm({ homeworkId }: { homeworkId: string }) {
  const t = useT();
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
          <Label>{t.homework.sections.sectionTitle}</Label>
          <Input name="title" placeholder={t.homework.sections.sectionTitlePlaceholder} />
        </div>
        <div className="space-y-1.5">
          <Label>{t.homework.sections.audioField}</Label>
          <Input
            name="audio_url"
            type="url"
            inputMode="url"
            placeholder="https://drive.google.com/…"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>{t.homework.sections.passageField}</Label>
        <Textarea
          name="passage_text"
          rows={5}
          placeholder={t.homework.sections.passagePlaceholder}
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? t.common.adding : t.homework.sections.addSectionCta}
      </Button>
    </form>
  );
}

export function QuestionForm({ questionSetId }: { questionSetId: string }) {
  const t = useT();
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
          <Label>{t.homework.sections.questionType}</Label>
          <Select
            name="question_type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {(
              Object.keys(t.labels.questionTypes) as Array<
                keyof typeof t.labels.questionTypes
              >
            ).map((value) => (
              <option key={value} value={value}>
                {t.labels.questionTypes[value]}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>{t.homework.sections.marks}</Label>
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
        <Label>{t.homework.sections.question}</Label>
        <Textarea
          name="prompt"
          rows={2}
          placeholder={
            type === "fill_blank"
              ? t.homework.sections.promptPlaceholderBlank
              : t.homework.sections.promptPlaceholderDefault
          }
          required
        />
      </div>
      {isMcq ? (
        <>
          <div className="space-y-1.5">
            <Label>{t.homework.sections.mcqOptions}</Label>
            <Textarea
              name="options_text"
              rows={3}
              placeholder={"Single room\nShared twin room\nStudio apartment"}
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t.homework.sections.correctLetter}</Label>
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
          <Label>{t.homework.sections.correctAnswer}</Label>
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
          <Label>{t.homework.sections.acceptedAnswers}</Label>
          <Textarea
            name="accepted_text"
            rows={3}
            placeholder={"95\n£95"}
          />
          <p className="text-xs text-ink-faint">
            {t.homework.sections.acceptedHint}
          </p>
        </div>
      )}
      <div className="space-y-1.5">
        <Label>{t.homework.sections.explanation}</Label>
        <Input
          name="explanation"
          placeholder={t.homework.sections.explanationPlaceholder}
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? t.common.adding : t.homework.sections.addQuestionCta}
      </Button>
    </form>
  );
}
