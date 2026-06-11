import { PlayCircle } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import type { SpeakingFeedback } from "@/types/database";

function CriterionDiamond({ value, label }: { value: number | null; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2.5 text-center">
      <span className="flex h-14 w-14 rotate-45 items-center justify-center rounded-[26%] border-2 border-brand-200 bg-brand-50">
        <span className="-rotate-45 text-base font-bold tabular-nums text-brand-800">
          {value != null ? value.toFixed(1) : "—"}
        </span>
      </span>
      <span className="max-w-[7.5rem] text-[11px] font-medium leading-snug text-ink-soft">
        {label}
      </span>
    </div>
  );
}

export async function SpeakingResult({ feedback }: { feedback: SpeakingFeedback }) {
  const { t } = await getI18n();
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-card border border-line bg-white shadow-card">
        <div className="flex flex-wrap items-center gap-5 border-b border-line bg-brand-950 px-5 py-5">
          <span className="flex h-16 w-16 rotate-45 items-center justify-center rounded-[26%] bg-accent-500 shadow-card">
            <span className="-rotate-45 text-xl font-bold tabular-nums text-white">
              {feedback.overall_band != null ? feedback.overall_band.toFixed(1) : "—"}
            </span>
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-300">
              {t.writing.overallBand}
            </p>
            <p className="mt-1 text-sm text-brand-200">{t.speaking.resultIntro}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 px-5 py-6 sm:grid-cols-4">
          <CriterionDiamond
            value={feedback.fluency_score}
            label={t.speaking.criteria.fluency}
          />
          <CriterionDiamond
            value={feedback.lexical_score}
            label={t.speaking.criteria.lexical}
          />
          <CriterionDiamond
            value={feedback.grammar_score}
            label={t.speaking.criteria.grammar}
          />
          <CriterionDiamond
            value={feedback.pronunciation_score}
            label={t.speaking.criteria.pronunciation}
          />
        </div>
      </div>

      {feedback.comments ? (
        <div className="rounded-card border border-line bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">
            {t.homework.teacherFeedback}
          </p>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
            {feedback.comments}
          </p>
        </div>
      ) : null}

      {feedback.action_plan ? (
        <div className="rounded-card border border-line border-l-4 border-l-brand-600 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
            {t.writing.actionPlan}
          </p>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
            {feedback.action_plan}
          </p>
        </div>
      ) : null}

      {feedback.recording_url ? (
        <a
          href={feedback.recording_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:text-brand-800"
        >
          <PlayCircle className="h-4 w-4" />
          {t.speaking.openRecording}
        </a>
      ) : null}
    </div>
  );
}
