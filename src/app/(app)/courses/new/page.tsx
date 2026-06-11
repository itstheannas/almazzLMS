import type { Metadata } from "next";
import { requireRole } from "@/lib/permissions";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { CreateCourseForm } from "@/features/courses/components/create-course-form";

export const metadata: Metadata = { title: "New course" };

export default async function NewCoursePage() {
  await requireRole("admin");

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Create a course"
        description="Set the cohort basics now — lessons, homework and sessions come after."
      />
      <Card>
        <CardContent className="pt-5">
          <CreateCourseForm />
        </CardContent>
      </Card>
    </div>
  );
}
