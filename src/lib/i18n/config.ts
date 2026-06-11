export const LOCALES = ["uz", "en", "ru"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "uz";
export const LOCALE_COOKIE = "almazz_locale";

export const LOCALE_NAMES: Record<Locale, string> = {
  uz: "O‘zbekcha",
  en: "English",
  ru: "Русский",
};

export const INTL_TAGS: Record<Locale, string> = {
  uz: "uz-UZ",
  en: "en-GB",
  ru: "ru-RU",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export type PluralForms = { one: string; few?: string; many?: string; other: string };

export function plural(locale: Locale, n: number, forms: PluralForms): string {
  const category = new Intl.PluralRules(INTL_TAGS[locale]).select(n);
  if (category === "one") return forms.one;
  if (category === "few" && forms.few) return forms.few;
  if (category === "many" && forms.many) return forms.many;
  return forms.other;
}

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}
