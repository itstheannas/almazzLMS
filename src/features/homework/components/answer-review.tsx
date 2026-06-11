import { ExternalLink } from "lucide-react";
import { isHttpUrl } from "@/lib/embeds";
import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import type { Question, QuestionAnswer, QuestionSet } from "@/types/database";

function keyLabel(key: QuestionAnswer["correct_answer"]): string {
  if (key.value) return key.value;
  if (key.accept?.length) return key.accept.join(" / ");
  return "—";
}

export async function AnswerReview({
  mode,
  sets,
  questionsBySet,
  answers,
  keys,
}: {
  mode: "general" | "sets";
  sets: QuestionSet[];
  questionsBySet: Record<string, Question[]>;
  answers: Record<string, string>;
  keys?: Map<string, QuestionAnswer["correct_answer"]>;
}) {
  const { t } = await getI18n();
  if (mode === "general") {
    return (
      <div className="space-y-3">
        {answers.text ? (
          <p className="whitespace-pre-line rounded-field bg-surface px-4 py-3 text-sm leading-relaxed text-ink-soft">
            {answers.text}
          </p>
        ) : (
          <p className="text-sm text-ink-faint">{t.homework.review.noWritten}</p>
        )}
        {isHttpUrl(answers.link) ? (
          <a
            href={answers.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:text-brand-800"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t.homework.review.attachedLink}
          </a>
        ) : null}
      </div>
    );
  }

  const counts = sets.map((s) => (questionsBySet[s.id] ?? []).length);
  const offsets = counts.map((_, i) =>
    counts.slice(0, i).reduce((a, b) => a + b, 0),
  );

  return (
    <div className="space-y-4">
      {sets.map((set, setIndex) => {
        const questions = questionsBySet[set.id] ?? [];
        if (questions.length === 0) return null;
        return (
          <div key={set.id}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-faint">
              {set.title || fill(t.homework.workspace.sectionN, { n: setIndex + 1 })}
            </p>
            <ul className="divide-y divide-line rounded-field border border-line">
              {questions.map((q, qIndex) => {
                const number = offsets[setIndex] + qIndex + 1;
                const given = answers[q.id];
                const key = keys?.get(q.id);
                return (
                  <li key={q.id} className="px-3 py-2.5 text-sm">
                    <p className="text-ink">
                      <span className="mr-1.5 font-semibold tabular-nums text-ink-faint">
                        {number}.
                      </span>
                      {q.prompt}
                    </p>
                    <p className="mt-1 pl-6">
                      <span
                        className={
                          given
                            ? "font-medium text-brand-800"
                            : "italic text-ink-faint"
                        }
                      >
                        {given ?? t.homework.review.noAnswer}
                      </span>
                      {key ? (
                        <span className="ml-2 text-xs text-emerald-700">
                          {t.homework.review.key}: {keyLabel(key)}
                        </span>
                      ) : null}
                    </p>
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
