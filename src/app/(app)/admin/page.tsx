import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import {
  GraduationCap,
  Users,
  UserCheck,
  Video,
  Plus,
  ArrowRight,
} from "lucide-react";
import { requireRole } from "@/lib/permissions";
import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { Course, LiveSession } from "@/types/database";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminDashboard() {
  const { supabase, profile } = await requireRole("admin");

  const weekAhead = new Date();
  weekAhead.setDate(weekAhead.getDate() + 7);

  const [
    { count: activeCourses },
    { count: students },
    { count: teachers },
    { data: sessionData },
    { data: recentData },
  ] = await Promise.all([
    supabase
      .from("courses")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "student")
      .eq("status", "active"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "teacher")
      .eq("status", "active"),
    supabase
      .from("live_sessions")
      .select("*")
      .eq("status", "scheduled")
      .gte("scheduled_start", new Date().toISOString())
      .lte("scheduled_start", weekAhead.toISOString())
      .order("scheduled_start")
      .limit(5),
    supabase
      .from("courses")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(4),
  ]);

  const sessions = (sessionData ?? []) as LiveSession[];
  const recent = (recentData ?? []) as Course[];

  const courseIds = [...new Set(sessions.map((s) => s.course_id))];
  let sessionCourses: Pick<Course, "id" | "title">[] = [];
  if (courseIds.length > 0) {
    const { data } = await supabase
      .from("courses")
      .select("id, title")
      .in("id", courseIds);
    sessionCourses = (data ?? []) as Pick<Course, "id" | "title">[];
  }
  const courseTitle = (id: string) =>
    sessionCourses.find((c) => c.id === id)?.title ?? "Course";

  const firstName = profile.full_name.split(/\s+/)[0];

  return (
    <>
      <PageHeader
        title={`Salom, ${firstName}`}
        description="Here's the academy at a glance."
        actions={
          <Link href="/courses/new" className={buttonVariants({})}>
            <Plus className="h-4 w-4" /> New course
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active courses"
          value={activeCourses ?? 0}
          icon={GraduationCap}
        />
        <StatCard
          label="Active students"
          value={students ?? 0}
          icon={Users}
          tone="accent"
        />
        <StatCard label="Teachers" value={teachers ?? 0} icon={UserCheck} />
        <StatCard
          label="Live sessions · 7 days"
          value={sessions.length}
          icon={Video}
          tone="accent"
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="animate-fade-up">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent courses</CardTitle>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              All courses <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <EmptyState
                title="No courses yet"
                description="Create the first cohort to get the academy running."
                action={
                  <Link href="/courses/new" className={buttonVariants({ size: "sm" })}>
                    <Plus className="h-4 w-4" /> Create course
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-line">
                {recent.map((c) => (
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
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="animate-fade-up" style={{ animationDelay: "60ms" }}>
            <CardHeader>
              <CardTitle>This week&rsquo;s live sessions</CardTitle>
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
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {s.title}
                        </p>
                        <p className="text-xs text-ink-faint">
                          {courseTitle(s.course_id)} ·{" "}
                          {format(new Date(s.scheduled_start), "EEE d MMM, HH:mm")}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="animate-fade-up" style={{ animationDelay: "120ms" }}>
            <CardHeader>
              <CardTitle>Quick actions</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Link
                href="/admin/people"
                className={buttonVariants({ variant: "secondary" })}
              >
                <Users className="h-4 w-4" /> Create accounts
              </Link>
              <Link
                href="/courses"
                className={buttonVariants({ variant: "secondary" })}
              >
                <GraduationCap className="h-4 w-4" /> Manage courses
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
