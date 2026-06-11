import { z } from "zod";

export const WRITING_TASK_TYPES = [
  "academic_task1",
  "academic_task2",
  "general_task1",
  "general_task2",
  "custom",
] as const;

export const DEFAULT_MIN_WORDS: Record<string, number> = {
  academic_task1: 150,
  general_task1: 150,
  academic_task2: 250,
  general_task2: 250,
  custom: 250,
};

const bandField = z.preprocess(
  (v) => (v === "" || v == null ? null : Number(v)),
  z
    .number()
    .min(1)
    .max(9)
    .refine((n) => Number.isInteger(n * 2), "Half bands only")
    .nullable(),
);

export const writingTaskSchema = z.object({
  homework_id: z.string().uuid(),
  course_id: z.string().uuid(),
  task_id: z.string().uuid().optional().or(z.literal("")),
  task_type: z.enum(WRITING_TASK_TYPES),
  prompt: z.string().trim().min(10, "Prompt is too short").max(8000),
  instructions: z.string().trim().max(4000).optional().default(""),
  prompt_image_url: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default("")
    .refine((v) => v === "" || /^https?:\/\//i.test(v), "Must be http(s)"),
  min_words: z.coerce.number().int().min(50).max(1000),
  suggested_time_minutes: z.preprocess(
    (v) => (v === "" || v == null ? null : Number(v)),
    z.number().int().min(5).max(120).nullable(),
  ),
});

export const writingGradeSchema = z.object({
  submission_id: z.string().uuid(),
  course_id: z.string().uuid(),
  homework_id: z.string().uuid(),
  intent: z.enum(["save", "publish"]),
  ta_tr_score: bandField,
  cc_score: bandField,
  lr_score: bandField,
  gra_score: bandField,
  strengths: z.string().trim().max(4000).optional().default(""),
  weaknesses: z.string().trim().max(4000).optional().default(""),
  action_plan: z.string().trim().max(4000).optional().default(""),
  teacher_comments: z.string().trim().max(8000).optional().default(""),
});

export const WRITING_TEXT_MAX = 40000;
