import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { UpdatePasswordForm } from "@/features/auth/components/update-password-form";

export const metadata: Metadata = { title: "Update password" };

export default function UpdatePasswordPage() {
  return (
    <>
      <PageHeader
        title="Set a new password"
        description="Choose a password you haven't used elsewhere."
      />
      <Card>
        <CardContent className="pt-5">
          <UpdatePasswordForm />
        </CardContent>
      </Card>
    </>
  );
}
