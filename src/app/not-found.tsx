import type { Metadata } from "next";
import Link from "next/link";
import { AlmazzLogo } from "@/components/brand/logo";
import { TriangleField, ZigzagStrip } from "@/components/brand/triangles";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-brand-950 text-white">
      <TriangleField className="opacity-60" />
      <header className="relative mx-auto w-full max-w-6xl px-6 py-6">
        <Link href="/" aria-label="Almazz home">
          <AlmazzLogo className="h-8 w-auto" variant="on-blue" />
        </Link>
      </header>
      <main className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <span className="flex h-28 w-28 rotate-45 items-center justify-center rounded-[22%] border-2 border-accent-500/80 bg-white/5 shadow-card-lg">
          <span className="-rotate-45 text-3xl font-semibold tabular-nums text-accent-400">
            404
          </span>
        </span>
        <h1 className="mt-10 text-3xl font-semibold tracking-tight sm:text-4xl">
          This page is off the syllabus
        </h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-brand-200">
          The link may be old, mistyped, or pointing at something that hasn’t
          been published yet.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/dashboard" className={buttonVariants({ variant: "accent", size: "lg" })}>
            Go to my dashboard
          </Link>
          <Link
            href="/"
            className="inline-flex h-12 items-center justify-center rounded-field border border-white/25 px-6 text-base font-medium text-white transition-colors hover:bg-white/10"
          >
            Back to the homepage
          </Link>
        </div>
      </main>
      <ZigzagStrip className="relative" height={10} />
    </div>
  );
}
