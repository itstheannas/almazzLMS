import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  ExternalLink,
  Link2,
  Lock,
  Pencil,
  Send,
  VideoOff,
} from "lucide-react";
import { requireUser } from "@/lib/permissions";
import { resolveLessonEmbed } from "@/lib/embeds";
import { formatDayTime, isFutureIso } from "@/lib/datetime";
import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import { TriangleField } from "@/components/brand/triangles";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { SkillChip } from "@/features/lessons/components/skill-chip";
import { WatchToggle } from "@/features/lessons/components/watch-toggle";
import { LessonEditForm } from "@/features/lessons/components/lesson-forms";
import { cn } from "@/lib/utils";
import type { Lesson, Module } from "@/types/database";

export const metadata: Metadata = { title: "Lesson" };

function orderLessons(lessons: Lesson[], modules: Module[]): Lesson[] {
  const moduleRank = new Map(modules.map((m, i) => [m.id, i]));
  return [...lessons].sort((a, b) => {
    const ra = a.module_id ? (moduleRank.get(a.module_id) ?? 999) : 1000;
    const rb = b.module_id ? (moduleRank.get(b.module_id) ?? 999) : 1000;
    if (ra !== rb) return ra - rb;
    return a.order_index - b.order_index;
  });
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ id: string; lessonId: string }>;
}) {
  const { id: courseId, lessonId } = await params;
  const { supabase, profile, user } = await requireUser();
  const { locale, t } = await getI18n();
  const isStaff = profile.role === "admin" || profile.role === "teacher";

  const { data: lessonData } = await supabase
    .from("lessons")
    .select("*")
    .eq("id", lessonId)
    .eq("course_id", courseId)
    .maybeSingle();
  const lesson = lessonData as Lesson | null;
  if (!lesson) notFound();

  const [{ data: courseData }, { data: moduleData }, { data: siblingData }] =
    await Promise.all([
      supabase
        .from("courses")
        .select("id, title")
        .eq("id", courseId)
        .maybeSingle(),
      supabase
        .from("modules")
        .select("*")
        .eq("course_id", courseId)
        .order("order_index"),
      supabase
        .from("lessons")
        .select("*")
        .eq("course_id", courseId)
        .order("order_index"),
    ]);
  const course = courseData as { id: string; title: string } | null;
  if (!course) notFound();
  const modules = (moduleData ?? []) as Module[];

  const ordered = orderLessons((siblingData ?? []) as Lesson[], modules);
  const position = ordered.findIndex((l) => l.id === lesson.id);
  const previous = position > 0 ? ordered[position - 1] : null;
  const next =
    position >= 0 && position < ordered.length - 1
      ? ordered[position + 1]
      : null;

  let watched = false;
  if (profile.role === "student") {
    const { data: progress } = await supabase
      .from("lesson_progress")
      .select("watched")
      .eq("lesson_id", lesson.id)
      .eq("student_id", user.id)
      .maybeSingle();
    watched = Boolean(progress?.watched);
  }

  const embed = resolveLessonEmbed(lesson.content_type, lesson.recording_url);
  const moduleOf = modules.find((m) => m.id === lesson.module_id);
  const dripPending = isFutureIso(lesson.available_from);

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href={`/courses/${courseId}?tab=lessons`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft transition-colors hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        {course.title}
      </Link>

      {isStaff && !lesson.is_published ? (
        <Alert tone="info" className="mt-4">
          {t.lessons.player.draftNotice}
        </Alert>
      ) : null}
      {isStaff && dripPending ? (
        <Alert tone="info" className="mt-4">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" />
            {fill(t.lessons.player.unlocksNotice, {
              when: formatDayTime(lesson.available_from!, locale),
            })}
          </span>
        </Alert>
      ) : null}

      <div className="relative mt-4 animate-fade-in overflow-hidden rounded-card bg-brand-950 shadow-card-lg">
        {embed.kind === "iframe" ? (
          <div className="aspect-video">
            <iframe
              src={embed.src}
              title={lesson.title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        ) : (
          <div className="relative flex aspect-video flex-col items-center justify-center gap-5 p-8 text-center">
            <TriangleField className="opacity-50" />
            <span className="relative flex h-16 w-16 rotate-45 items-center justify-center rounded-[26%] border-2 border-accent-500/70 bg-white/5">
              {embed.kind === "link" ? (
                lesson.content_type === "telegram" ? (
                  <Send className="h-7 w-7 -rotate-45 text-accent-400" />
                ) : (
                  <Link2 className="h-7 w-7 -rotate-45 text-accent-400" />
                )
              ) : (
                <VideoOff className="h-7 w-7 -rotate-45 text-accent-400" />
              )}
            </span>
            {embed.kind === "link" ? (
              <>
                <p className="relative max-w-sm text-sm leading-relaxed text-brand-200">
                  {fill(t.lessons.player.livesOn, {
                    platform:
                      t.labels.lessonSources[
                        lesson.content_type as keyof typeof t.labels.lessonSources
                      ] ?? lesson.content_type,
                  })}
                </p>
                <a
                  href={embed.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    buttonVariants({ variant: "accent", size: "lg" }),
                    "relative",
                  )}
                >
                  <ExternalLink className="h-4 w-4" />
                  {t.lessons.player.openLesson}
                </a>
              </>
            ) : (
              <p className="relative max-w-sm text-sm leading-relaxed text-brand-200">
                {isStaff
                  ? t.lessons.player.noVideoStaff
                  : t.lessons.player.noVideoStudent}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <SkillChip skill={lesson.skill} />
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {lesson.title}
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ink-faint">
              <Badge variant="brand">
                {t.labels.skills[lesson.skill as keyof typeof t.labels.skills] ??
                  lesson.skill}
              </Badge>
              {moduleOf ? <span>{moduleOf.title}</span> : null}
              {lesson.duration_minutes ? (
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="h-3 w-3" />
                  {fill(t.lessons.minutes, { n: lesson.duration_minutes })}
                </span>
              ) : null}
            </p>
          </div>
        </div>
        {profile.role === "student" ? (
          <WatchToggle
            lessonId={lesson.id}
            courseId={courseId}
            watched={watched}
          />
        ) : null}
      </div>

      {lesson.description ? (
        <div className="mt-5 rounded-card border border-line bg-white p-5 shadow-card">
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink-soft">
            {lesson.description}
          </p>
        </div>
      ) : null}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {previous ? (
          <Link
            href={`/courses/${courseId}/lessons/${previous.id}`}
            className="group flex items-center gap-3 rounded-card border border-line bg-white p-4 shadow-card transition-all hover:border-brand-200 hover:shadow-card-lg"
          >
            <ArrowLeft className="h-4 w-4 shrink-0 text-ink-faint transition-transform group-hover:-translate-x-0.5 group-hover:text-brand-600" />
            <span className="min-w-0">
              <span className="block text-[11px] font-medium uppercase tracking-wide text-ink-faint">
                {t.lessons.player.previous}
              </span>
              <span className="block truncate text-sm font-medium text-ink">
                {previous.title}
              </span>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            href={`/courses/${courseId}/lessons/${next.id}`}
            className="group flex items-center justify-end gap-3 rounded-card border border-line bg-white p-4 text-right shadow-card transition-all hover:border-brand-200 hover:shadow-card-lg sm:col-start-2"
          >
            <span className="min-w-0">
              <span className="block text-[11px] font-medium uppercase tracking-wide text-accent-600">
                {t.lessons.player.upNext}
              </span>
              <span className="block truncate text-sm font-medium text-ink">
                {next.title}
              </span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-accent-500 transition-transform group-hover:translate-x-0.5" />
          </Link>
        ) : null}
      </div>

      {isStaff ? (
        <details className="mt-8 rounded-card border border-dashed border-brand-200 bg-brand-50/40 open:border-solid open:bg-white">
          <summary className="flex cursor-pointer select-none items-center gap-2 px-4 py-3 text-sm font-medium text-brand-700 [&::-webkit-details-marker]:hidden">
            <Pencil className="h-4 w-4" />
            {t.lessons.player.editLesson}
          </summary>
          <div className="border-t border-line p-4">
            <LessonEditForm lesson={lesson} modules={modules} />
          </div>
        </details>
      ) : null}
    </div>
  );
}
