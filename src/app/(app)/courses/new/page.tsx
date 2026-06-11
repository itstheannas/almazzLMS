import type { Metadata } from "next";
import { requireRole } from "@/lib/permissions";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { CreateCourseForm } from "@/features/courses/components/create-course-form";
import { getI18n } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "New course" };

export default async function NewCoursePage() {
  await requireRole("admin");
  const { t } = await getI18n();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={t.courses.createTitle}
        description={t.courses.createSubtitle}
      />
      <Card>
        <CardContent className="pt-5">
          <CreateCourseForm />
        </CardContent>
      </Card>
    </div>
  );
}
