"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { CloudUpload, SendHorizonal } from "lucide-react";
import {
  submitHomeworkAction,
  type HomeworkFormState,
} from "@/features/homework/actions";
import { TFNG_VALUES, YNNG_VALUES } from "@/lib/validation/homework";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/config";
import type { Question, QuestionSet } from "@/types/database";

function optionLetter(option: string, index: number): string {
  const match = option.trim().match(/^([A-H])\b/);
  return match ? match[1] : String.fromCharCode(65 + index);
}

function QuestionInput({
  question,
  number,
  saved,
}: {
  question: Question;
  number: number;
  saved: string | undefined;
}) {
  const t = useT();
  const name = `q_${question.id}`;

  return (
    <li className="space-y-2.5 px-4 py-4">
      <p className="flex items-start gap-2.5 text-sm font-medium text-ink">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold tabular-nums text-brand-700">
          {number}
        </span>
        <span className="leading-relaxed">{question.prompt}</span>
      </p>
      <div className="pl-8">
        {question.question_type === "multiple_choice" && question.options ? (
          <div className="space-y-1.5">
            {question.options.map((option, i) => {
              const letter = optionLetter(option, i);
              return (
                <label
                  key={letter}
                  className="flex cursor-pointer items-center gap-2.5 rounded-field border border-line px-3 py-2 text-sm text-ink-soft transition-colors hover:border-brand-200 has-checked:border-brand-400 has-checked:bg-brand-50 has-checked:text-brand-800"
                >
                  <input
                    type="radio"
                    name={name}
                    value={letter}
                    defaultChecked={saved === letter}
                    className="accent-brand-600"
                  />
                  {option}
                </label>
              );
            })}
          </div>
        ) : question.question_type === "true_false_ng" ||
          question.question_type === "yes_no_ng" ? (
          <div className="flex flex-wrap gap-2">
            {(question.question_type === "yes_no_ng"
              ? YNNG_VALUES
              : TFNG_VALUES
            ).map((value) => (
              <label
                key={value}
                className={cn(
                  "cursor-pointer rounded-full border border-line px-4 py-1.5 text-xs font-semibold tracking-wide text-ink-soft transition-colors",
                  "hover:border-brand-200 has-checked:border-brand-500 has-checked:bg-brand-600 has-checked:text-white",
                )}
              >
                <input
                  type="radio"
                  name={name}
                  value={value}
                  defaultChecked={saved === value}
                  className="sr-only"
                />
                {value}
              </label>
            ))}
          </div>
        ) : (
          <Input
            name={name}
            defaultValue={saved ?? ""}
            placeholder={t.homework.workspace.yourAnswerPlaceholder}
            className="max-w-sm"
          />
        )}
      </div>
    </li>
  );
}

export function SubmissionWorkspace({
  homeworkId,
  courseId,
  mode,
  sets,
  questionsBySet,
  savedAnswers,
}: {
  homeworkId: string;
  courseId: string;
  mode: "general" | "sets";
  sets: QuestionSet[];
  questionsBySet: Record<string, Question[]>;
  savedAnswers: Record<string, string>;
}) {
  const t = useT();
  const [state, formAction, pending] = useActionState<HomeworkFormState, FormData>(
    submitHomeworkAction,
    null,
  );

  useEffect(() => {
    if (state?.success) toast.success(state.success);
  }, [state]);

  const counts = sets.map((s) => (questionsBySet[s.id] ?? []).length);
  const offsets = counts.map((_, i) =>
    counts.slice(0, i).reduce((a, b) => a + b, 0),
  );

  return (
    <form action={formAction} className="space-y-5">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="homework_id" value={homeworkId} />
      <input type="hidden" name="course_id" value={courseId} />

      {mode === "general" ? (
        <div className="rounded-card border border-line bg-white p-5 shadow-card">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="answer-text">{t.homework.workspace.yourWork}</Label>
              <Textarea
                id="answer-text"
                name="answer_text"
                rows={8}
                defaultValue={savedAnswers.text ?? ""}
                placeholder={t.homework.workspace.yourWorkPlaceholder}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="answer-link">{t.homework.workspace.linkLabel}</Label>
              <Input
                id="answer-link"
                name="answer_link"
                type="url"
                inputMode="url"
                defaultValue={savedAnswers.link ?? ""}
                placeholder="https://…"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {sets.map((set, setIndex) => {
            const questions = questionsBySet[set.id] ?? [];
            return (
              <section
                key={set.id}
                className="overflow-hidden rounded-card border border-line bg-white shadow-card"
              >
                <header className="border-b border-line bg-surface/60 px-4 py-3">
                  <h3 className="text-sm font-semibold text-ink">
                    {set.title ||
                      fill(t.homework.workspace.sectionN, { n: setIndex + 1 })}
                  </h3>
                </header>
                {set.passage_text ? (
                  <div className="border-b border-line bg-brand-50/30 px-5 py-4">
                    <p className="whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                      {set.passage_text}
                    </p>
                  </div>
                ) : null}
                {set.audio_url ? (
                  <div className="border-b border-line px-4 py-3">
                    <a
                      href={set.audio_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 transition-colors hover:text-brand-800"
                    >
                      {t.homework.workspace.openAudio}
                    </a>
                  </div>
                ) : null}
                <ul className="divide-y divide-line">
                  {questions.map((q, qIndex) => (
                    <QuestionInput
                      key={q.id}
                      question={q}
                      number={offsets[setIndex] + qIndex + 1}
                      saved={savedAnswers[q.id]}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          name="intent"
          value="save"
          variant="secondary"
          disabled={pending}
        >
          <CloudUpload className="h-4 w-4" />
          {pending ? t.common.saving : t.homework.workspace.saveDraft}
        </Button>
        <ConfirmButton
          type="submit"
          name="intent"
          value="submit"
          variant="accent"
          disabled={pending}
          message={t.homework.workspace.submitConfirm}
        >
          <SendHorizonal className="h-4 w-4" />
          {t.homework.workspace.submit}
        </ConfirmButton>
        <p className="text-xs text-ink-faint">
          {t.homework.workspace.draftsPrivate}
        </p>
      </div>
    </form>
  );
}
