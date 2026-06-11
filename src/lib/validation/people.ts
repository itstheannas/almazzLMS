import { z } from "zod";

export const createPersonSchema = z.object({
  full_name: z.string().trim().min(2, "Enter a full name").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .max(32)
    .optional()
    .or(z.literal("")),
  role: z.enum(["teacher", "student"]),
});
