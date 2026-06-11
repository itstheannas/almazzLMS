import { z } from "zod";
import { QUESTION_TYPES } from "@/lib/validation/homework";

const values = QUESTION_TYPES.map((t) => t.value) as [string, ...string[]];

export const importQuestionSchema = z.object({
  number: z.number().int().min(1).max(99),
  question_type: z.enum(values),
  prompt: z.string().trim().min(2).max(2000),
  options: z.array(z.string().trim().min(1).max(300)).max(8),
  key_value: z.string().trim().max(40),
  key_accept: z.array(z.string().trim().min(1).max(120)).max(12),
});

export const importSectionSchema = z.object({
  title: z.string().trim().max(160),
  passage_text: z.string().max(20000),
  audio_url: z.string().trim().max(500).optional().default(""),
  questions: z.array(importQuestionSchema).max(60),
});

export const importDraftSchema = z.object({
  sections: z.array(importSectionSchema).min(1).max(10),
});

export type ImportDraft = z.infer<typeof importDraftSchema>;

export const DRAFT_LIMIT = 400 * 1024;
