"use client";

import { useT } from "@/lib/i18n/client";
import { useActionState } from "react";
import { Check, CircleDashed } from "lucide-react";
import { toggleWatchedAction, type WatchState } from "@/features/lessons/actions";
import { cn } from "@/lib/utils";

export function WatchToggle({
  lessonId,
  courseId,
  watched,
  size = "md",
}: {
  lessonId: string;
  courseId: string;
  watched: boolean;
  size?: "sm" | "md";
}) {
  const t = useT();
  const [state, formAction, pending] = useActionState<WatchState, FormData>(
    toggleWatchedAction,
    null,
  );
  const isWatched = state ? state.watched : watched;

  return (
    <form action={formAction}>
      <input type="hidden" name="lesson_id" value={lessonId} />
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="watched" value={String(!isWatched)} />
      <button
        type="submit"
        disabled={pending}
        aria-pressed={isWatched}
        title={isWatched ? t.lessons.watch.undoTitle : t.lessons.watch.markTitle}
        className={cn(
          "group inline-flex items-center gap-2 rounded-full font-medium transition-all duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2",
          "disabled:opacity-60 active:scale-[0.97]",
          size === "md" ? "px-4 py-2 text-sm" : "px-3 py-1.5 text-xs",
          isWatched
            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            : "border border-line bg-white text-ink-soft hover:border-brand-200 hover:text-brand-700",
        )}
      >
        {isWatched ? (
          <span
            key="done"
            className="flex h-4 w-4 animate-pop items-center justify-center rounded-full bg-emerald-500 text-white"
          >
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
        ) : (
          <CircleDashed
            className={cn("h-4 w-4 text-ink-faint transition-transform", pending && "animate-spin")}
            strokeWidth={2.2}
          />
        )}
        {isWatched ? t.lessons.watch.watched : pending ? t.common.saving : t.lessons.watch.mark}
      </button>
    </form>
  );
}
