import { z } from "zod";

export const HOMEWORK_SKILLS = [
  { value: "listening", label: "Listening" },
  { value: "reading", label: "Reading" },
  { value: "writing", label: "Writing" },
  { value: "speaking", label: "Speaking" },
  { value: "grammar", label: "Grammar" },
  { value: "vocabulary", label: "Vocabulary" },
  { value: "mixed", label: "Mixed" },
] as const;

export const HOMEWORK_TYPES = [
  { value: "general", label: "General task" },
  { value: "speaking_prep", label: "Speaking prep" },
  { value: "reading_set", label: "Reading set" },
  { value: "listening_set", label: "Listening set" },
] as const;

export const HOMEWORK_TYPE_LABELS: Record<string, string> = {
  general: "General task",
  speaking_prep: "Speaking prep",
  reading_set: "Reading set",
  listening_set: "Listening set",
  writing_task: "Writing task",
};

export const QUESTION_TYPES = [
  { value: "multiple_choice", label: "Multiple choice" },
  { value: "true_false_ng", label: "True / False / Not Given" },
  { value: "yes_no_ng", label: "Yes / No / Not Given" },
  { value: "short_answer", label: "Short answer" },
  { value: "fill_blank", label: "Fill in the blank" },
  { value: "sentence_completion", label: "Sentence completion" },
  { value: "summary_completion", label: "Summary completion" },
] as const;

export const TFNG_VALUES = ["TRUE", "FALSE", "NOT GIVEN"] as const;
export const YNNG_VALUES = ["YES", "NO", "NOT GIVEN"] as const;

export const TEXT_QUESTION_TYPES = [
  "short_answer",
  "fill_blank",
  "sentence_completion",
  "summary_completion",
];

const values = <T extends readonly { value: string }[]>(list: T) =>
  list.map((o) => o.value) as [string, ...string[]];

const DATETIME_LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const httpUrl = z
  .string()
  .trim()
  .url("Enter a full link, starting with https://")
  .refine((v) => v.startsWith("https://") || v.startsWith("http://"), {
    message: "Only http(s) links are allowed",
  });

export const homeworkSchema = z.object({
  course_id: z.string().uuid(),
  title: z.string().trim().min(2, "Give the homework a title").max(160),
  instructions: z.string().trim().max(4000).optional().or(z.literal("")),
  skill: z.enum(values(HOMEWORK_SKILLS)),
  homework_type: z.enum(values(HOMEWORK_TYPES)),
  lesson_id: z.string().uuid().optional().or(z.literal("")),
  assigned_date: z.string().regex(DATE_ONLY, "Pick the assigned date"),
  due_at: z
    .string()
    .regex(DATETIME_LOCAL, "Pick date and time")
    .optional()
    .or(z.literal("")),
  time_limit_minutes: z.coerce
    .number()
    .int("Whole minutes only")
    .min(1)
    .max(240)
    .optional(),
  max_score: z.coerce.number().min(0).max(9999).optional(),
});

export const updateHomeworkSchema = homeworkSchema
  .omit({ course_id: true })
  .extend({ homework_id: z.string().uuid() });

export const questionSetSchema = z.object({
  homework_id: z.string().uuid(),
  title: z.string().trim().max(140).optional().or(z.literal("")),
  passage_text: z.string().trim().max(20000).optional().or(z.literal("")),
  audio_url: httpUrl.optional().or(z.literal("")),
});

export const questionSchema = z
  .object({
    question_set_id: z.string().uuid(),
    question_type: z.enum(values(QUESTION_TYPES)),
    prompt: z.string().trim().min(2, "Write the question").max(2000),
    marks: z.coerce.number().min(0.5).max(20),
    options_text: z.string().trim().max(2000).optional().or(z.literal("")),
    correct_value: z.string().trim().max(40).optional().or(z.literal("")),
    accepted_text: z.string().trim().max(2000).optional().or(z.literal("")),
    explanation: z.string().trim().max(1000).optional().or(z.literal("")),
  })
  .superRefine((d, ctx) => {
    if (d.question_type === "multiple_choice") {
      const options = (d.options_text ?? "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      if (options.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["options_text"],
          message: "Give at least two options, one per line",
        });
      }
      const letter = (d.correct_value ?? "").trim().toUpperCase();
      const max = String.fromCharCode(64 + Math.max(options.length, 1));
      if (!/^[A-H]$/.test(letter) || letter > max) {
        ctx.addIssue({
          code: "custom",
          path: ["correct_value"],
          message: `Pick the correct option letter (A–${max})`,
        });
      }
    } else if (
      d.question_type === "true_false_ng" ||
      d.question_type === "yes_no_ng"
    ) {
      const allowed =
        d.question_type === "true_false_ng" ? TFNG_VALUES : YNNG_VALUES;
      if (!allowed.includes((d.correct_value ?? "") as never)) {
        ctx.addIssue({
          code: "custom",
          path: ["correct_value"],
          message: "Pick the correct answer",
        });
      }
    } else {
      const accepted = (d.accepted_text ?? "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      if (accepted.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["accepted_text"],
          message: "List at least one accepted answer",
        });
      }
    }
  });

export const gradeSchema = z.object({
  submission_id: z.string().uuid(),
  score: z.coerce.number().min(0).max(9999),
  feedback_summary: z.string().trim().max(4000).optional().or(z.literal("")),
});
