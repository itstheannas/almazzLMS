import { z } from "zod";

export const COURSE_TYPES = [
  { value: "ielts_academic", label: "IELTS Academic" },
  { value: "ielts_general", label: "IELTS General" },
  { value: "foundation", label: "Foundation" },
  { value: "speaking_intensive", label: "Speaking Intensive" },
  { value: "writing_intensive", label: "Writing Intensive" },
  { value: "custom", label: "Custom" },
] as const;

export const COURSE_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "band_5", label: "Band 5" },
  { value: "band_6", label: "Band 6" },
  { value: "band_7_plus", label: "Band 7+" },
  { value: "custom", label: "Custom" },
] as const;

export const COURSE_LANGUAGES = [
  { value: "english", label: "English" },
  { value: "uzbek", label: "Uzbek" },
  { value: "russian", label: "Russian" },
  { value: "mixed", label: "Mixed" },
] as const;

const values = <T extends readonly { value: string }[]>(list: T) =>
  list.map((o) => o.value) as [string, ...string[]];

export const createCourseSchema = z.object({
  title: z.string().trim().min(3, "Title is too short").max(120),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  course_type: z.enum(values(COURSE_TYPES)),
  level: z.enum(values(COURSE_LEVELS)),
  language: z.enum(values(COURSE_LANGUAGES)),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a start date"),
  end_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal("")),
  capacity: z.coerce.number().int().min(1).max(500).optional(),
});
