import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { Video, BookOpen, ArrowRight } from "lucide-react";
import { requireRole } from "@/lib/permissions";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { TriangleField } from "@/components/brand/triangles";
import { BandDiamond } from "@/components/brand/band-score";
import {
  COURSE_LEVELS,
  COURSE_TYPES,
} from "@/lib/validation/course";
import type {
  Course,
  Enrollment,
  Homework,
  LessonProgress,
  LiveSession,
} from "@/types/database";

export const metadata: Metadata = { title: "My dashboard" };

const labelOf = (
  list: readonly { value: string; label: string }[],
  value: string,
) => list.find((o) => o.value === value)?.label ?? value;

function ProgressRing({ percent }: { percent: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const offset = c - (percent / 100) * c;
  return (
    <svg viewBox="0 0 64 64" className="h-16 w-16">
      <circle
        cx="32"
        cy="32"
        r={r}
        fill="none"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="6"
      />
      <circle
        cx="32"
        cy="32"
        r={r}
        fill="none"
        stroke="#f49505"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform="rotate(-90 32 32)"
      />
      <text
        x="32"
        y="36"
        textAnchor="middle"
        className="fill-white text-[13px] font-bold"
      >
        {percent}%
      </text>
    </svg>
  );
}

export default async function StudentDashboard() {
  const { supabase, profile } = await requireRole("student");

  const { data: enrData } = await supabase
    .from("enrollments")
    .select("*")
    .eq("student_id", profile.id)
    .eq("status", "active")
    .order("enrolled_at", { ascending: false })
    .limit(1);
  const enrollment = ((enrData ?? []) as Enrollment[])[0];

  if (!enrollment) {
    return (
      <>
        <PageHeader
          title={`Salom, ${profile.full_name.split(/\s+/)[0]}`}
          description="Your IELTS journey starts here."
        />
        <EmptyState
          title="You're not enrolled yet"
          description="Once Almazz enrolls you in a cohort, your lessons, homework and feedback will appear here."
        />
      </>
    );
  }

  const today = format(new Date(), "yyyy-MM-dd");

  const [
    { data: courseData },
    { data: lessonCountData },
    { data: progressData },
    { data: sessionData },
    { data: homeworkData },
  ] = await Promise.all([
    supabase
      .from("courses")
      .select("*")
      .eq("id", enrollment.course_id)
      .maybeSingle(),
    supabase
      .from("lessons")
      .select("id")
      .eq("course_id", enrollment.course_id)
      .eq("is_published", true),
    supabase
      .from("lesson_progress")
      .select("*")
      .eq("student_id", profile.id)
      .eq("watched", true),
    supabase
      .from("live_sessions")
      .select("*")
      .eq("course_id", enrollment.course_id)
      .eq("status", "scheduled")
      .gte("scheduled_start", new Date().toISOString())
      .order("scheduled_start")
      .limit(1),
    supabase
      .from("homework")
      .select("*")
      .eq("course_id", enrollment.course_id)
      .eq("is_published", true)
      .eq("assigned_date", today)
      .order("created_at"),
  ]);

  const course = courseData as Course | null;
  const publishedLessonIds = new Set(
    ((lessonCountData ?? []) as { id: string }[]).map((l) => l.id),
  );
  const watched = ((progressData ?? []) as LessonProgress[]).filter((p) =>
    publishedLessonIds.has(p.lesson_id),
  ).length;
  const total = publishedLessonIds.size;
  const percent = total === 0 ? 0 : Math.round((watched / total) * 100);

  const nextSession = ((sessionData ?? []) as LiveSession[])[0];
  const todaysHomework = (homeworkData ?? []) as Homework[];

  return (
    <>
      <PageHeader
        title={`Salom, ${profile.full_name.split(/\s+/)[0]}`}
        description="Keep the rhythm — a little every day moves the band score."
      />

      {course ? (
        <Link
          href={`/courses/${course.id}`}
          className="group relative block overflow-hidden rounded-card bg-brand-900 p-6 shadow-card-lg transition-transform duration-200 hover:-translate-y-0.5"
        >
          <TriangleField />
          <div className="relative flex flex-wrap items-center gap-5">
            <ProgressRing percent={percent} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-accent-400">
                {labelOf(COURSE_TYPES, course.course_type)} ·{" "}
                {labelOf(COURSE_LEVELS, course.level)}
              </p>
              <h2 className="mt-1 text-xl font-bold text-white">
                {course.title}
              </h2>
              <p className="mt-1 text-sm text-brand-200">
                {watched} of {total} lessons watched
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-field bg-white/10 px-3 py-2 text-sm font-medium text-white transition-colors group-hover:bg-white/20">
              Open course <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="animate-fade-up">
          <CardHeader>
            <CardTitle>Today&rsquo;s homework</CardTitle>
          </CardHeader>
          <CardContent>
            {todaysHomework.length === 0 ? (
              <p className="text-sm text-ink-faint">
                Nothing assigned for today — review yesterday&rsquo;s lesson or
                rest well.
              </p>
            ) : (
              <>
                <ul className="space-y-3">
                  {todaysHomework.map((hw) => (
                    <li key={hw.id}>
                      <Link
                        href={`/courses/${hw.course_id}/homework/${hw.id}`}
                        className="flex items-center gap-3 rounded-field border border-line px-3 py-2.5 transition-colors hover:border-brand-200 hover:bg-brand-50/40"
                      >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-field bg-accent-50 text-accent-600">
                        <BookOpen className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">
                          {hw.title}
                        </p>
                        <p className="text-xs text-ink-faint">
                          {hw.due_at
                            ? `due ${format(new Date(hw.due_at), "EEE d MMM, HH:mm")}`
                            : "no deadline set"}
                        </p>
                      </div>
                      <Badge variant="brand" className="capitalize">
                        {hw.skill}
                      </Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-ink-faint">
                  Open a task to do it and submit right here on Almazz.
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="animate-fade-up" style={{ animationDelay: "60ms" }}>
            <CardHeader>
              <CardTitle>Next live session</CardTitle>
            </CardHeader>
            <CardContent>
              {nextSession ? (
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-field bg-brand-50 text-brand-600">
                    <Video className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">
                      {nextSession.title}
                    </p>
                    <p className="text-xs text-ink-faint">
                      {format(
                        new Date(nextSession.scheduled_start),
                        "EEEE d MMM · HH:mm",
                      )}
                    </p>
                    {nextSession.join_url ? (
                      <a
                        href={nextSession.join_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-block text-xs font-medium text-brand-600 hover:text-brand-700"
                      >
                        Open join link →
                      </a>
                    ) : null}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-ink-faint">
                  No live session scheduled yet.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="animate-fade-up" style={{ animationDelay: "120ms" }}>
            <CardHeader>
              <CardTitle>Latest feedback</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-ink-faint">
                  Writing and speaking feedback will appear here with band
                  scores once your teacher starts marking.
                </p>
                <BandDiamond value={null} tone="muted" size="md" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
