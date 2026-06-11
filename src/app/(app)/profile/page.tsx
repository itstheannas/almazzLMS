import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/permissions";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { profile } = await requireUser();

  return (
    <>
      <PageHeader
        title="Your profile"
        description="Keep your contact details current so teachers can reach you."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Personal details</CardTitle>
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
            <CardTitle>Security</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-ink-soft">
              Change the password you use to sign in to Almazz.
            </p>
            <Link
              href="/update-password"
              className={buttonVariants({ variant: "secondary", size: "md" }) + " mt-4"}
            >
              Change password
            </Link>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
