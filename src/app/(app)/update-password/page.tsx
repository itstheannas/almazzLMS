import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { UpdatePasswordForm } from "@/features/auth/components/update-password-form";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Update password" };

export default async function UpdatePasswordPage() {
  const { t } = await getI18n();
  return (
    <>
      <PageHeader
        title={t.auth.updateTitle}
        description={t.auth.updateSubtitle2}
      />
      <Card>
        <CardContent className="pt-5">
          <UpdatePasswordForm />
        </CardContent>
      </Card>
    </>
  );
}
