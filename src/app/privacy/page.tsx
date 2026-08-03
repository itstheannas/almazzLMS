import type { Metadata } from "next";
import { LegalPage } from "@/components/app/legal-page";
import { PRIVACY } from "@/lib/legal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: PRIVACY.title,
  description: PRIVACY.intro,
};

export default function PrivacyPage() {
  return <LegalPage slug="privacy" />;
}
