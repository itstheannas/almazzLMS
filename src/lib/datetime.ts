import {
  INTL_TAGS,
  plural,
  fill,
  type Locale,
  type PluralForms,
} from "@/lib/i18n/config";

const TASHKENT = "Asia/Tashkent";
const TASHKENT_OFFSET = "+05:00";

function fmt(
  value: string | Date,
  options: Intl.DateTimeFormatOptions,
  locale: Locale,
) {
  return new Intl.DateTimeFormat(INTL_TAGS[locale], {
    ...options,
    timeZone: TASHKENT,
  }).format(typeof value === "string" ? new Date(value) : value);
}

export function formatDate(value: string | Date, locale: Locale = "en"): string {
  return fmt(value, { day: "numeric", month: "short", year: "numeric" }, locale);
}

export function formatDayTime(
  value: string | Date,
  locale: Locale = "en",
): string {
  return `${fmt(value, { weekday: "short", day: "numeric", month: "short" }, locale)} · ${fmt(value, { hour: "2-digit", minute: "2-digit", hour12: false }, locale)}`;
}

export function formatTime(value: string | Date, locale: Locale = "en"): string {
  return fmt(value, { hour: "2-digit", minute: "2-digit", hour12: false }, locale);
}

export function tashkentInputToIso(local: string): string {
  return new Date(`${local}:00${TASHKENT_OFFSET}`).toISOString();
}

export function isoToTashkentInput(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TASHKENT,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export type SessionPhase = "upcoming" | "soon" | "live" | "past";

export function sessionPhase(startIso: string, endIso: string): SessionPhase {
  const now = Date.now();
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (now >= start && now <= end) return "live";
  if (now > end) return "past";
  if (start - now <= 30 * 60 * 1000) return "soon";
  return "upcoming";
}

export interface TimeUnitWords {
  now: string;
  inMin: string;
  inH: string;
  inHMin: string;
  inDays: PluralForms;
}

export function formatUntil(
  startIso: string,
  locale: Locale,
  units: TimeUnitWords,
): string {
  const diff = new Date(startIso).getTime() - Date.now();
  if (diff <= 0) return units.now;
  const minutes = Math.round(diff / 60000);
  if (minutes < 60) return fill(units.inMin, { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const rest = minutes % 60;
    return rest > 0
      ? fill(units.inHMin, { h: hours, m: rest })
      : fill(units.inH, { n: hours });
  }
  const days = Math.round(hours / 24);
  return fill(plural(locale, days, units.inDays), { n: days });
}

export function isFutureIso(iso: string | null | undefined): boolean {
  if (!iso) return false;
  return new Date(iso).getTime() > Date.now();
}

export function partitionSessions<
  T extends { status: string; scheduled_start: string; scheduled_end: string },
>(sessions: T[]): { upcoming: T[]; past: T[]; cancelled: T[] } {
  const now = Date.now();
  const upcoming = sessions
    .filter(
      (s) =>
        s.status === "scheduled" &&
        new Date(s.scheduled_end).getTime() >= now,
    )
    .sort(
      (a, b) =>
        new Date(a.scheduled_start).getTime() -
        new Date(b.scheduled_start).getTime(),
    );
  const past = sessions.filter(
    (s) =>
      s.status === "completed" ||
      (s.status === "scheduled" && new Date(s.scheduled_end).getTime() < now),
  );
  const cancelled = sessions.filter((s) => s.status === "cancelled");
  return { upcoming, past, cancelled };
}

export type DueUrgency = "none" | "later" | "soon" | "overdue";

export interface DueWords {
  none: string;
  was: string;
  dueUntil: string;
  due: string;
}

export function dueInfo(
  dueAt: string | null,
  locale: Locale,
  words: DueWords,
  units: TimeUnitWords,
): { label: string; urgency: DueUrgency } {
  if (!dueAt) return { label: words.none, urgency: "none" };
  const diff = new Date(dueAt).getTime() - Date.now();
  if (diff < 0) {
    return {
      label: fill(words.was, { when: formatDayTime(dueAt, locale) }),
      urgency: "overdue",
    };
  }
  if (diff <= 24 * 60 * 60 * 1000) {
    return {
      label: fill(words.dueUntil, {
        until: formatUntil(dueAt, locale, units),
        time: formatTime(dueAt, locale),
      }),
      urgency: "soon",
    };
  }
  return {
    label: fill(words.due, { when: formatDayTime(dueAt, locale) }),
    urgency: "later",
  };
}

export function tashkentToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TASHKENT,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
