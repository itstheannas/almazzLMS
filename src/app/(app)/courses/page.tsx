import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/permissions";
import { PageHeader } from "@/components/app/page-header";
import { CourseCard } from "@/features/courses/components/course-card";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";
import type { Course } from "@/types/database";

export const metadata: Metadata = { title: "Courses" };

const FILTERS = ["all", "active", "draft", "archived"] as const;
type StatusFilter = (typeof FILTERS)[number];

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { supabase, profile } = await requireUser();
  const { t } = await getI18n();
  const isStaff = profile.role === "admin" || profile.role === "teacher";

  const params = await searchParams;
  const filter: StatusFilter = FILTERS.includes(params.status as StatusFilter)
    ? (params.status as StatusFilter)
    : "all";

  const { data } = await supabase
    .from("courses")
    .select("*")
    .order("created_at", { ascending: false });
  const allCourses = (data ?? []) as Course[];
  const counts = {
    all: allCourses.length,
    active: allCourses.filter((c) => c.status === "active").length,
    draft: allCourses.filter((c) => c.status === "draft").length,
    archived: allCourses.filter((c) => c.status === "archived").length,
  };
  const courses =
    !isStaff || filter === "all"
      ? allCourses
      : allCourses.filter((c) => c.status === filter);
  const filterLabels: Record<StatusFilter, string> = {
    all: t.courses.filterAll,
    active: t.courses.statuses.active,
    draft: t.courses.statuses.draft,
    archived: t.courses.statuses.archived,
  };

  const heading =
    profile.role === "admin"
      ? t.courses.listTitleAll
      : profile.role === "teacher"
        ? t.courses.listTitleMy
        : t.courses.listTitleSingle;

  return (
    <>
      <PageHeader
        title={heading}
        description={
          profile.role === "student"
            ? t.courses.listSubtitleStudent
            : t.courses.listSubtitleStaff
        }
        actions={
          profile.role === "admin" ? (
            <Link href="/courses/new" className={buttonVariants({})}>
              <Plus className="h-4 w-4" /> {t.courses.newCourse}
            </Link>
          ) : undefined
        }
      />

      {isStaff && allCourses.length > 0 ? (
        <div className="mb-6 flex flex-wrap gap-2">
          {FILTERS.map((value) => (
            <Link
              key={value}
              href={value === "all" ? "/courses" : `/courses?status=${value}`}
              className={cn(
                "rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors",
                filter === value
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-line bg-white text-ink-soft hover:border-brand-300 hover:text-brand-700",
              )}
            >
              {filterLabels[value]}
              <span
                className={cn(
                  "ml-1.5 tabular-nums",
                  filter === value ? "text-brand-200" : "text-ink-faint",
                )}
              >
                {counts[value]}
              </span>
            </Link>
          ))}
        </div>
      ) : null}

      {courses.length === 0 ? (
        <EmptyState
          title={t.courses.noCourses}
          description={
            profile.role === "admin"
              ? t.courses.noCoursesAdmin
              : profile.role === "teacher"
                ? t.courses.noCoursesTeacher
                : t.courses.noCoursesStudent
          }
          action={
            profile.role === "admin" ? (
              <Link href="/courses/new" className={buttonVariants({})}>
                <Plus className="h-4 w-4" /> {t.courses.createCta}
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
