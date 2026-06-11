import { cookies } from "next/headers";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  isLocale,
  type Locale,
} from "@/lib/i18n/config";
import { en, type Dict } from "@/lib/i18n/dictionaries/en";
import { uz } from "@/lib/i18n/dictionaries/uz";
import { ru } from "@/lib/i18n/dictionaries/ru";

const DICTS: Record<Locale, Dict> = { en, uz, ru };

export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getI18n(): Promise<{ locale: Locale; t: Dict }> {
  const locale = await getLocale();
  return { locale, t: DICTS[locale] };
}

export function dictFor(locale: Locale): Dict {
  return DICTS[locale];
}
