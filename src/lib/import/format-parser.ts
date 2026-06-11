import type { ParsedPaper, ParsedQuestion, ParsedSection } from "@/lib/import/paper-parser";

const GROUP_TYPES: Record<string, string> = {
  mcq: "multiple_choice",
  tfng: "true_false_ng",
  ynng: "yes_no_ng",
  short: "short_answer",
  blank: "fill_blank",
  sentence: "sentence_completion",
  summary: "summary_completion",
};

const TFNG = ["TRUE", "FALSE", "NOT GIVEN"];
const YNNG = ["YES", "NO", "NOT GIVEN"];

const MARKER = /^#(\w+)\s*(.*)$/;
const QUESTION = /^(\d{1,3})[).]\s+(.+)$/;
const OPTION = /^(\*)?([A-H])[).]\s+(.+)$/;
const KEY = /^=\s*(.+)$/;

export function isAlmazzFormat(raw: string): boolean {
  return /^#(paper|section|group|type)\b/m.test(raw);
}

interface DraftQuestion extends ParsedQuestion {
  line: number;
  starred: boolean;
}

interface DraftSection {
  title: string;
  passage_text: string;
  audio_url?: string;
  questions: DraftQuestion[];
}

export function parseAlmazzFormat(
  raw: string,
): { paper: ParsedPaper } | { errors: string[] } {
  const errors: string[] = [];
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");

  let title = "";
  let suggested: "reading_set" | "listening_set" | "" = "";
  const sections: DraftSection[] = [];
  let section: DraftSection | null = null;
  let groupType: string | null = null;
  let question: DraftQuestion | null = null;
  let inPassage = false;
  let passageStartLine = 0;
  const passageLines: string[] = [];
  const seenNumbers = new Map<number, number>();

  const expand = (token: string) => {
    const u = token.toUpperCase().trim();
    if (u === "T") return "TRUE";
    if (u === "F") return "FALSE";
    if (u === "NG") return "NOT GIVEN";
    if (u === "Y") return "YES";
    if (u === "N") return "NO";
    return u;
  };

  const closeQuestion = () => {
    if (!question || !groupType) return;
    if (groupType === "multiple_choice") {
      if (question.options.length < 2) {
        errors.push(
          `line ${question.line}: question ${question.number} has fewer than two options`,
        );
      }
      if (!question.starred) {
        errors.push(
          `line ${question.line}: question ${question.number} has no correct option marked with *`,
        );
      }
    } else if (!question.key_value && question.key_accept.length === 0) {
      errors.push(
        `line ${question.line}: question ${question.number} is missing its = key line`,
      );
    }
    question = null;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const n = i + 1;
    const line = lines[i];
    const trimmed = line.trim();

    if (inPassage) {
      if (trimmed === "#endpassage") {
        inPassage = false;
        if (section) section.passage_text = passageLines.join("\n").trim();
        passageLines.length = 0;
      } else {
        passageLines.push(line);
      }
      continue;
    }

    if (!trimmed) continue;

    const marker = trimmed.match(MARKER);
    if (marker) {
      const [, name, rest] = marker;
      closeQuestion();
      if (name === "paper") {
        title = rest.trim();
      } else if (name === "type") {
        const value = rest.trim().toLowerCase();
        if (value === "reading") suggested = "reading_set";
        else if (value === "listening") suggested = "listening_set";
        else errors.push(`line ${n}: #type must be reading or listening`);
      } else if (name === "section") {
        section = {
          title: rest.trim(),
          passage_text: "",
          questions: [],
        };
        sections.push(section);
        groupType = null;
      } else if (name === "audio") {
        if (!section) {
          errors.push(`line ${n}: #audio before any #section`);
        } else if (!/^https?:\/\//i.test(rest.trim())) {
          errors.push(`line ${n}: #audio needs an http(s) link`);
        } else {
          section.audio_url = rest.trim();
        }
      } else if (name === "passage") {
        if (!section) {
          errors.push(`line ${n}: #passage before any #section`);
        } else {
          inPassage = true;
          passageStartLine = n;
        }
      } else if (name === "endpassage") {
        errors.push(`line ${n}: #endpassage without an open #passage`);
      } else if (name === "group") {
        const value = rest.trim().toLowerCase();
        const mapped = GROUP_TYPES[value];
        if (!mapped) {
          errors.push(
            `line ${n}: #group must be one of ${Object.keys(GROUP_TYPES).join(", ")}`,
          );
          groupType = null;
        } else if (!section) {
          errors.push(`line ${n}: #group before any #section`);
        } else {
          groupType = mapped;
        }
      } else {
        errors.push(`line ${n}: unknown marker #${name}`);
      }
      continue;
    }

    const qMatch = trimmed.match(QUESTION);
    const oMatch = trimmed.match(OPTION);
    const kMatch = trimmed.match(KEY);

    if (qMatch) {
      if (!section || !groupType) {
        errors.push(`line ${n}: question outside a #section / #group`);
        continue;
      }
      closeQuestion();
      const number = Number(qMatch[1]);
      const prior = seenNumbers.get(number);
      if (prior) {
        errors.push(
          `line ${n}: question ${number} already used on line ${prior}`,
        );
      }
      seenNumbers.set(number, n);
      question = {
        number,
        question_type: groupType,
        prompt: qMatch[2].trim(),
        options: [],
        key_value: "",
        key_accept: [],
        line: n,
        starred: false,
      };
      section.questions.push(question);
      continue;
    }

    if (oMatch) {
      if (!question) {
        errors.push(`line ${n}: option before any question`);
        continue;
      }
      if (question.question_type !== "multiple_choice") {
        errors.push(
          `line ${n}: lettered options are only for #group mcq questions`,
        );
        continue;
      }
      const [, star, , text] = oMatch;
      const index = question.options.length;
      question.options.push(text.trim());
      if (star) {
        if (question.starred) {
          errors.push(
            `line ${n}: question ${question.number} has more than one * option`,
          );
        }
        question.starred = true;
        question.key_value = String.fromCharCode(65 + index);
      }
      continue;
    }

    if (kMatch) {
      if (!question) {
        errors.push(`line ${n}: = key line before any question`);
        continue;
      }
      if (question.question_type === "multiple_choice") {
        errors.push(
          `line ${n}: mcq answers are marked with * on the option, not a = line`,
        );
        continue;
      }
      const pieces = kMatch[1]
        .split("/")
        .map((piece) => piece.trim())
        .filter(Boolean);
      if (
        question.question_type === "true_false_ng" ||
        question.question_type === "yes_no_ng"
      ) {
        const allowed = question.question_type === "true_false_ng" ? TFNG : YNNG;
        const value = expand(pieces[0] ?? "");
        if (!allowed.includes(value)) {
          errors.push(
            `line ${n}: key must be ${allowed.join(" / ")} (got “${pieces[0] ?? ""}”)`,
          );
        } else {
          question.key_value = value;
        }
      } else {
        question.key_accept = pieces;
        if (pieces.length === 0) {
          errors.push(`line ${n}: empty = key line`);
        }
      }
      continue;
    }

    if (question) {
      question.prompt += ` ${trimmed}`;
      continue;
    }
  }

  if (inPassage) {
    errors.push(
      `line ${passageStartLine}: #passage was never closed with #endpassage`,
    );
  }
  closeQuestion();

  const total = sections.reduce((sum, s) => sum + s.questions.length, 0);
  if (sections.length === 0) errors.push("the paper has no #section");
  else if (total === 0) errors.push("the paper has no numbered questions");

  if (errors.length > 0) return { errors };

  return {
    paper: {
      title: title || "Imported paper",
      suggested_type:
        suggested ||
        (sections.some((s) => s.passage_text) ? "reading_set" : "listening_set"),
      sections: sections.map(
        (s): ParsedSection => ({
          title: s.title,
          passage_text: s.passage_text,
          audio_url: s.audio_url,
          questions: s.questions.map((q) => ({
            number: q.number,
            question_type: q.question_type,
            prompt: q.prompt,
            options: q.options,
            key_value: q.key_value,
            key_accept: q.key_accept,
          })),
        }),
      ),
      warnings: [],
    },
  };
}
