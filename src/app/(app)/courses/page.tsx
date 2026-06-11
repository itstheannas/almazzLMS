import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/permissions";
import { PageHeader } from "@/components/app/page-header";
import { CourseCard } from "@/features/courses/components/course-card";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonVariants } from "@/components/ui/button";
import type { Course } from "@/types/database";

export const metadata: Metadata = { title: "Courses" };

export default async function CoursesPage() {
  const { supabase, profile } = await requireUser();

  const { data } = await supabase
    .from("courses")
    .select("*")
    .order("created_at", { ascending: false });
  const courses = (data ?? []) as Course[];

  const heading =
    profile.role === "admin"
      ? "All courses"
      : profile.role === "teacher"
        ? "My courses"
        : "My course";

  return (
    <>
      <PageHeader
        title={heading}
        description={
          profile.role === "student"
            ? "Everything for your cohort lives inside the course."
            : "Cohorts, schedules and the people inside them."
        }
        actions={
          profile.role === "admin" ? (
            <Link href="/courses/new" className={buttonVariants({})}>
              <Plus className="h-4 w-4" /> New course
            </Link>
          ) : undefined
        }
      />

      {courses.length === 0 ? (
        <EmptyState
          title="No courses yet"
          description={
            profile.role === "admin"
              ? "Create the first cohort to start enrolling students."
              : profile.role === "teacher"
                ? "You haven't been assigned to a course yet. Ask the administrator."
                : "You're not enrolled yet. Contact Almazz to join a cohort."
          }
          action={
            profile.role === "admin" ? (
              <Link href="/courses/new" className={buttonVariants({})}>
                <Plus className="h-4 w-4" /> Create course
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((c, i) => (
            <div
              key={c.id}
              className="animate-fade-up"
              style={{ animationDelay: `${Math.min(i, 6) * 50}ms` }}
            >
              <CourseCard course={c} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
