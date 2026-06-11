import type { Metadata } from "next";
import Link from "next/link";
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

const SKILLS = [
  {
    icon: Headphones,
    title: "Listening",
    body: "Timed, computer-delivered practice sections with instant scoring on objective tasks.",
  },
  {
    icon: BookOpen,
    title: "Reading",
    body: "Passage-based sets in real exam format — True/False/Not Given, gap fills and more.",
  },
  {
    icon: PenLine,
    title: "Writing",
    body: "Submit Task 1 and Task 2 online and get band scores across all four criteria, with inline comments.",
  },
  {
    icon: Mic,
    title: "Speaking",
    body: "Book one-to-one speaking slots with your teacher and receive structured feedback after each session.",
  },
] as const;

const STEPS = [
  {
    icon: UserRoundCheck,
    step: "01",
    title: "Join your cohort",
    body: "Accounts are created by the academy, so every classroom stays private. You sign in with the credentials your teacher gives you.",
  },
  {
    icon: CalendarCheck,
    step: "02",
    title: "Learn every day",
    body: "Recorded lessons, scheduled live classes and daily homework keep a steady rhythm from week one to exam day.",
  },
  {
    icon: MessageSquareText,
    step: "03",
    title: "Get real feedback",
    body: "Teachers mark your writing and speaking the way examiners do — criterion by criterion, band by band.",
  },
] as const;

const JOURNEY = [
  { value: "5.5", tone: "muted" as const, label: "Diagnostic" },
  { value: "6.5", tone: "outline" as const, label: "Mid-course" },
  { value: "7.0", tone: "brand" as const, label: "Mock exam" },
  { value: "7.5+", tone: "accent" as const, label: "Exam day" },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-surface text-ink">

      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <AlmazzLogo className="h-9 w-auto" />
        <Link href="/login" className={buttonVariants({ size: "md" })}>
          Sign in
        </Link>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-20 pt-10 sm:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="animate-fade-up">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-600">
              Almazz English Academy
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl">
              A clear system for your{" "}
              <span className="text-brand-600">IELTS result.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              Almazz LMS is the online home of our academy — lessons, live
              classes, daily homework and examiner-style feedback, organised so
              you always know what to do next.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className={buttonVariants({ size: "lg" })}
              >
                Sign in to your academy
              </Link>
              <a
                href="#how-it-works"
                className={cn(
                  buttonVariants({ variant: "secondary", size: "lg" }),
                )}
              >
                How it works
              </a>
            </div>
            <p className="mt-4 text-sm text-ink-faint">
              Student accounts are created by the academy — ask your teacher
              for access.
            </p>
          </div>

          <div className="relative animate-fade-in">
            <div className="relative overflow-hidden rounded-card bg-brand-900 p-8 shadow-card-lg sm:p-10">
              <TriangleField />
              <div className="relative flex flex-col items-center gap-8 py-4">
                <AlmazzIcon className="h-20 w-20" color="#ffffff" />
                <div>
                  <p className="text-center text-sm font-medium uppercase tracking-[0.3em] text-brand-200">
                    Four skills, one system
                  </p>
                  <div className="mt-6 flex items-end justify-center gap-5 sm:gap-7">
                    <BandDiamond value="L" tone="accent" label="Listening" />
                    <BandDiamond value="R" tone="accent" label="Reading" />
                    <BandDiamond value="W" tone="accent" label="Writing" />
                    <BandDiamond value="S" tone="accent" label="Speaking" />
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
              The full exam, covered
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              Practice every paper the way you’ll sit it
            </h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SKILLS.map(({ icon: Icon, title, body }) => (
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
            How it works
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
            Three steps from first class to exam day
          </h2>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, step, title, body }) => (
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
            The journey we coach
          </p>
          <h2 className="mx-auto mt-3 max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
            Every band step is tracked, marked and explained
          </h2>
          <div className="mx-auto mt-12 flex max-w-2xl items-start justify-between gap-2">
            {JOURNEY.map((stop, i) => (
              <div key={stop.label} className="flex flex-1 items-center">
                <BandDiamond
                  value={stop.value}
                  tone={stop.tone}
                  size="lg"
                  label={stop.label}
                  className="mx-auto"
                />
                {i < JOURNEY.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="mx-1 mt-[-22px] hidden h-px flex-1 bg-line sm:block"
                  />
                ) : null}
              </div>
            ))}
          </div>
          <p className="mx-auto mt-10 max-w-xl text-sm leading-relaxed text-ink-soft">
            From diagnostic to exam day, your scores live on your dashboard —
            so progress is something you can see, not something you have to
            guess.
          </p>
        </div>
      </section>

      <footer className="bg-brand-950">
        <ZigzagStrip height={10} />
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-6 py-12 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <AlmazzLogo className="h-8 w-auto" variant="on-blue" />
            <p className="mt-3 text-sm text-brand-200">
              Bilim orqali porlash — shine through knowledge.
            </p>
          </div>
          <p className="text-xs text-brand-300">
            © 2026 Almazz English Academy. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
