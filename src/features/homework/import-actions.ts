"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/permissions";
import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import { parsePaper } from "@/lib/import/paper-parser";
import { isAlmazzFormat, parseAlmazzFormat } from "@/lib/import/format-parser";
import {
  extractPaperText,
  HTML_INPUT_LIMIT,
} from "@/lib/import/html-extract";
import {
  DRAFT_LIMIT,
  importDraftSchema,
  type ImportDraft,
} from "@/lib/validation/import";
import {
  homeworkSchema,
  TEXT_QUESTION_TYPES,
  TFNG_VALUES,
  YNNG_VALUES,
} from "@/lib/validation/homework";
import { tashkentInputToIso } from "@/lib/datetime";
import { isHttpUrl } from "@/lib/embeds";

export type ParseState = {
  error?: string;
  draft?: string;
  warnings?: string[];
  stats?: { sections: number; questions: number; missingKeys: number };
  suggestedTitle?: string;
  suggestedType?: string;
} | null;

export async function parsePaperAction(
  _prev: ParseState,
  formData: FormData,
): Promise<ParseState> {
  const { t } = await getI18n();
  await requireRole("admin", "teacher");

  let source = String(formData.get("paper_text") ?? "").trim();
  let htmlTitle = "";

  const file = formData.get("paper_file");
  if (file instanceof File && file.size > 0) {
    if (file.size > HTML_INPUT_LIMIT) {
      return { error: t.importer.tooLargeFile };
    }
    const content = await file.text();
    if (/\.html?$/i.test(file.name) || content.trimStart().startsWith("<")) {
      const extracted = extractPaperText(content);
      source = extracted.text;
      htmlTitle = extracted.title;
    } else {
      source = content;
    }
  }

  if (source.length < 60) {
    return { error: t.importer.tooShort };
  }

  let parsed;
  if (isAlmazzFormat(source)) {
    const strict = parseAlmazzFormat(source);
    if ("errors" in strict) {
      return { error: strict.errors.slice(0, 8).join("\n") };
    }
    parsed = strict.paper;
  } else {
    parsed = parsePaper(source);
  }
  const sections = parsed.sections.filter(
    (s) => s.questions.length > 0 || s.passage_text,
  );
  const questionCount = sections.reduce((n, s) => n + s.questions.length, 0);
  if (questionCount === 0) {
    return { error: t.importer.noQuestions };
  }

  const draft: ImportDraft = {
    sections: sections.map((s) => ({
      title: s.title.slice(0, 160),
      passage_text: s.passage_text.slice(0, 20000),
      audio_url: (s.audio_url ?? "").slice(0, 500),
      questions: s.questions.map((q) => ({
        number: q.number,
        question_type: q.question_type,
        prompt: q.prompt.slice(0, 2000),
        options: q.options.slice(0, 8).map((o) => o.slice(0, 300)),
        key_value: q.key_value.slice(0, 40),
        key_accept: q.key_accept.slice(0, 12).map((a) => a.slice(0, 120)),
      })),
    })),
  };

  const serialized = JSON.stringify(draft);
  if (serialized.length > DRAFT_LIMIT) {
    return { error: t.importer.tooLarge };
  }

  const missingKeys = draft.sections.reduce(
    (n, s) =>
      n +
      s.questions.filter((q) => !q.key_value && q.key_accept.length === 0)
        .length,
    0,
  );

  return {
    draft: serialized,
    warnings: parsed.warnings,
    stats: { sections: draft.sections.length, questions: questionCount, missingKeys },
    suggestedTitle: (htmlTitle || parsed.title).slice(0, 160),
    suggestedType: parsed.suggested_type,
  };
}

function normalizeFixedKey(
  raw: string,
  type: string,
): { value?: string; accept?: string[] } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (type === "multiple_choice") {
    const letter = trimmed.toUpperCase();
    return /^[A-H]$/.test(letter) ? { value: letter } : null;
  }
  if (type === "true_false_ng" || type === "yes_no_ng") {
    const token = trimmed.toUpperCase();
    const allowed = type === "true_false_ng" ? TFNG_VALUES : YNNG_VALUES;
    return (allowed as readonly string[]).includes(token)
      ? { value: token }
      : null;
  }
  const accept = trimmed
    .split("/")
    .map((p) => p.trim())
    .filter(Boolean);
  return accept.length > 0 ? { accept } : null;
}

export type ImportState = { error?: string } | null;

export async function importPaperAction(
  _prev: ImportState,
  formData: FormData,
): Promise<ImportState> {
  const { t } = await getI18n();
  const { supabase, user } = await requireRole("admin", "teacher");

  const rawDraft = String(formData.get("draft") ?? "");
  if (!rawDraft || rawDraft.length > DRAFT_LIMIT) {
    return { error: t.importer.draftMissing };
  }
  let draft: ImportDraft;
  try {
    draft = importDraftSchema.parse(JSON.parse(rawDraft));
  } catch {
    return { error: t.importer.draftInvalid };
  }

  const meta = homeworkSchema.safeParse({
    course_id: formData.get("course_id"),
    title: formData.get("title"),
    instructions: formData.get("instructions"),
    skill: formData.get("skill"),
    homework_type: formData.get("homework_type"),
    lesson_id: "",
    assigned_date: formData.get("assigned_date"),
    due_at: formData.get("due_at"),
    time_limit_minutes: formData.get("time_limit_minutes") || undefined,
    max_score: formData.get("max_score") || undefined,
  });
  if (!meta.success) {
    return { error: meta.error.issues[0]?.message ?? t.importer.checkDetails };
  }
  const m = meta.data;
  if (m.homework_type !== "reading_set" && m.homework_type !== "listening_set") {
    return { error: t.importer.mustBeSet };
  }

  const keyed = draft.sections.map((section, sIndex) => ({
    ...section,
    audio_url:
      String(formData.get(`audio_${sIndex}`) ?? "").trim() ||
      section.audio_url ||
      "",
    questions: section.questions.map((q, qIndex) => {
      const hasKey = q.key_value || q.key_accept.length > 0;
      if (hasKey) return q;
      const fixed = normalizeFixedKey(
        String(formData.get(`fix_${sIndex}_${qIndex}`) ?? ""),
        q.question_type,
      );
      if (!fixed) return q;
      return {
        ...q,
        key_value: fixed.value ?? "",
        key_accept: fixed.accept ?? [],
      };
    }),
  }));

  for (const section of keyed) {
    if (section.audio_url && !isHttpUrl(section.audio_url)) {
      return { error: t.importer.audioHttp };
    }
  }
  const stillMissing = keyed.flatMap((s) =>
    s.questions
      .filter((q) => !q.key_value && q.key_accept.length === 0)
      .map((q) => q.number),
  );
  if (stillMissing.length > 0) {
    return {
      error: fill(t.importer.addKeysFor, { questions: stillMissing.join(", ") }),
    };
  }
  const totalQuestions = keyed.reduce((n, s) => n + s.questions.length, 0);

  const { data: created, error: hwError } = await supabase
    .from("homework")
    .insert({
      course_id: m.course_id,
      title: m.title,
      instructions: m.instructions || null,
      skill: m.skill,
      homework_type: m.homework_type,
      assigned_date: m.assigned_date,
      due_at: m.due_at ? tashkentInputToIso(m.due_at) : null,
      time_limit_minutes: m.time_limit_minutes ?? null,
      max_score: m.max_score ?? totalQuestions,
      grading: "auto",
      is_published: false,
      created_by: user.id,
    })
    .select("id")
    .single<{ id: string }>();
  if (hwError || !created) {
    return { error: t.homework.actions.createFailed };
  }

  const rollback = async (failure: string) => {
    await supabase.from("homework").delete().eq("id", created.id);
    return { error: fill(t.importer.importFailedSuffix, { failure }) };
  };

  for (const [sIndex, section] of keyed.entries()) {
    const { data: setRow, error: setError } = await supabase
      .from("question_sets")
      .insert({
        homework_id: created.id,
        title: section.title || `Section ${sIndex + 1}`,
        passage_text: section.passage_text || null,
        audio_url: section.audio_url || null,
        order_index: sIndex,
      })
      .select("id")
      .single<{ id: string }>();
    if (setError || !setRow) {
      return rollback(fill(t.importer.sectionFailed, { n: sIndex + 1 }));
    }

    for (const [qIndex, q] of section.questions.entries()) {
      const options =
        q.question_type === "multiple_choice"
          ? q.options.map(
              (text, i) => `${String.fromCharCode(65 + i)}  ${text}`,
            )
          : null;
      const { data: qRow, error: qError } = await supabase
        .from("questions")
        .insert({
          question_set_id: setRow.id,
          question_type: q.question_type,
          prompt: q.prompt,
          options,
          order_index: qIndex,
          marks: 1,
        })
        .select("id")
        .single<{ id: string }>();
      if (qError || !qRow) {
        return rollback(fill(t.importer.questionFailed, { n: q.number }));
      }

      const correct_answer = TEXT_QUESTION_TYPES.includes(q.question_type)
        ? { accept: q.key_accept }
        : { value: q.key_value };
      const { error: keyError } = await supabase
        .from("question_answers")
        .insert({ question_id: qRow.id, correct_answer });
      if (keyError) {
        return rollback(fill(t.importer.keyFailed, { n: q.number }));
      }
    }
  }

  revalidatePath(`/courses/${m.course_id}`);
  redirect(`/courses/${m.course_id}/homework/${created.id}`);
}
