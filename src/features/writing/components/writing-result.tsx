import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import { formatDayTime } from "@/lib/datetime";
import type { WritingFeedback, WritingSubmission, WritingTask } from "@/types/database";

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

export async function WritingResult({
  task,
  submission,
  feedback,
}: {
  task: WritingTask;
  submission: WritingSubmission;
  feedback: WritingFeedback;
}) {
  const { locale, t } = await getI18n();
  const isTask1 = task.task_type.endsWith("task1");
  const taLabel = isTask1 ? t.writing.criteria.taskAchievement : t.writing.criteria.taskResponse;

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-card border border-line bg-white shadow-card">
        <div className="flex flex-wrap items-center gap-6 border-b border-line bg-brand-950 px-6 py-6">
          <span className="flex h-20 w-20 rotate-45 items-center justify-center rounded-[26%] bg-accent-500 shadow-card">
            <span className="-rotate-45 text-2xl font-bold tabular-nums text-white">
              {feedback.overall_band != null ? feedback.overall_band.toFixed(1) : "—"}
            </span>
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-300">
              {t.writing.overallBand}
            </p>
            <p className="mt-1 text-sm text-brand-200">
              {fill(t.writing.resultMeta, {
                words: submission.word_count,
                when: submission.submitted_at
                  ? formatDayTime(submission.submitted_at, locale)
                  : "—",
              })}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 px-6 py-6 sm:grid-cols-4">
          <CriterionDiamond value={feedback.ta_tr_score} label={taLabel} />
          <CriterionDiamond value={feedback.cc_score} label={t.writing.criteria.coherence} />
          <CriterionDiamond value={feedback.lr_score} label={t.writing.criteria.lexical} />
          <CriterionDiamond value={feedback.gra_score} label={t.writing.criteria.grammar} />
        </div>
      </div>

      {(feedback.strengths || feedback.weaknesses || feedback.action_plan) ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {feedback.strengths ? (
            <div className="rounded-card border border-line border-l-4 border-l-emerald-500 bg-white p-4 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                {t.writing.strengths}
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                {feedback.strengths}
              </p>
            </div>
          ) : null}
          {feedback.weaknesses ? (
            <div className="rounded-card border border-line border-l-4 border-l-amber-500 bg-white p-4 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                {t.writing.weaknesses}
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                {feedback.weaknesses}
              </p>
            </div>
          ) : null}
          {feedback.action_plan ? (
            <div className="rounded-card border border-line border-l-4 border-l-brand-600 bg-white p-4 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                {t.writing.actionPlan}
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                {feedback.action_plan}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {feedback.teacher_comments ? (
        <div className="rounded-card border border-line bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">
            {t.homework.teacherFeedback}
          </p>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
            {feedback.teacher_comments}
          </p>
        </div>
      ) : null}

      <div className="rounded-card border border-line bg-white p-5 shadow-card">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-faint">
          {t.writing.yourEssay}
        </p>
        <p className="whitespace-pre-line text-sm leading-[1.9] text-ink-soft">
          {submission.text}
        </p>
      </div>
    </div>
  );
}
