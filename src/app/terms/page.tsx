import type { Metadata } from "next";
import { LegalPage } from "@/components/app/legal-page";
import { TERMS } from "@/lib/legal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: TERMS.title,
  description: TERMS.intro,
};

export default function TermsPage() {
  return <LegalPage slug="terms" />;
}
