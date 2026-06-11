import type { Metadata } from "next";
import { AlmazzLogo } from "@/components/brand/logo";
import { ZigzagStrip, TriangleField } from "@/components/brand/triangles";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { LocaleSwitcher } from "@/components/app/locale-switcher";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string }>;
}) {
  const { next, reason } = await searchParams;
  const { locale, t } = await getI18n();

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">

      <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-700 p-12 lg:flex">
        <TriangleField />
        <AlmazzLogo variant="on-blue" className="relative w-48" />
        <div className="relative">
          <p className="max-w-md text-3xl font-bold leading-snug text-white">
            Bilim orqali porlash.
            <span className="mt-2 block text-lg font-medium text-brand-200">
              {t.auth.tagline}
            </span>
          </p>
        </div>
        <ZigzagStrip className="relative -mx-12 -mb-12 opacity-90" height={12} />
      </div>

      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm animate-fade-up">
          <div className="mb-8 flex items-start justify-between gap-4">
            <AlmazzLogo className="w-40 lg:hidden" />
            <LocaleSwitcher current={locale} className="ml-auto" />
          </div>
          <h1 className="text-2xl font-bold text-ink">{t.auth.welcomeBack}</h1>
          <p className="mb-6 mt-1 text-sm text-ink-soft">
            {t.auth.signInSubtitle}
          </p>
          {reason === "inactive" ? (
            <p className="mb-4 rounded-field border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {t.auth.inactiveNotice}
            </p>
          ) : null}
          <SignInForm next={next} />
        </div>
      </div>
    </div>
  );
}
