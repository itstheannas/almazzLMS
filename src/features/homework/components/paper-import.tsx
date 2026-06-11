"use client";

import { useActionState, useState } from "react";
import {
  CircleAlert,
  FileUp,
  KeyRound,
  ScanText,
  Sparkles,
} from "lucide-react";
import {
  importPaperAction,
  parsePaperAction,
  type ImportState,
  type ParseState,
} from "@/features/homework/import-actions";
import { useT } from "@/lib/i18n/client";
import { fill, plural } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import type { ImportDraft } from "@/lib/validation/import";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

function ImportPreview({
  courseId,
  defaultDate,
  parse,
}: {
  courseId: string;
  defaultDate: string;
  parse: NonNullable<ParseState>;
}) {
  const { locale, t } = useI18n();
  const [state, formAction, pending] = useActionState<ImportState, FormData>(
    importPaperAction,
    null,
  );
  const [hwType, setHwType] = useState(
    parse.suggestedType === "listening_set" ? "listening_set" : "reading_set",
  );
  const draft = JSON.parse(parse.draft!) as ImportDraft;
  const stats = parse.stats!;

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="draft" value={parse.draft!} />

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="brand" className="gap-1">
          <ScanText className="h-3 w-3" />
          {fill(
            plural(locale, stats.sections, {
              one: t.importer.sectionChipOne,
              other: t.importer.sectionsChip,
            }),
            { n: stats.sections },
          )}
        </Badge>
        <Badge variant="brand">
          {fill(t.importer.questionsChip, { n: stats.questions })}
        </Badge>
        {stats.missingKeys > 0 ? (
          <Badge variant="danger" className="gap-1">
            <KeyRound className="h-3 w-3" />
            {fill(
              plural(locale, stats.missingKeys, {
                one: t.importer.keyMissingOne,
                other: t.importer.keysMissing,
              }),
              { n: stats.missingKeys },
            )}
          </Badge>
        ) : (
          <Badge variant="success" className="gap-1">
            <KeyRound className="h-3 w-3" />
            {t.importer.allKeys}
          </Badge>
        )}
      </div>

      {parse.warnings && parse.warnings.length > 0 ? (
        <Alert tone="info">
          <span className="mb-1 flex items-center gap-1.5 font-semibold">
            <CircleAlert className="h-4 w-4" />
            {t.importer.reviewThese}
          </span>
          <ul className="list-inside list-disc space-y-0.5 text-xs leading-relaxed">
            {parse.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </Alert>
      ) : null}

      <div className="space-y-4">
        {draft.sections.map((section, sIndex) => (
          <section
            key={sIndex}
            className="overflow-hidden rounded-card border border-line bg-white shadow-card"
          >
            <header className="flex flex-wrap items-center gap-3 border-b border-line bg-surface/60 px-4 py-3">
              <h3 className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                {section.title ||
                  fill(t.homework.workspace.sectionN, { n: sIndex + 1 })}
              </h3>
              {section.passage_text ? (
                <Badge variant="outline">
                  {fill(t.importer.passageChars, {
                    n: section.passage_text.length.toLocaleString(),
                  })}
                </Badge>
              ) : null}
              <Badge variant="outline">
                {fill(t.importer.questionsChip, { n: section.questions.length })}
              </Badge>
            </header>
            {section.passage_text ? (
              <details className="border-b border-line">
                <summary className="cursor-pointer select-none px-4 py-2 text-xs font-medium text-ink-faint [&::-webkit-details-marker]:hidden">
                  {t.importer.previewPassage}
                </summary>
                <p className="max-h-64 overflow-y-auto whitespace-pre-line bg-brand-50/30 px-5 py-4 text-sm leading-relaxed text-ink-soft">
                  {section.passage_text}
                </p>
              </details>
            ) : null}
            {hwType === "listening_set" ? (
              <div className="border-b border-line px-4 py-3">
                <Label className="text-xs">
                  {t.importer.audioForSection}
                </Label>
                <Input
                  name={`audio_${sIndex}`}
                  type="url"
                  inputMode="url"
                  defaultValue={section.audio_url ?? ""}
                  placeholder="https://drive.google.com/…"
                  className="mt-1.5 max-w-md"
                />
              </div>
            ) : null}
            <ul className="divide-y divide-line">
              {section.questions.map((q, qIndex) => {
                const hasKey = q.key_value || q.key_accept.length > 0;
                return (
                  <li key={qIndex} className="flex items-start gap-3 px-4 py-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 rotate-45 items-center justify-center rounded-[26%] bg-brand-50">
                      <span className="-rotate-45 text-xs font-semibold tabular-nums text-brand-700">
                        {q.number}
                      </span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-relaxed text-ink">
                        {q.prompt}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-faint">
                        <span>
                          {t.labels.questionTypes[
                            q.question_type as keyof typeof t.labels.questionTypes
                          ] ?? q.question_type}
                        </span>
                        {q.options.length > 0 ? (
                          <span>
                            · {fill(t.importer.optionsCount, { n: q.options.length })}
                          </span>
                        ) : null}
                        {hasKey ? (
                          <span className="text-emerald-700">
                            · {t.importer.key}: {q.key_value || q.key_accept.join(" / ")}
                          </span>
                        ) : null}
                      </p>
                      {!hasKey ? (
                        <div className="mt-2 flex items-center gap-2">
                          <Badge variant="danger">{t.importer.noKey}</Badge>
                          <Input
                            name={`fix_${sIndex}_${qIndex}`}
                            placeholder={
                              q.question_type === "multiple_choice"
                                ? t.importer.fixMcq
                                : q.question_type === "true_false_ng"
                                  ? t.importer.fixTfng
                                  : q.question_type === "yes_no_ng"
                                    ? t.importer.fixYnng
                                    : t.importer.fixText
                            }
                            className="h-8 max-w-xs text-xs"
                          />
                        </div>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <div className="rounded-card border border-line bg-white p-5 shadow-card">
        <h3 className="mb-4 text-sm font-semibold text-ink">
          {t.importer.detailsTitle}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>{t.homework.fieldTitle}</Label>
            <Input name="title" defaultValue={parse.suggestedTitle} required />
          </div>
          <div className="space-y-1.5">
            <Label>{t.homework.fieldType}</Label>
            <Select
              name="homework_type"
              value={hwType}
              onChange={(e) => setHwType(e.target.value)}
            >
              <option value="reading_set">{t.importer.readingSet}</option>
              <option value="listening_set">{t.importer.listeningSet}</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t.homework.fieldSkill}</Label>
            <Select
              name="skill"
              defaultValue={
                parse.suggestedType === "listening_set" ? "listening" : "reading"
              }
            >
              {(
                Object.keys(t.labels.skills) as Array<keyof typeof t.labels.skills>
              ).map((value) => (
                <option key={value} value={value}>
                  {t.labels.skills[value]}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t.homework.assignedDate}</Label>
            <Input
              name="assigned_date"
              type="date"
              defaultValue={defaultDate}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t.homework.dueOptional}</Label>
            <Input name="due_at" type="datetime-local" />
          </div>
          <div className="space-y-1.5">
            <Label>{t.homework.timeLimit}</Label>
            <Input
              name="time_limit_minutes"
              type="number"
              min={1}
              max={240}
              placeholder={
                hwType === "listening_set"
                  ? t.importer.timeLimitPlaceholderListening
                  : t.importer.timeLimitPlaceholderReading
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t.homework.maxScore}</Label>
            <Input
              name="max_score"
              type="number"
              min={0}
              max={9999}
              step="0.5"
              placeholder={String(stats.questions)}
            />
            <p className="text-xs text-ink-faint">
              {t.importer.maxScoreHint}
            </p>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>{t.homework.instructions}</Label>
            <Textarea
              name="instructions"
              rows={2}
              placeholder={t.importer.instructionsPlaceholder}
            />
          </div>
        </div>
      </div>

      {state?.error ? (
        <Alert tone="error">
          <span className="whitespace-pre-line">{state.error}</span>
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="accent" disabled={pending}>
          <Sparkles className="h-4 w-4" />
          {pending ? t.common.importing : t.importer.importCta}
        </Button>
        <p className="text-xs text-ink-faint">
          {t.importer.createdNote}
        </p>
      </div>
    </form>
  );
}

export function PaperImport({
  courseId,
  defaultDate,
}: {
  courseId: string;
  defaultDate: string;
}) {
  const t = useT();
  const [state, formAction, pending] = useActionState<ParseState, FormData>(
    parsePaperAction,
    null,
  );

  return (
    <div className="space-y-6">
      <form
        action={formAction}
        className="rounded-card border border-line bg-white p-5 shadow-card"
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="paper-text">{t.importer.pasteLabel}</Label>
            <Textarea
              id="paper-text"
              name="paper_text"
              rows={10}
              placeholder={
                "The Secret Life of Urban Foxes\n\nREADING PASSAGE 1\n\n…passage text…\n\nQuestions 1–4\nDo the following statements agree with the information…\n1 Urban foxes arrived before…\n\nAnswer key\n1 TRUE\n2 FALSE"
              }
              className="font-mono text-xs leading-relaxed"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-field border border-dashed border-brand-200 bg-brand-50/40 px-4 py-3">
            <FileUp className="h-4 w-4 shrink-0 text-brand-600" />
            <label
              htmlFor="paper-file"
              className="text-sm font-medium text-brand-700"
            >
              {t.importer.uploadLabel}
            </label>
            <input
              id="paper-file"
              name="paper_file"
              type="file"
              accept=".html,.htm,.txt"
              className="text-xs text-ink-soft file:mr-3 file:rounded-full file:border-0 file:bg-brand-600 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-brand-700"
            />
            <span className="text-xs text-ink-faint">{t.importer.fileHint}</span>
          </div>
          {state?.error ? (
            <Alert tone="error">
              <span className="whitespace-pre-line">{state.error}</span>
            </Alert>
          ) : null}
          <Button type="submit" disabled={pending}>
            <ScanText className="h-4 w-4" />
            {pending ? t.common.converting : t.importer.convert}
          </Button>
        </div>
        <details className="mt-4 rounded-field border border-line bg-surface/50">
          <summary className="cursor-pointer select-none px-4 py-2.5 text-xs font-semibold text-brand-700 [&::-webkit-details-marker]:hidden">
            {t.importer.formatGuideTitle} ▾
          </summary>
          <div className="space-y-3 border-t border-line px-4 py-3 text-xs leading-relaxed text-ink-soft">
            <p>{t.importer.formatGuideIntro}</p>
            <pre className="overflow-x-auto rounded-field bg-brand-950 p-3 font-mono text-[11px] leading-relaxed text-brand-100">{`#paper Listening Mock 3
#type listening

#section Part 1 — Accommodation call
#audio https://drive.google.com/...

#group mcq
1) The student wants to move in during
A) September
*B) October
C) November

#group blank
2) Weekly rent: £ ______
= 95
3) Warden's name: Mrs ______
= Carter / Mrs Carter`}</pre>
            <p>{t.importer.formatGuideKeyRule}</p>
            <p>{t.importer.formatGuideErrors}</p>
          </div>
        </details>
      </form>

      {state?.draft ? (
        <ImportPreview
          key={state.draft.length + (state.suggestedTitle ?? "")}
          courseId={courseId}
          defaultDate={defaultDate}
          parse={state}
        />
      ) : null}
    </div>
  );
}
