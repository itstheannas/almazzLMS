import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AlmazzLogo } from "@/components/brand/logo";
import { ResetRequestForm } from "@/features/auth/components/reset-request-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm animate-fade-up">
        <AlmazzLogo className="mb-8 w-40" />
        <h1 className="text-2xl font-bold text-ink">Reset your password</h1>
        <p className="mb-6 mt-1 text-sm text-ink-soft">
          Enter your account email and we&rsquo;ll send you a secure link.
        </p>
        <ResetRequestForm />
        <Link
          href="/login"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      </div>
    </div>
  );
}
