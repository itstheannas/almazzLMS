import Link from "next/link";
import { CheckCircle2, PenLine } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import { formatDayTime } from "@/lib/datetime";
import { Alert } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import type { WritingSubmission, WritingTask } from "@/types/database";

export async function WritingEntryPanel({
  task,
  submission,
  courseId,
  homeworkId,
}: {
  task: WritingTask;
  submission: WritingSubmission | null;
  courseId: string;
  homeworkId: string;
}) {
  const { locale, t } = await getI18n();
  const editable = !submission || ["draft", "returned"].includes(submission.status);

  if (!editable && submission) {
    return (
      <Alert tone="success">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-4 w-4" />
          {fill(t.writing.submittedAlert, {
            words: submission.word_count,
            when: submission.submitted_at
              ? formatDayTime(submission.submitted_at, locale)
              : "",
          })}
        </span>
      </Alert>
    );
  }

  return (
    <div className="overflow-hidden rounded-card border border-line bg-brand-950 shadow-card-lg">
      <div className="flex flex-wrap items-center gap-5 px-6 py-6 sm:px-8">
        <span className="flex h-14 w-14 rotate-45 items-center justify-center rounded-[26%] border-2 border-accent-500/70 bg-white/5">
          <PenLine className="h-6 w-6 -rotate-45 text-accent-400" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-400">
            {t.labels.writingTaskTypes[task.task_type]}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-brand-200">
            {fill(t.writing.entryLine, { n: task.min_words })}
            {task.suggested_time_minutes
              ? ` · ${fill(t.writing.entryTime, { n: task.suggested_time_minutes })}`
              : ""}
          </p>
          {submission?.status === "returned" ? (
            <p className="mt-1 text-xs text-amber-300">{t.writing.returnedNote}</p>
          ) : null}
        </div>
        <Link
          href={`/courses/${courseId}/homework/${homeworkId}/write`}
          className={buttonVariants({ variant: "accent", size: "md" })}
        >
          {submission && submission.text.trim()
            ? t.writing.continueCta
            : t.writing.startCta}
        </Link>
      </div>
      <p className="border-t border-white/10 bg-white/5 px-6 py-3 text-xs text-brand-300 sm:px-8">
        {t.writing.entrySecurityNote}
      </p>
    </div>
  );
}
