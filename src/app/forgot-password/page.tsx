import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AlmazzLogo } from "@/components/brand/logo";
import { ResetRequestForm } from "@/features/auth/components/reset-request-form";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Reset password" };

export default async function ForgotPasswordPage() {
  const { t } = await getI18n();
  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm animate-fade-up">
        <AlmazzLogo className="mb-8 w-40" />
        <h1 className="text-2xl font-bold text-ink">{t.auth.resetTitle}</h1>
        <p className="mb-6 mt-1 text-sm text-ink-soft">
          {t.auth.forgotSubtitle}
        </p>
        <ResetRequestForm />
        <Link
          href="/login"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" /> {t.auth.backToSignIn}
        </Link>
      </div>
    </div>
  );
}
