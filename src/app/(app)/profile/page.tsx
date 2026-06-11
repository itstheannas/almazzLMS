import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/permissions";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { buttonVariants } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { profile } = await requireUser();
  const { t } = await getI18n();

  return (
    <>
      <PageHeader
        title={t.profile.title}
        description={t.profile.subtitle}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t.profile.personalDetails}</CardTitle>
          </CardHeader>
          <CardContent>
            <ProfileForm
              fullName={profile.full_name}
              phone={profile.phone}
              email={profile.email}
            />
          </CardContent>
        </Card>

        <Card className="self-start">
          <CardHeader>
            <CardTitle>{t.profile.security}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-ink-soft">
              {t.profile.securityBody}
            </p>
            <Link
              href="/update-password"
              className={buttonVariants({ variant: "secondary", size: "md" }) + " mt-4"}
            >
              {t.profile.changePassword}
            </Link>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
