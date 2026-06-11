import { z } from "zod";

export const RESOURCE_TYPES = [
  "pdf",
  "link",
  "vocab",
  "model_answer",
  "slides",
  "audio",
  "file",
  "other",
] as const;

export const RESOURCE_SKILLS = [
  "reading",
  "listening",
  "writing",
  "speaking",
  "grammar",
  "vocabulary",
  "strategy",
  "mixed",
] as const;

export const resourceSchema = z.object({
  course_id: z.string().uuid(),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(2000).optional().default(""),
  resource_type: z.enum(RESOURCE_TYPES),
  skill: z
    .union([z.enum(RESOURCE_SKILLS), z.literal("")])
    .optional()
    .default(""),
  url: z
    .string()
    .trim()
    .min(1, "Add the link")
    .max(800)
    .refine((v) => /^https?:\/\//i.test(v), "Must be http(s)"),
});
