import { setLocaleAction } from "@/lib/i18n/actions";
import { LOCALES, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const SHORT: Record<Locale, string> = { uz: "UZ", en: "EN", ru: "RU" };

export function LocaleSwitcher({
  current,
  tone = "light",
  className,
}: {
  current: Locale;
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <form
      action={setLocaleAction}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full p-0.5",
        tone === "dark" ? "bg-white/10" : "border border-line bg-white",
        className,
      )}
    >
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="submit"
          name="locale"
          value={locale}
          aria-pressed={locale === current}
          className={cn(
            "rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide transition-colors",
            locale === current
              ? tone === "dark"
                ? "bg-accent-500 text-white"
                : "bg-brand-600 text-white"
              : tone === "dark"
                ? "text-brand-200 hover:text-white"
                : "text-ink-faint hover:text-brand-700",
          )}
        >
          {SHORT[locale]}
        </button>
      ))}
    </form>
  );
}
