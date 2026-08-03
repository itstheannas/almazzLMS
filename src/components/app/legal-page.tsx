import Link from "next/link";
import { AlmazzLogo } from "@/components/brand/logo";
import { TriangleField, ZigzagStrip } from "@/components/brand/triangles";
import { LocaleSwitcher } from "@/components/app/locale-switcher";
import { getI18n } from "@/lib/i18n/server";
import { LEGAL_DOCS, LEGAL_UPDATED, type LegalSlug } from "@/lib/legal";

export async function LegalPage({ slug }: { slug: LegalSlug }) {
  const { locale, t } = await getI18n();
  const doc = LEGAL_DOCS[slug];
  const otherSlug: LegalSlug = slug === "terms" ? "privacy" : "terms";

  return (
    <div className="min-h-dvh bg-surface text-ink">
      <div className="relative overflow-hidden bg-brand-950">
        <TriangleField className="opacity-60" />
        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link href="/" aria-label={t.legal.homeLabel}>
            <AlmazzLogo className="h-9 w-auto" variant="on-blue" />
          </Link>
          <LocaleSwitcher current={locale} tone="dark" />
        </header>
        <div className="relative mx-auto max-w-3xl px-6 pb-16 pt-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-400">
            {t.legal.eyebrow}
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {doc.title}
          </h1>
          <p className="mt-3 text-sm text-brand-200">
            {t.legal.updated} {LEGAL_UPDATED}
          </p>
        </div>
      </div>

      <main className="mx-auto max-w-3xl px-6 pb-20 pt-12">
        <p className="rounded-card border border-line bg-white p-5 text-sm leading-relaxed text-ink-soft shadow-card">
          {doc.intro}
        </p>

        <p className="mt-4 text-xs leading-relaxed text-ink-soft">
          {t.legal.englishNote}
        </p>

        <div className="mt-10 space-y-9">
          {doc.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-lg font-semibold tracking-tight text-brand-800">
                {section.heading}
              </h2>
              <div className="mt-3 space-y-3">
                {section.paragraphs.map((paragraph, index) => (
                  <p key={index} className="text-sm leading-relaxed text-ink-soft">
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-14 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-6 text-sm">
          <Link href={`/${otherSlug}`} className="font-medium text-brand-600 hover:text-brand-700">
            {t.legal[otherSlug]}
          </Link>
          <Link href="/" className="text-ink-soft hover:text-ink">
            {t.errors.backHome}
          </Link>
        </div>
      </main>

      <ZigzagStrip height={10} />
    </div>
  );
}
