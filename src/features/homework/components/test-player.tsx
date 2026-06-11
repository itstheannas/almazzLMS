"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CloudUpload, Headphones, SendHorizonal } from "lucide-react";
import {
  saveTestProgressAction,
  submitTestAction,
  type TestActionState,
} from "@/features/homework/test-actions";
import { AlmazzIcon } from "@/components/brand/logo";
import { ZigzagStrip } from "@/components/brand/triangles";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/config";
import { formatTime } from "@/lib/datetime";
import { TFNG_VALUES, YNNG_VALUES } from "@/lib/validation/homework";
import { cn } from "@/lib/utils";
import type { Question, QuestionSet } from "@/types/database";

interface PlayerSection extends QuestionSet {
  questions: Question[];
}

function clock(totalSec: number): string {
  const sec = Math.max(0, totalSec);
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function optionLetter(option: string, index: number): string {
  const match = option.trim().match(/^([A-H])\b/);
  return match ? match[1] : String.fromCharCode(65 + index);
}

function TimerDiamond({
  secondsLeft,
  limited,
}: {
  secondsLeft: number | null;
  limited: boolean;
}) {
  const danger = limited && secondsLeft !== null && secondsLeft <= 60;
  const warm = limited && secondsLeft !== null && secondsLeft <= 300 && !danger;
  return (
    <span
      className={cn(
        "flex h-14 w-14 rotate-45 items-center justify-center rounded-[24%] border-2 transition-colors",
        danger
          ? "animate-pulse-soft border-red-400 bg-red-500/15"
          : warm
            ? "border-accent-400 bg-accent-500/15"
            : "border-brand-400 bg-white/5",
      )}
    >
      <span
        className={cn(
          "-rotate-45 text-sm font-bold tabular-nums",
          danger ? "text-red-300" : warm ? "text-accent-300" : "text-white",
        )}
      >
        {secondsLeft === null ? "∞" : clock(secondsLeft)}
      </span>
    </span>
  );
}

function PaletteDiamond({
  number,
  answered,
  onJump,
}: {
  number: number;
  answered: boolean;
  onJump: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onJump}
      className={cn(
        "flex h-8 w-8 rotate-45 items-center justify-center rounded-[24%] border text-[11px] font-semibold tabular-nums transition-all",
        answered
          ? "border-brand-600 bg-brand-600 text-white"
          : "border-line bg-white text-ink-faint hover:border-brand-300 hover:text-brand-700",
      )}
    >
      <span className="-rotate-45">{number}</span>
    </button>
  );
}

export function TestPlayer({
  courseId,
  homeworkId,
  title,
  sections,
  savedAnswers,
  startedAtIso,
  limitMinutes,
}: {
  courseId: string;
  homeworkId: string;
  title: string;
  sections: PlayerSection[];
  savedAnswers: Record<string, string>;
  startedAtIso: string;
  limitMinutes: number | null;
}) {
  const { locale, t } = useI18n();
  const [answers, setAnswers] = useState<Record<string, string>>(savedAnswers);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [submitState, submitAction, submitPending] = useActionState<
    TestActionState,
    FormData
  >(submitTestAction, null);

  const formRef = useRef<HTMLFormElement>(null);
  const deadlineRef = useRef<number | null>(null);
  const dirtyRef = useRef(false);
  const autoFiredRef = useRef(false);

  const limited = limitMinutes !== null;

  const flat = useMemo(() => {
    const list: { question: Question; number: number; sectionIndex: number }[] =
      [];
    let n = 0;
    sections.forEach((section, sectionIndex) => {
      section.questions.forEach((question) => {
        n += 1;
        list.push({ question, number: n, sectionIndex });
      });
    });
    return list;
  }, [sections]);

  const answeredCount = flat.filter(
    (entry) => (answers[entry.question.id] ?? "").trim() !== "",
  ).length;

  const setAnswer = useCallback((id: string, value: string) => {
    dirtyRef.current = true;
    setAnswers((prev) => ({ ...prev, [id]: value }));
  }, []);

  useEffect(() => {
    if (!limited) return;
    deadlineRef.current =
      new Date(startedAtIso).getTime() + (limitMinutes ?? 0) * 60_000;
    const tick = () => {
      const left = Math.round(((deadlineRef.current ?? 0) - Date.now()) / 1000);
      setSecondsLeft(left);
      if (left <= 0 && !autoFiredRef.current) {
        autoFiredRef.current = true;
        setTimeUp(true);
        setTimeout(() => formRef.current?.requestSubmit(), 1800);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [limited, startedAtIso, limitMinutes]);

  useEffect(() => {
    if (!dirtyRef.current) return;
    const id = setTimeout(async () => {
      dirtyRef.current = false;
      setSaving(true);
      const data = new FormData();
      data.set("homework_id", homeworkId);
      data.set("course_id", courseId);
      for (const [qid, value] of Object.entries(answers)) {
        if (value.trim()) data.set(`q_${qid}`, value);
      }
      const result = await saveTestProgressAction(null, data);
      setSaving(false);
      if (result?.savedAt) setSavedAt(result.savedAt);
    }, 1500);
    return () => clearTimeout(id);
  }, [answers, homeworkId, courseId]);

  const jumpTo = (qid: string) => {
    document
      .getElementById(`tq-${qid}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const locked = timeUp || submitPending;

  return (
    <form ref={formRef} action={submitAction} className="min-h-dvh bg-surface">
      <input type="hidden" name="homework_id" value={homeworkId} />
      <input type="hidden" name="course_id" value={courseId} />

      <header className="sticky top-0 z-30 bg-brand-950 text-white shadow-card-lg">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
          <AlmazzIcon className="h-7 w-7 shrink-0" color="#f49505" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{title}</p>
            <p className="text-[11px] text-brand-300">
              {fill(t.player.progressLine, {
                answered: answeredCount,
                total: flat.length,
              })}
              {saving ? (
                <span className="ml-2 text-accent-300">{t.player.saving}</span>
              ) : savedAt ? (
                <span className="ml-2 text-brand-200">
                  {fill(t.player.savedAt, {
                    time: formatTime(savedAt, locale),
                  })}
                </span>
              ) : null}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-300">
                {limited ? t.player.timeLeft : t.player.noLimit}
              </p>
              {limited ? (
                <p className="text-[10px] text-brand-400">
                  {t.player.autoSubmitNote}
                </p>
              ) : null}
            </div>
            <TimerDiamond secondsLeft={secondsLeft} limited={limited} />
          </div>
        </div>
        <ZigzagStrip className="opacity-40" height={6} />
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6">
        {submitState?.error ? (
          <Alert tone="error">{submitState.error}</Alert>
        ) : null}

        {sections.map((section, sectionIndex) => {
          const hasPassage = Boolean(section.passage_text);
          const startNumber =
            flat.find((entry) => entry.sectionIndex === sectionIndex)?.number ??
            1;
          return (
            <section
              key={section.id}
              className="overflow-hidden rounded-card border border-line bg-white shadow-card"
            >
              <header className="flex flex-wrap items-center gap-3 border-b border-line bg-brand-950 px-5 py-3 text-white">
                <span className="flex h-7 w-7 rotate-45 items-center justify-center rounded-[24%] bg-accent-500 text-[11px] font-bold">
                  <span className="-rotate-45">{sectionIndex + 1}</span>
                </span>
                <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">
                  {section.title ||
                    fill(t.homework.workspace.sectionN, {
                      n: sectionIndex + 1,
                    })}
                </h2>
                {section.audio_url ? (
                  <a
                    href={section.audio_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-field bg-white/10 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-white/20"
                  >
                    <Headphones className="h-3.5 w-3.5" />
                    {t.player.openAudio}
                  </a>
                ) : null}
              </header>

              <div
                className={cn(
                  hasPassage &&
                    "lg:grid lg:grid-cols-[1fr_1.05fr] lg:divide-x lg:divide-line",
                )}
              >
                {hasPassage ? (
                  <div className="border-b border-line bg-brand-50/40 lg:border-b-0">
                    <details className="lg:hidden" open={false}>
                      <summary className="cursor-pointer select-none px-5 py-3 text-xs font-semibold text-brand-700 [&::-webkit-details-marker]:hidden">
                        {t.player.showPassage} ▾
                      </summary>
                      <p className="whitespace-pre-line px-5 pb-5 text-sm leading-relaxed text-ink-soft">
                        {section.passage_text}
                      </p>
                    </details>
                    <div className="hidden max-h-[70vh] overflow-y-auto p-6 lg:sticky lg:top-24 lg:block">
                      <p className="whitespace-pre-line text-sm leading-[1.8] text-ink-soft">
                        {section.passage_text}
                      </p>
                    </div>
                  </div>
                ) : null}

                <ul className="divide-y divide-line">
                  {section.questions.map((question, qIndex) => {
                    const number = startNumber + qIndex;
                    const value = answers[question.id] ?? "";
                    const isMcq =
                      question.question_type === "multiple_choice" &&
                      question.options;
                    const isChoice =
                      question.question_type === "true_false_ng" ||
                      question.question_type === "yes_no_ng";
                    return (
                      <li
                        key={question.id}
                        id={`tq-${question.id}`}
                        className="scroll-mt-28 space-y-3 px-5 py-5"
                      >
                        <p className="flex items-start gap-3 text-sm font-medium text-ink">
                          <span
                            className={cn(
                              "mt-0.5 flex h-7 w-7 shrink-0 rotate-45 items-center justify-center rounded-[24%] border text-[11px] font-semibold tabular-nums",
                              value.trim()
                                ? "border-brand-600 bg-brand-600 text-white"
                                : "border-line text-ink-faint",
                            )}
                          >
                            <span className="-rotate-45">{number}</span>
                          </span>
                          <span className="leading-relaxed">
                            {question.prompt}
                          </span>
                        </p>
                        <div className="pl-10">
                          {isMcq ? (
                            <div className="space-y-1.5">
                              {question.options!.map((option, i) => {
                                const letter = optionLetter(option, i);
                                return (
                                  <label
                                    key={letter}
                                    className="flex cursor-pointer items-center gap-2.5 rounded-field border border-line px-3 py-2.5 text-sm text-ink-soft transition-colors hover:border-brand-200 has-checked:border-brand-400 has-checked:bg-brand-50 has-checked:text-brand-800"
                                  >
                                    <input
                                      type="radio"
                                      name={`q_${question.id}`}
                                      value={letter}
                                      checked={value === letter}
                                      onChange={() =>
                                        setAnswer(question.id, letter)
                                      }
                                      disabled={locked}
                                      className="accent-brand-600"
                                    />
                                    {option}
                                  </label>
                                );
                              })}
                            </div>
                          ) : isChoice ? (
                            <div className="flex flex-wrap gap-2">
                              {(question.question_type === "yes_no_ng"
                                ? YNNG_VALUES
                                : TFNG_VALUES
                              ).map((choice) => (
                                <label
                                  key={choice}
                                  className={cn(
                                    "cursor-pointer rounded-full border border-line px-4 py-2 text-xs font-semibold tracking-wide text-ink-soft transition-colors",
                                    "hover:border-brand-200 has-checked:border-brand-500 has-checked:bg-brand-600 has-checked:text-white",
                                  )}
                                >
                                  <input
                                    type="radio"
                                    name={`q_${question.id}`}
                                    value={choice}
                                    checked={value === choice}
                                    onChange={() =>
                                      setAnswer(question.id, choice)
                                    }
                                    disabled={locked}
                                    className="sr-only"
                                  />
                                  {choice}
                                </label>
                              ))}
                            </div>
                          ) : (
                            <Input
                              name={`q_${question.id}`}
                              value={value}
                              onChange={(e) =>
                                setAnswer(question.id, e.target.value)
                              }
                              disabled={locked}
                              placeholder={
                                t.homework.workspace.yourAnswerPlaceholder
                              }
                              className="max-w-sm"
                              autoComplete="off"
                            />
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>
          );
        })}
      </main>

      <footer className="sticky bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <div className="flex max-w-full flex-1 flex-wrap items-center gap-1.5 overflow-x-auto py-1">
            {flat.map((entry) => (
              <PaletteDiamond
                key={entry.question.id}
                number={entry.number}
                answered={(answers[entry.question.id] ?? "").trim() !== ""}
                onJump={() => jumpTo(entry.question.id)}
              />
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <p className="hidden text-xs text-ink-faint sm:block">
              {saving ? (
                <span className="inline-flex items-center gap-1">
                  <CloudUpload className="h-3.5 w-3.5" /> {t.player.saving}
                </span>
              ) : (
                t.player.autoSaveNote
              )}
            </p>
            <Button
              type="submit"
              variant="accent"
              disabled={locked}
              onClick={(e) => {
                if (!window.confirm(t.player.submitConfirm)) e.preventDefault();
              }}
            >
              <SendHorizonal className="h-4 w-4" />
              {submitPending ? t.player.submitting : t.player.submitCta}
            </Button>
          </div>
        </div>
      </footer>

      {timeUp ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/95 px-6 text-center text-white">
          <div className="animate-fade-up">
            <span className="mx-auto flex h-20 w-20 rotate-45 items-center justify-center rounded-[24%] border-2 border-accent-500 bg-accent-500/15">
              <span className="-rotate-45 text-xl font-bold tabular-nums text-accent-300">
                00:00
              </span>
            </span>
            <h2 className="mt-6 text-xl font-bold">{t.player.timeUpTitle}</h2>
            <p className="mt-2 text-sm text-brand-200">
              {t.player.timeUpBody}
            </p>
          </div>
        </div>
      ) : null}
    </form>
  );
}
