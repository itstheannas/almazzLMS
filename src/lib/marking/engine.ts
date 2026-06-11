export interface MarkableQuestion {
  id: string;
  question_type: string;
  marks: number;
}

export interface AnswerKey {
  value?: string | null;
  accept?: string[] | null;
  explanation?: string | null;
}

export interface QuestionResult {
  id: string;
  given: string | null;
  correct: boolean;
  marks: number;
  earned: number;
}

export interface PaperResult {
  items: QuestionResult[];
  score: number;
  maxScore: number;
  correctCount: number;
  total: number;
}

export function normalizeAnswer(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bb]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .trim()
    .replace(/^["'.,;:!?]+|["'.,;:!?]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function keyDisplay(key: AnswerKey | undefined): string {
  if (!key) return "—";
  if (key.value) return key.value;
  if (key.accept?.length) return key.accept.join(" / ");
  return "—";
}

export function markQuestion(
  question: MarkableQuestion,
  key: AnswerKey | undefined,
  rawGiven: string | undefined,
): QuestionResult {
  const given = typeof rawGiven === "string" && rawGiven.trim() !== "" ? rawGiven.trim() : null;
  const marks = Number(question.marks) || 0;
  if (!key || given === null) {
    return { id: question.id, given, correct: false, marks, earned: 0 };
  }

  let correct = false;
  if (question.question_type === "multiple_choice") {
    correct = given.toUpperCase() === String(key.value ?? "").toUpperCase();
  } else if (
    question.question_type === "true_false_ng" ||
    question.question_type === "yes_no_ng"
  ) {
    correct =
      given.replace(/\s+/g, " ").toUpperCase() ===
      String(key.value ?? "").replace(/\s+/g, " ").toUpperCase();
  } else {
    const pool = [
      ...(key.accept ?? []),
      ...(key.value ? [key.value] : []),
    ].map(normalizeAnswer);
    correct = pool.includes(normalizeAnswer(given));
  }

  return { id: question.id, given, correct, marks, earned: correct ? marks : 0 };
}

export function markPaper(
  questions: MarkableQuestion[],
  keys: Map<string, AnswerKey>,
  answers: Record<string, string>,
): PaperResult {
  const items = questions.map((q) =>
    markQuestion(q, keys.get(q.id), answers[q.id]),
  );
  const score = items.reduce((sum, r) => sum + r.earned, 0);
  const maxScore = items.reduce((sum, r) => sum + r.marks, 0);
  const correctCount = items.filter((r) => r.correct).length;
  return {
    items,
    score: Math.round(score * 100) / 100,
    maxScore: Math.round(maxScore * 100) / 100,
    correctCount,
    total: items.length,
  };
}
