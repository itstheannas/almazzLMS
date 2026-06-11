import { z } from "zod";

export const SESSION_PLATFORMS = [
  { value: "google_meet", label: "Google Meet" },
  { value: "zoom", label: "Zoom" },
  { value: "telegram", label: "Telegram" },
  { value: "other", label: "Other" },
] as const;

const values = <T extends readonly { value: string }[]>(list: T) =>
  list.map((o) => o.value) as [string, ...string[]];

export const DATETIME_LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

const httpUrl = z
  .string()
  .trim()
  .url("Enter a full link, starting with https://")
  .refine((v) => v.startsWith("https://") || v.startsWith("http://"), {
    message: "Only http(s) links are allowed",
  });

export const sessionSchema = z
  .object({
    course_id: z.string().uuid(),
    title: z.string().trim().min(2, "Give the class a title").max(140),
    description: z.string().trim().max(1000).optional().or(z.literal("")),
    platform: z.enum(values(SESSION_PLATFORMS)),
    join_url: httpUrl.optional().or(z.literal("")),
    scheduled_start: z.string().regex(DATETIME_LOCAL, "Pick start date and time"),
    scheduled_end: z.string().regex(DATETIME_LOCAL, "Pick end date and time"),
  })
  .refine((d) => d.scheduled_end > d.scheduled_start, {
    message: "The class must end after it starts",
    path: ["scheduled_end"],
  });

export const recordingSchema = z.object({
  session_id: z.string().uuid(),
  recording_url: httpUrl,
});

export const announcementSchema = z.object({
  course_id: z.string().uuid(),
  title: z.string().trim().min(2, "Give it a headline").max(140),
  body: z.string().trim().min(2, "Write the announcement").max(4000),
});
