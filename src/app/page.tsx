import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { LocaleSwitcher } from "@/components/app/locale-switcher";
import {
  BookOpen,
  CalendarCheck,
  Headphones,
  MessageSquareText,
  Mic,
  PenLine,
  UserRoundCheck,
} from "lucide-react";
import { AlmazzIcon, AlmazzLogo } from "@/components/brand/logo";
import { TriangleField, ZigzagStrip } from "@/components/brand/triangles";
import { BandDiamond } from "@/components/brand/band-score";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Almazz LMS — the Almazz English Academy platform" },
  description:
    "The online home of Almazz English Academy: recorded lessons, live classes, daily homework and examiner-style IELTS feedback in one place.",
};

export default async function LandingPage() {
  const { locale, t } = await getI18n();
  const skills = [
    { icon: Headphones, title: t.labels.skills.listening, body: t.landing.skillListeningBody },
    { icon: BookOpen, title: t.labels.skills.reading, body: t.landing.skillReadingBody },
    { icon: PenLine, title: t.labels.skills.writing, body: t.landing.skillWritingBody },
    { icon: Mic, title: t.labels.skills.speaking, body: t.landing.skillSpeakingBody },
  ];
  const steps = [
    { icon: UserRoundCheck, step: "01", title: t.landing.step1Title, body: t.landing.step1Body },
    { icon: CalendarCheck, step: "02", title: t.landing.step2Title, body: t.landing.step2Body },
    { icon: MessageSquareText, step: "03", title: t.landing.step3Title, body: t.landing.step3Body },
  ];
  const journey = [
    { value: "5.5", tone: "muted" as const, label: t.landing.journeyStops.diagnostic },
    { value: "6.5", tone: "outline" as const, label: t.landing.journeyStops.midCourse },
    { value: "7.0", tone: "brand" as const, label: t.landing.journeyStops.mock },
    { value: "7.5+", tone: "accent" as const, label: t.landing.journeyStops.examDay },
  ];
  return (
    <div className="min-h-dvh bg-surface text-ink">

      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <AlmazzLogo className="h-9 w-auto" />
        <div className="flex items-center gap-3">
          <LocaleSwitcher current={locale} />
          <Link href="/login" className={buttonVariants({ size: "md" })}>
            {t.common.signIn}
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-20 pt-10 sm:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="animate-fade-up">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-600">
              {t.landing.academy}
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl">
              {t.landing.heroTitleStart}{" "}
              <span className="text-brand-600">{t.landing.heroTitleAccent}</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              {t.landing.heroBody}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className={buttonVariants({ size: "lg" })}
              >
                {t.landing.ctaPrimary}
              </Link>
              <a
                href="#how-it-works"
                className={cn(
                  buttonVariants({ variant: "secondary", size: "lg" }),
                )}
              >
                {t.landing.ctaSecondary}
              </a>
            </div>
            <p className="mt-4 text-sm text-ink-faint">
              {t.landing.accountsNote}
            </p>
          </div>

          <div className="relative animate-fade-in">
            <div className="relative overflow-hidden rounded-card bg-brand-900 p-8 shadow-card-lg sm:p-10">
              <TriangleField />
              <div className="relative flex flex-col items-center gap-8 py-4">
                <AlmazzIcon className="h-20 w-20" color="#ffffff" />
                <div>
                  <p className="text-center text-sm font-medium uppercase tracking-[0.3em] text-brand-200">
                    {t.landing.fourSkills}
                  </p>
                  <div className="mt-6 flex items-end justify-center gap-5 sm:gap-7">
                    <BandDiamond value="L" tone="accent" label={t.labels.skills.listening} />
                    <BandDiamond value="R" tone="accent" label={t.labels.skills.reading} />
                    <BandDiamond value="W" tone="accent" label={t.labels.skills.writing} />
                    <BandDiamond value="S" tone="accent" label={t.labels.skills.speaking} />
                  </div>
                </div>
              </div>
              <ZigzagStrip
                className="absolute inset-x-0 bottom-0"
                height={10}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-600">
              {t.landing.skillsKicker}
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              {t.landing.skillsTitle}
            </h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {skills.map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="group relative overflow-hidden rounded-card border border-line bg-white p-6 shadow-card transition-shadow hover:shadow-card-lg"
              >
                <span className="flex h-11 w-11 rotate-45 items-center justify-center rounded-[22%] bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                  <Icon className="h-5 w-5 -rotate-45" strokeWidth={2.1} />
                </span>
                <h3 className="mt-5 text-base font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-600">
            {t.landing.howKicker}
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
            {t.landing.howTitle}
          </h2>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map(({ icon: Icon, step, title, body }) => (
            <div
              key={step}
              className="relative rounded-card border border-line bg-white p-6 shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-field bg-accent-50 text-accent-600">
                  <Icon className="h-5 w-5" strokeWidth={2.1} />
                </span>
                <span className="text-3xl font-semibold tracking-tight text-brand-100">
                  {step}
                </span>
              </div>
              <h3 className="mt-5 text-base font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-6 py-16 text-center sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-600">
            {t.landing.journeyKicker}
          </p>
          <h2 className="mx-auto mt-3 max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
            {t.landing.journeyTitle}
          </h2>
          <div className="mx-auto mt-12 flex max-w-2xl items-start justify-between gap-2">
            {journey.map((stop, i) => (
              <div key={stop.label} className="flex flex-1 items-center">
                <BandDiamond
                  value={stop.value}
                  tone={stop.tone}
                  size="lg"
                  label={stop.label}
                  className="mx-auto"
                />
                {i < journey.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="mx-1 mt-[-22px] hidden h-px flex-1 bg-line sm:block"
                  />
                ) : null}
              </div>
            ))}
          </div>
          <p className="mx-auto mt-10 max-w-xl text-sm leading-relaxed text-ink-soft">
            {t.landing.journeyBody}
          </p>
        </div>
      </section>

      <footer className="bg-brand-950">
        <ZigzagStrip height={10} />
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-6 py-12 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <AlmazzLogo className="h-8 w-auto" variant="on-blue" />
            <p className="mt-3 text-sm text-brand-200">
              {t.landing.footerTagline}
            </p>
          </div>
          <div className="flex flex-col items-center gap-3 sm:items-end">
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-brand-200">
              <Link href="/terms" className="transition-colors hover:text-white">
                {t.legal.terms}
              </Link>
              <Link href="/privacy" className="transition-colors hover:text-white">
                {t.legal.privacy}
              </Link>
            </div>
            <div className="text-xs text-brand-300">
              <p>{t.landing.footerRights}</p>
              <p className="mt-1">{t.landing.footerParent}</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
