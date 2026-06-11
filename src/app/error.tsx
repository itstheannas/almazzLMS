"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { AlmazzIcon } from "@/components/brand/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface px-6">
      <div className="w-full max-w-md rounded-card border border-line bg-white p-8 text-center shadow-card-lg">
        <span className="mx-auto flex h-14 w-14 rotate-45 items-center justify-center rounded-[22%] bg-brand-50">
          <AlmazzIcon className="h-7 w-7 -rotate-45" color="#1860c6" />
        </span>
        <h1 className="mt-6 text-xl font-semibold tracking-tight text-ink">
          {t.errors.errorTitle}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          {t.errors.errorBody}
        </p>
        {error.digest ? (
          <p className="mt-3 text-xs text-ink-faint">
            {t.errors.reference} <span className="tabular-nums">{error.digest}</span>
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button onClick={reset}>
            <RotateCcw className="h-4 w-4" strokeWidth={2.2} />
            {t.errors.tryAgain}
          </Button>
          <Link href="/dashboard" className={buttonVariants({ variant: "secondary" })}>
            {t.errors.goDashboardShort}
          </Link>
        </div>
      </div>
    </div>
  );
}
