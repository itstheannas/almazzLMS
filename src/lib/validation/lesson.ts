import { z } from "zod";

export const LESSON_SKILLS = [
  { value: "listening", label: "Listening" },
  { value: "reading", label: "Reading" },
  { value: "writing", label: "Writing" },
  { value: "speaking", label: "Speaking" },
  { value: "grammar", label: "Grammar" },
  { value: "vocabulary", label: "Vocabulary" },
  { value: "strategy", label: "Strategy" },
  { value: "mixed", label: "Mixed" },
] as const;

export const LESSON_SOURCES = [
  { value: "youtube", label: "YouTube" },
  { value: "google_drive", label: "Google Drive" },
  { value: "telegram", label: "Telegram" },
  { value: "external_link", label: "External link" },
] as const;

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

export const moduleSchema = z.object({
  course_id: z.string().uuid(),
  title: z.string().trim().min(2, "Give the module a name").max(120),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  available_from: z
    .string()
    .regex(DATE_ONLY, "Pick a date")
    .optional()
    .or(z.literal("")),
});

export const lessonSchema = z.object({
  course_id: z.string().uuid(),
  module_id: z.string().uuid().optional().or(z.literal("")),
  title: z.string().trim().min(2, "Give the lesson a title").max(140),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  skill: z.enum(values(LESSON_SKILLS)),
  content_type: z.enum(values(LESSON_SOURCES)),
  recording_url: httpUrl.optional().or(z.literal("")),
  duration_minutes: z.coerce
    .number()
    .int("Whole minutes only")
    .min(1)
    .max(600, "That's longer than the IELTS exam itself")
    .optional(),
  available_from: z
    .string()
    .regex(DATETIME_LOCAL, "Pick date and time")
    .optional()
    .or(z.literal("")),
});

export const updateLessonSchema = lessonSchema
  .omit({ course_id: true })
  .extend({ lesson_id: z.string().uuid() });
