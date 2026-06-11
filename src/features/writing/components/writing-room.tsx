"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CloudUpload, SendHorizonal } from "lucide-react";
import {
  saveWritingDraftAction,
  submitWritingAction,
} from "@/features/writing/actions";
import { countWords } from "@/lib/writing/engine";
import { AlmazzIcon } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/config";
import type { WritingTask } from "@/types/database";

function WordDiamond({ words, target }: { words: number; target: number }) {
  const pct = Math.max(0, Math.min(100, Math.round((words / target) * 100)));
  const reached = words >= target;
  return (
    <span className="relative flex h-12 w-12 shrink-0 rotate-45 items-center justify-center overflow-hidden rounded-[26%] border-2 border-white/25 bg-white/5">
      <span
        className={cn(
          "absolute inset-x-0 bottom-0 transition-[height,background-color] duration-500",
          reached ? "bg-accent-500" : "bg-amber-400/80",
        )}
        style={{ height: `${pct}%` }}
      />
      <span className="relative -rotate-45 text-[11px] font-bold tabular-nums text-white">
        {pct}%
      </span>
    </span>
  );
}

export function WritingRoom({
  task,
  homeworkId,
  homeworkTitle,
  courseId,
  initialText,
  initialWords,
  taskTypeLabel,
}: {
  task: WritingTask;
  homeworkId: string;
  homeworkTitle: string;
  courseId: string;
  initialText: string;
  initialWords: number;
  taskTypeLabel: string;
}) {
  const { locale, t } = useI18n();
  const [text, setText] = useState(initialText);
  const [words, setWords] = useState(initialWords);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(initialText);
  const dirty = useRef(false);

  const persist = useCallback(async () => {
    setSaving(true);
    const fd = new FormData();
    fd.set("homework_id", homeworkId);
    fd.set("text", latest.current);
    const result = await saveWritingDraftAction(fd);
    setSaving(false);
    if (result.error) {
      setSaveError(result.error);
    } else {
      setSaveError(null);
      dirty.current = false;
      if (result.savedAt) setSavedAt(result.savedAt);
      if (typeof result.words === "number") setWords(result.words);
    }
  }, [homeworkId]);

  const onChange = (value: string) => {
    setText(value);
    latest.current = value;
    dirty.current = true;
    setWords(countWords(value));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void persist(), 2000);
  };

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const under = words < task.min_words;
  const savedTime = savedAt
    ? new Date(savedAt).toLocaleTimeString(locale, {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  const confirmSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const message = under
      ? `${fill(t.writing.underTargetWarn, { words, target: task.min_words })}\n\n${t.writing.submitConfirm}`
      : t.writing.submitConfirm;
    if (!window.confirm(message)) {
      e.preventDefault();
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    setSubmitting(true);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-brand-950">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
          <Link
            href={`/courses/${courseId}/homework/${homeworkId}`}
            className="flex items-center gap-2 text-brand-200 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <AlmazzIcon className="h-7 w-7" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-400">
              {taskTypeLabel}
            </p>
            <h1 className="truncate text-sm font-semibold text-white">
              {homeworkTitle}
            </h1>
          </div>
          <span
            className={cn(
              "hidden text-xs tabular-nums sm:block",
              saveError ? "text-red-300" : "text-brand-300",
            )}
          >
            {saveError
              ? saveError
              : saving
                ? t.player.saving
                : savedTime
                  ? fill(t.player.savedAt, { time: savedTime })
                  : t.writing.autoSaveNote}
          </span>
          {task.suggested_time_minutes ? (
            <span className="flex h-9 w-9 rotate-45 items-center justify-center rounded-[26%] border border-white/20 bg-white/5">
              <span className="-rotate-45 text-[10px] font-bold tabular-nums text-white">
                {task.suggested_time_minutes}
                <span className="block text-[7px] font-medium text-brand-300">
                  {t.player.minShort}
                </span>
              </span>
            </span>
          ) : null}
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="overflow-hidden rounded-card border border-line bg-white shadow-card">
            <div className="border-b border-line bg-brand-950 px-5 py-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-300">
                {t.writing.promptKicker}
              </p>
            </div>
            <div className="space-y-4 px-5 py-5">
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink">
                {task.prompt}
              </p>
              {task.prompt_image_url ? (
                <a
                  href={task.prompt_image_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-sm font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:text-brand-800"
                >
                  {t.writing.openFigure}
                </a>
              ) : null}
              {task.instructions ? (
                <p className="whitespace-pre-line rounded-field bg-brand-50/60 px-4 py-3 text-xs leading-relaxed text-ink-soft">
                  {task.instructions}
                </p>
              ) : null}
              <p className="text-xs text-ink-faint">
                {fill(t.writing.targetLine, { n: task.min_words })}
              </p>
            </div>
          </div>
        </aside>

        <form action={submitWritingAction} onSubmit={confirmSubmit}>
          <input type="hidden" name="homework_id" value={homeworkId} />
          <input type="hidden" name="course_id" value={courseId} />
          <div className="overflow-hidden rounded-card border border-line bg-white shadow-card">
            <textarea
              name="text"
              value={text}
              onChange={(e) => onChange(e.target.value)}
              placeholder={t.writing.editorPlaceholder}
              spellCheck={false}
              autoCapitalize="sentences"
              className="block min-h-[62vh] w-full resize-y border-0 bg-transparent px-5 py-5 text-[15px] leading-[1.9] text-ink outline-none placeholder:text-ink-faint"
            />
          </div>

          <div className="sticky bottom-0 z-10 mt-4 rounded-card border border-white/10 bg-brand-950 px-4 py-3 shadow-card-lg">
            <div className="flex flex-wrap items-center gap-4">
              <WordDiamond words={words} target={task.min_words} />
              <div className="min-w-0">
                <p className="text-lg font-bold tabular-nums text-white">
                  {words}
                  <span className="text-brand-300"> / {task.min_words}</span>
                </p>
                <p
                  className={cn(
                    "text-[11px]",
                    under ? "text-amber-300" : "text-emerald-300",
                  )}
                >
                  {under
                    ? fill(t.writing.wordsToGo, { n: task.min_words - words })
                    : t.writing.targetReached}
                </p>
              </div>
              <p className="hidden flex-1 text-xs text-brand-300 md:block">
                {t.writing.footerNote}
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={saving}
                onClick={() => void persist()}
                className="border-white/20 bg-white/10 text-white hover:bg-white/20"
              >
                <CloudUpload className="h-4 w-4" />
                {saving ? t.player.saving : t.writing.saveNow}
              </Button>
              <Button type="submit" variant="accent" disabled={submitting}>
                <SendHorizonal className="h-4 w-4" />
                {submitting ? t.player.submitting : t.writing.submitCta}
              </Button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
