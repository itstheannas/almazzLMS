import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/permissions";
import { PaperImport } from "@/features/homework/components/paper-import";
import { tashkentToday } from "@/lib/datetime";
import { getI18n } from "@/lib/i18n/server";
import type { Course } from "@/types/database";

export const metadata: Metadata = { title: "Import a paper" };

export default async function ImportPaperPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, profile } = await requireUser();
  const { t } = await getI18n();
  if (profile.role !== "admin" && profile.role !== "teacher") {
    redirect(`/courses/${id}`);
  }

  const { data: courseData } = await supabase
    .from("courses")
    .select("id, title")
    .eq("id", id)
    .maybeSingle();
  const course = courseData as Pick<Course, "id" | "title"> | null;
  if (!course) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href={`/courses/${id}?tab=homework`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft transition-colors hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        {course.title}
      </Link>

      <div className="mb-6 mt-4">
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          {t.importer.pageTitle}
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-soft">
          {t.importer.pageSubtitle}
        </p>
      </div>

      <PaperImport courseId={course.id} defaultDate={tashkentToday()} />
    </div>
  );
}
