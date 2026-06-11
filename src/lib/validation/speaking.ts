import { z } from "zod";
import { DATETIME_LOCAL } from "@/lib/validation/session";

export const SPEAKING_PLATFORMS = [
  "google_meet",
  "zoom",
  "telegram",
  "other",
] as const;

export const SLOT_DURATIONS = [15, 20, 30, 45, 60] as const;

const bandField = z.preprocess(
  (v) => (v === "" || v == null ? null : Number(v)),
  z
    .number()
    .min(1)
    .max(9)
    .refine((n) => Number.isInteger(n * 2), "Half bands only")
    .nullable(),
);

export const speakingSlotSchema = z.object({
  course_id: z.string().uuid(),
  start_time: z.string().regex(DATETIME_LOCAL, "Pick date and time"),
  duration_minutes: z.coerce
    .number()
    .int()
    .refine((n) => SLOT_DURATIONS.includes(n as (typeof SLOT_DURATIONS)[number])),
  capacity: z.coerce.number().int().min(1).max(12),
  platform: z.enum(SPEAKING_PLATFORMS),
  join_url: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default("")
    .refine((v) => v === "" || /^https?:\/\//i.test(v), "Must be http(s)"),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const speakingGradeSchema = z.object({
  booking_id: z.string().uuid(),
  course_id: z.string().uuid(),
  intent: z.enum(["save", "publish"]),
  fluency_score: bandField,
  lexical_score: bandField,
  grammar_score: bandField,
  pronunciation_score: bandField,
  comments: z.string().trim().max(8000).optional().default(""),
  action_plan: z.string().trim().max(4000).optional().default(""),
  recording_url: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default("")
    .refine((v) => v === "" || /^https?:\/\//i.test(v), "Must be http(s)"),
});
