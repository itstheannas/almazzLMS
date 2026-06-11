import { Check, X } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import { keyDisplay, type AnswerKey } from "@/lib/marking/engine";
import { cn } from "@/lib/utils";
import type {
  Question,
  QuestionSet,
  SubmissionBreakdown,
} from "@/types/database";

export async function TestResult({
  sets,
  questionsBySet,
  breakdown,
  keys,
}: {
  sets: QuestionSet[];
  questionsBySet: Record<string, Question[]>;
  breakdown: SubmissionBreakdown;
  keys: Map<string, AnswerKey>;
}) {
  const { t } = await getI18n();
  const counts = sets.map((s) => (questionsBySet[s.id] ?? []).length);
  const offsets = counts.map((_, i) =>
    counts.slice(0, i).reduce((a, b) => a + b, 0),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-white px-5 py-4 shadow-card">
        <span className="flex h-9 w-9 rotate-45 items-center justify-center rounded-[24%] bg-emerald-500 text-white">
          <Check className="h-4 w-4 -rotate-45" strokeWidth={3} />
        </span>
        <p className="text-sm font-medium text-ink">
          {fill(t.player.accuracyLine, {
            correct: breakdown.meta.correct,
            total: breakdown.meta.total,
          })}
        </p>
        {breakdown.meta.late ? (
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
            {t.player.lateNote}
          </span>
        ) : null}
      </div>

      {sets.map((set, setIndex) => {
        const questions = questionsBySet[set.id] ?? [];
        if (questions.length === 0) return null;
        return (
          <div
            key={set.id}
            className="overflow-hidden rounded-card border border-line bg-white shadow-card"
          >
            <header className="border-b border-line bg-surface/60 px-4 py-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-faint">
                {set.title ||
                  fill(t.homework.workspace.sectionN, { n: setIndex + 1 })}
              </h3>
            </header>
            <ul className="divide-y divide-line">
              {questions.map((q, qIndex) => {
                const number = offsets[setIndex] + qIndex + 1;
                const item = breakdown.items[q.id];
                const correct = item?.c === 1;
                const given = item?.g ?? null;
                return (
                  <li key={q.id} className="flex items-start gap-3 px-4 py-4">
                    <span
                      className={cn(
                        "mt-0.5 flex h-7 w-7 shrink-0 rotate-45 items-center justify-center rounded-[24%] text-white",
                        correct ? "bg-emerald-500" : "bg-red-500",
                      )}
                    >
                      <span className="-rotate-45">
                        {correct ? (
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        ) : (
                          <X className="h-3.5 w-3.5" strokeWidth={3} />
                        )}
                      </span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium leading-relaxed text-ink">
                        <span className="mr-1.5 tabular-nums text-ink-faint">
                          {number}.
                        </span>
                        {q.prompt}
                      </p>
                      <p className="mt-1.5 text-sm">
                        <span
                          className={cn(
                            "font-medium",
                            correct ? "text-emerald-700" : "text-red-600",
                            !given && "italic font-normal text-ink-faint",
                          )}
                        >
                          {given ?? t.homework.review.noAnswer}
                        </span>
                        {!correct ? (
                          <span className="ml-2 text-emerald-700">
                            {t.player.correctAnswerLabel}:{" "}
                            <span className="font-medium">
                              {keyDisplay(keys.get(q.id))}
                            </span>
                          </span>
                        ) : null}
                      </p>
                      {keys.get(q.id)?.explanation ? (
                        <p className="mt-1.5 text-xs leading-relaxed text-ink-faint">
                          {keys.get(q.id)?.explanation}
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
