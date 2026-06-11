export interface ParsedQuestion {
  number: number;
  question_type: string;
  prompt: string;
  options: string[];
  key_value: string;
  key_accept: string[];
}

export interface ParsedSection {
  title: string;
  passage_text: string;
  audio_url?: string;
  questions: ParsedQuestion[];
}

export interface ParsedPaper {
  title: string;
  suggested_type: "reading_set" | "listening_set";
  sections: ParsedSection[];
  warnings: string[];
}

const SECTION_HEADER =
  /^(reading passage|section|part|passage)\s+(\d+)\b.*$/i;
const GROUP_HEADER = /^questions?\s+(\d{1,2})\s*(?:[–—\-]|to)\s*(\d{1,2})/i;
const SINGLE_GROUP_HEADER = /^questions?\s+(\d{1,2})\s*$/i;
const ANSWER_BLOCK = /^(answer key|answers|key)\s*:?\s*$/i;
const OPTION_LINE = /^([A-H])[).\s]\s*(.+)$/;
const NUMBERED_LINE = /^(\d{1,2})[).]?\s+(.*)$/;
const INLINE_GAP = /\b(\d{1,2})\s*(?:[._…]{3,}|_{3,}|…+)/g;
const SPEND_LINE = /^you should spend/i;

function normalize(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n");
}

function detectQuestionType(instruction: string): {
  type: string;
  warning?: string;
} {
  const text = instruction.toLowerCase();
  if (/true[\s\S]*false[\s\S]*not given/.test(text)) {
    return { type: "true_false_ng" };
  }
  if (/\byes\b[\s\S]*\bno\b[\s\S]*not given/.test(text)) {
    return { type: "yes_no_ng" };
  }
  if (/choose\s+two/.test(text)) {
    return {
      type: "multiple_choice",
      warning:
        "asks for TWO letters — imported as single-choice; review the key",
    };
  }
  if (/choose the correct letter|choose\s+[a-d],/.test(text)) {
    return { type: "multiple_choice" };
  }
  if (/match|label the (map|plan|diagram)/.test(text)) {
    return {
      type: "short_answer",
      warning: "matching/labelling imported as short answer — review",
    };
  }
  if (/complete the summary/.test(text)) return { type: "summary_completion" };
  if (/complete the sentence/.test(text)) {
    return { type: "sentence_completion" };
  }
  if (/complete the (notes|table|form|flow.?chart|diagram)/.test(text)) {
    return { type: "fill_blank" };
  }
  if (/no more than|one word only|answer the questions below/.test(text)) {
    return { type: "short_answer" };
  }
  return { type: "" };
}

function parseAnswerKey(lines: string[]): Map<number, string> {
  const map = new Map<number, string>();
  for (const line of lines) {
    const chunks = line.split(/\s{2,}|\t/).filter(Boolean);
    const parts = chunks.length > 1 ? chunks : [line];
    for (const part of parts) {
      const match = part.trim().match(/^(\d{1,2})[).]?\s+(.+)$/);
      if (match) {
        const num = Number(match[1]);
        if (!map.has(num)) map.set(num, match[2].trim());
      }
    }
  }
  return map;
}

function expandAccepted(raw: string): string[] {
  const variants = new Set<string>();
  for (const piece of raw.split(/\s*\/\s*|\s+or\s+/i)) {
    const base = piece.trim().replace(/^["']|["']$/g, "");
    if (!base) continue;
    variants.add(base);
    const parenMatch = base.match(/^(.*)\(([^)]+)\)(.*)$/);
    if (parenMatch) {
      variants.add(`${parenMatch[1]}${parenMatch[3]}`.trim());
      variants.add(`${parenMatch[1]}${parenMatch[2]}${parenMatch[3]}`.trim());
    }
  }
  return [...variants];
}

function normalizeKey(
  raw: string | undefined,
  type: string,
): { key_value: string; key_accept: string[]; warning?: string } {
  if (!raw) return { key_value: "", key_accept: [] };
  const trimmed = raw.trim();

  if (type === "multiple_choice") {
    const letters = trimmed.toUpperCase().match(/[A-H]/g) ?? [];
    const first = letters[0];
    if (!first) {
      return { key_value: "", key_accept: [], warning: "key is not a letter" };
    }
    return {
      key_value: first,
      key_accept: [],
      warning:
        letters.length > 1
          ? `key lists ${letters.join(", ")} — kept ${first}`
          : undefined,
    };
  }

  if (type === "true_false_ng" || type === "yes_no_ng") {
    const token = trimmed.toUpperCase().replace(/\./g, "").trim();
    const expanded =
      token === "T"
        ? "TRUE"
        : token === "F"
          ? "FALSE"
          : token === "NG"
            ? "NOT GIVEN"
            : token === "Y"
              ? "YES"
              : token === "N"
                ? "NO"
                : token;
    const allowed =
      type === "true_false_ng"
        ? ["TRUE", "FALSE", "NOT GIVEN"]
        : ["YES", "NO", "NOT GIVEN"];
    if (allowed.includes(expanded)) {
      return { key_value: expanded, key_accept: [] };
    }
    return {
      key_value: "",
      key_accept: [],
      warning: `key “${trimmed}” is not ${allowed.join("/")}`,
    };
  }

  return { key_value: "", key_accept: expandAccepted(trimmed) };
}

interface Group {
  start: number;
  end: number;
  instruction: string;
  body: string[];
}

function splitGroups(lines: string[]): { intro: string[]; groups: Group[] } {
  const intro: string[] = [];
  const groups: Group[] = [];
  let current: Group | null = null;
  let collectingInstruction = false;

  for (const line of lines) {
    const trimmed = line.trim();
    const range = trimmed.match(GROUP_HEADER);
    const single = trimmed.match(SINGLE_GROUP_HEADER);
    if ((range || single) && !SPEND_LINE.test(trimmed)) {
      const start = Number((range ?? single)![1]);
      const end = range ? Number(range[2]) : start;
      current = { start, end, instruction: "", body: [] };
      groups.push(current);
      collectingInstruction = true;
      continue;
    }
    if (!current) {
      intro.push(line);
      continue;
    }
    if (collectingInstruction) {
      if (NUMBERED_LINE.test(trimmed) || OPTION_LINE.test(trimmed)) {
        collectingInstruction = false;
        current.body.push(line);
      } else if (trimmed) {
        current.instruction += (current.instruction ? " " : "") + trimmed;
      } else if (current.instruction) {
        collectingInstruction = false;
      }
      continue;
    }
    current.body.push(line);
  }
  return { intro, groups };
}

function extractNumberedQuestions(
  group: Group,
  type: string,
): { questions: { number: number; prompt: string; options: string[] }[] } {
  const questions: { number: number; prompt: string; options: string[] }[] =
    [];
  let current: { number: number; prompt: string; options: string[] } | null =
    null;

  for (const line of group.body) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const numbered = trimmed.match(NUMBERED_LINE);
    if (numbered) {
      const num = Number(numbered[1]);
      if (num >= group.start && num <= group.end) {
        current = { number: num, prompt: numbered[2].trim(), options: [] };
        questions.push(current);
        continue;
      }
    }
    const option = trimmed.match(OPTION_LINE);
    if (option && current && type === "multiple_choice") {
      current.options.push(option[2].trim());
      continue;
    }
    if (current && current.options.length === 0) {
      current.prompt += (current.prompt ? " " : "") + trimmed;
    }
  }

  if (questions.length === 0) {
    const text = group.body.join("\n");
    const seen = new Set<number>();
    for (const line of text.split("\n")) {
      INLINE_GAP.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = INLINE_GAP.exec(line))) {
        const num = Number(match[1]);
        if (num < group.start || num > group.end || seen.has(num)) continue;
        seen.add(num);
        const prompt = line
          .trim()
          .replace(INLINE_GAP, (full, n) =>
            Number(n) === num ? "______" : full,
          );
        questions.push({ number: num, prompt, options: [] });
      }
    }
  }
  return { questions };
}

export function parsePaper(raw: string): ParsedPaper {
  const warnings: string[] = [];
  const text = normalize(raw);
  const allLines = text.split("\n");

  let keyStart = -1;
  for (let i = 0; i < allLines.length; i += 1) {
    if (ANSWER_BLOCK.test(allLines[i].trim())) keyStart = i;
  }
  const bodyLines = keyStart >= 0 ? allLines.slice(0, keyStart) : allLines;
  const keyLines = keyStart >= 0 ? allLines.slice(keyStart + 1) : [];
  const keyMap = parseAnswerKey(keyLines);
  if (keyStart < 0) {
    warnings.push(
      "No answer key block found — add keys in the preview before importing.",
    );
  }

  const sections: { title: string; lines: string[] }[] = [];
  let currentSection: { title: string; lines: string[] } | null = null;
  const preamble: string[] = [];
  for (const line of bodyLines) {
    const header = line.trim().match(SECTION_HEADER);
    if (header && !SPEND_LINE.test(line.trim())) {
      currentSection = { title: line.trim(), lines: [] };
      sections.push(currentSection);
      continue;
    }
    if (currentSection) currentSection.lines.push(line);
    else preamble.push(line);
  }
  if (sections.length === 0) {
    sections.push({ title: "", lines: bodyLines });
  }

  const lowered = text.toLowerCase();
  const suggested_type: ParsedPaper["suggested_type"] =
    /reading passage/.test(lowered) ||
    (!/\b(listen|recording|audio|speaker)\b/.test(lowered) &&
      !/^section\s+\d/im.test(text))
      ? "reading_set"
      : "listening_set";

  const titleLine = preamble.map((l) => l.trim()).find(Boolean);
  const title =
    titleLine && titleLine.length <= 90 && !GROUP_HEADER.test(titleLine)
      ? titleLine
      : "Imported paper";

  const parsedSections: ParsedSection[] = [];
  let lastType = "short_answer";

  for (const section of sections) {
    const { intro, groups } = splitGroups(section.lines);
    const passageCandidate = intro
      .join("\n")
      .replace(SPEND_LINE.source ? /^you should spend.*$/gim : /$^/, "")
      .trim();
    const passage_text =
      passageCandidate.length >= 300 ? passageCandidate : "";

    const questions: ParsedQuestion[] = [];
    for (const group of groups) {
      const detected = detectQuestionType(group.instruction);
      const type = detected.type || lastType;
      if (!detected.type) {
        warnings.push(
          `Questions ${group.start}–${group.end}: couldn't detect the type from “${group.instruction.slice(0, 60)}…” — assumed ${type.replace("_", " ")}.`,
        );
      } else {
        lastType = detected.type;
      }
      if (detected.warning) {
        warnings.push(
          `Questions ${group.start}–${group.end}: ${detected.warning}.`,
        );
      }

      const { questions: extracted } = extractNumberedQuestions(group, type);
      const found = new Set(extracted.map((q) => q.number));
      for (let n = group.start; n <= group.end; n += 1) {
        if (!found.has(n)) {
          warnings.push(`Question ${n} was announced but not found in the text.`);
        }
      }

      for (const q of extracted) {
        if (type === "multiple_choice" && q.options.length < 2) {
          warnings.push(
            `Question ${q.number}: multiple choice but fewer than two options were found.`,
          );
        }
        const key = normalizeKey(keyMap.get(q.number), type);
        if (key.warning) {
          warnings.push(`Question ${q.number}: ${key.warning}.`);
        }
        questions.push({
          number: q.number,
          question_type: type,
          prompt: q.prompt,
          options: q.options,
          key_value: key.key_value,
          key_accept: key.key_accept,
        });
      }
    }

    if (questions.length > 0 || passage_text) {
      parsedSections.push({
        title: section.title,
        passage_text,
        questions,
      });
    }
  }

  const total = parsedSections.reduce((n, s) => n + s.questions.length, 0);
  if (total === 0) {
    warnings.push(
      "No questions were recognised — check that question groups start with “Questions 1–7” style lines.",
    );
  }

  return { title, suggested_type, sections: parsedSections, warnings };
}
