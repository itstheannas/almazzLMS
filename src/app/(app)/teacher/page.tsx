import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { GraduationCap, Users, Video, ArrowRight } from "lucide-react";
import { requireRole } from "@/lib/permissions";
import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import type { Course, CourseTeacher, LiveSession } from "@/types/database";

export const metadata: Metadata = { title: "Teacher" };

export default async function TeacherDashboard() {
  const { supabase, profile } = await requireRole("teacher", "admin");

  const { data: ctData } = await supabase
    .from("course_teachers")
    .select("*")
    .eq("teacher_id", profile.id);
  const assignments = (ctData ?? []) as CourseTeacher[];
  const courseIds = assignments.map((a) => a.course_id);

  let courses: Course[] = [];
  let students = 0;
  let sessions: LiveSession[] = [];

  if (courseIds.length > 0) {
    const weekAhead = new Date();
    weekAhead.setDate(weekAhead.getDate() + 7);

    const [{ data: courseData }, { count }, { data: sessionData }] =
      await Promise.all([
        supabase
          .from("courses")
          .select("*")
          .in("id", courseIds)
          .order("created_at", { ascending: false }),
        supabase
          .from("enrollments")
          .select("id", { count: "exact", head: true })
          .in("course_id", courseIds)
          .eq("status", "active"),
        supabase
          .from("live_sessions")
          .select("*")
          .in("course_id", courseIds)
          .eq("status", "scheduled")
          .gte("scheduled_start", new Date().toISOString())
          .lte("scheduled_start", weekAhead.toISOString())
          .order("scheduled_start")
          .limit(5),
      ]);

    courses = (courseData ?? []) as Course[];
    students = count ?? 0;
    sessions = (sessionData ?? []) as LiveSession[];
  }

  const courseTitle = (id: string) =>
    courses.find((c) => c.id === id)?.title ?? "Course";
  const firstName = profile.full_name.split(/\s+/)[0];

  return (
    <>
      <PageHeader
        title={`Salom, ${firstName}`}
        description="Your courses and what's coming up."
      />

      {assignments.length === 0 ? (
        <EmptyState
          title="No courses assigned yet"
          description="Once the administrator assigns you to a course, it will appear here with your students and schedule."
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="My courses"
              value={courses.length}
              icon={GraduationCap}
            />
            <StatCard
              label="Active students"
              value={students}
              icon={Users}
              tone="accent"
            />
            <StatCard
              label="Live sessions · 7 days"
              value={sessions.length}
              icon={Video}
            />
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <Card className="animate-fade-up">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>My courses</CardTitle>
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
                >
                  All <ArrowRight className="h-3 w-3" />
                </Link>
              </CardHeader>
              <CardContent>
                <ul className="divide-y divide-line">
                  {courses.map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`/courses/${c.id}`}
                        className="flex items-center gap-3 py-3 transition-colors hover:bg-brand-50/50"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink">
                            {c.title}
                          </p>
                          <p className="text-xs text-ink-faint">
                            starts {c.start_date}
                          </p>
                        </div>
                        <Badge
                          variant={
                            c.status === "active"
                              ? "success"
                              : c.status === "draft"
                                ? "warning"
                                : "neutral"
                          }
                          className="capitalize"
                        >
                          {c.status}
                        </Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="animate-fade-up" style={{ animationDelay: "60ms" }}>
              <CardHeader>
                <CardTitle>Upcoming live sessions</CardTitle>
              </CardHeader>
              <CardContent>
                {sessions.length === 0 ? (
                  <p className="text-sm text-ink-faint">
                    Nothing scheduled in the next 7 days.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {sessions.map((s) => (
                      <li key={s.id} className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-field bg-brand-50 text-brand-600">
                          <Video className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink">
                            {s.title}
                          </p>
                          <p className="text-xs text-ink-faint">
                            {courseTitle(s.course_id)} ·{" "}
                            {format(
                              new Date(s.scheduled_start),
                              "EEE d MMM, HH:mm",
                            )}
                          </p>
                        </div>
                        {s.join_url ? (
                          <a
                            href={s.join_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-medium text-brand-600 hover:text-brand-700"
                          >
                            Join
                          </a>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
