import { z } from "zod";

export const emailLookupSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});
