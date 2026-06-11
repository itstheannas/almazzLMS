"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft, Timer } from "lucide-react";
import {
  startTestAction,
  type TestActionState,
} from "@/features/homework/test-actions";
import { AlmazzIcon, AlmazzLogo } from "@/components/brand/logo";
import { TriangleField, ZigzagStrip } from "@/components/brand/triangles";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export function StartTestPanel({
  courseId,
  homeworkId,
  title,
  limitMinutes,
  totalQuestions,
  sectionsCount,
  hwType,
  instructions,
  hasDraft,
  standalone = false,
}: {
  courseId: string;
  homeworkId: string;
  title: string;
  limitMinutes: number | null;
  totalQuestions: number;
  sectionsCount: number;
  hwType: string;
  instructions: string | null;
  hasDraft: boolean;
  standalone?: boolean;
}) {
  const t = useT();
  const [state, formAction, pending] = useActionState<TestActionState, FormData>(
    startTestAction,
    null,
  );

  const card = (
    <div className="relative overflow-hidden rounded-card bg-brand-950 text-white shadow-card-lg">
      <TriangleField className="opacity-60" />
      <div className="relative px-6 py-8 sm:px-10 sm:py-10">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent-400">
              {hwType === "listening_set"
                ? t.importer.listeningSet
                : t.importer.readingSet}
            </p>
            <h2 className="mt-2 text-xl font-bold leading-snug sm:text-2xl">
              {title}
            </h2>
            <p className="mt-2 text-sm text-brand-200">
              {fill(t.player.paperStats, {
                sections: sectionsCount,
                questions: totalQuestions,
              })}
            </p>
          </div>
          <span className="flex h-20 w-20 shrink-0 rotate-45 items-center justify-center rounded-[24%] border-2 border-accent-500/80 bg-white/5">
            <span className="-rotate-45 text-center">
              {limitMinutes ? (
                <>
                  <span className="block text-lg font-bold tabular-nums text-accent-300">
                    {limitMinutes}
                  </span>
                  <span className="block text-[9px] font-semibold uppercase tracking-wide text-brand-300">
                    {t.player.minShort}
                  </span>
                </>
              ) : (
                <Timer className="h-7 w-7 text-accent-300" />
              )}
            </span>
          </span>
        </div>

        <div className="mt-6 space-y-2 text-sm leading-relaxed text-brand-100">
          <p>{limitMinutes ? t.player.ruleTimer : t.player.ruleNoTimer}</p>
          <p>{t.player.ruleAutosave}</p>
          <p>{t.player.ruleOneGo}</p>
        </div>

        {instructions ? (
          <p className="mt-5 whitespace-pre-line rounded-field bg-white/5 px-4 py-3 text-sm leading-relaxed text-brand-100">
            {instructions}
          </p>
        ) : null}

        {state?.error ? (
          <div className="mt-5">
            <Alert tone="error">{state.error}</Alert>
          </div>
        ) : null}

        <form action={formAction} className="mt-7">
          <input type="hidden" name="homework_id" value={homeworkId} />
          <input type="hidden" name="course_id" value={courseId} />
          <Button type="submit" variant="accent" size="lg" disabled={pending}>
            {pending
              ? t.player.starting
              : hasDraft
                ? t.player.continueCta
                : t.player.startCta}
          </Button>
        </form>
      </div>
      <ZigzagStrip className="relative opacity-80" height={8} />
    </div>
  );

  if (!standalone) return card;

  return (
    <div className="min-h-dvh bg-surface">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-4 py-5 sm:px-6">
        <AlmazzLogo className="h-8 w-auto" />
        <Link
          href={`/courses/${courseId}/homework/${homeworkId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft transition-colors hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.common.back}
        </Link>
      </header>
      <main
        className={cn(
          "mx-auto max-w-3xl px-4 pb-16 sm:px-6",
          "animate-fade-up",
        )}
      >
        {card}
        <p className="mt-6 flex items-center justify-center gap-2 text-xs text-ink-faint">
          <AlmazzIcon className="h-3.5 w-3.5" color="#1860c6" />
          {t.player.serverMarkedNote}
        </p>
      </main>
    </div>
  );
}
