import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { CalendarDays, Video, UserMinus } from "lucide-react";
import { requireUser } from "@/lib/permissions";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  AssignTeacherForm,
  EnrollStudentForm,
} from "@/features/courses/components/membership-forms";
import {
  removeTeacherAction,
  setCourseStatusAction,
  setEnrollmentStatusAction,
} from "@/features/courses/actions";
import {
  COURSE_LEVELS,
  COURSE_LANGUAGES,
  COURSE_TYPES,
} from "@/lib/validation/course";
import { ContentTab } from "@/features/lessons/components/content-tab";
import { HomeworkTab } from "@/features/homework/components/homework-tab";
import { SessionsTab } from "@/features/sessions/components/sessions-tab";
import { AnnouncementsTab } from "@/features/announcements/components/announcements-tab";
import { cn } from "@/lib/utils";
import type {
  Course,
  CourseTeacher,
  Enrollment,
  LiveSession,
  Profile,
} from "@/types/database";

export const metadata: Metadata = { title: "Course" };

const labelOf = (
  list: readonly { value: string; label: string }[],
  value: string,
) => list.find((o) => o.value === value)?.label ?? value;

type Tab =
  | "overview"
  | "lessons"
  | "homework"
  | "sessions"
  | "announcements"
  | "teachers"
  | "students";

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab: rawTab } = await searchParams;
  const { supabase, profile } = await requireUser();

  const { data: courseData } = await supabase
    .from("courses")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  const course = courseData as Course | null;
  if (!course) notFound();

  const isStaff = profile.role === "admin" || profile.role === "teacher";
  const isAdmin = profile.role === "admin";

  const allowedTabs: Tab[] = isStaff
    ? ["overview", "lessons", "homework", "sessions", "announcements", "teachers", "students"]
    : ["overview", "lessons", "homework", "sessions", "announcements", "teachers"];
  const tab: Tab = allowedTabs.includes(rawTab as Tab)
    ? (rawTab as Tab)
    : "overview";

  const { data: ctData } = await supabase
    .from("course_teachers")
    .select("*")
    .eq("course_id", id)
    .order("is_primary", { ascending: false });
  const courseTeachers = (ctData ?? []) as CourseTeacher[];

  const teacherIds = courseTeachers.map((t) => t.teacher_id);
  let teacherProfiles: Profile[] = [];
  if (teacherIds.length > 0) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .in("id", teacherIds);
    teacherProfiles = (data ?? []) as Profile[];
  }
  const teacherName = (tid: string) =>
    teacherProfiles.find((p) => p.id === tid);

  let upcoming: LiveSession[] = [];
  let publishedLessons = 0;
  if (tab === "overview") {
    const [{ data: sessions }, { count }] = await Promise.all([
      supabase
        .from("live_sessions")
        .select("*")
        .eq("course_id", id)
        .eq("status", "scheduled")
        .gte("scheduled_start", new Date().toISOString())
        .order("scheduled_start")
        .limit(4),
      supabase
        .from("lessons")
        .select("id", { count: "exact", head: true })
        .eq("course_id", id)
        .eq("is_published", true),
    ]);
    upcoming = (sessions ?? []) as LiveSession[];
    publishedLessons = count ?? 0;
  }

  let enrollments: Enrollment[] = [];
  let studentProfiles: Profile[] = [];
  if (tab === "students" && isStaff) {
    const { data } = await supabase
      .from("enrollments")
      .select("*")
      .eq("course_id", id)
      .order("enrolled_at");
    enrollments = (data ?? []) as Enrollment[];
    const sids = enrollments.map((e) => e.student_id);
    if (sids.length > 0) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("*")
        .in("id", sids);
      studentProfiles = (profs ?? []) as Profile[];
    }
  }
  const studentOf = (sid: string) => studentProfiles.find((p) => p.id === sid);

  return (
    <>
      <PageHeader
        title={course.title}
        description={labelOf(COURSE_TYPES, course.course_type)}
        actions={
          isAdmin ? (
            <form action={setCourseStatusAction}>
              <input type="hidden" name="course_id" value={course.id} />
              <input
                type="hidden"
                name="status"
                value={course.status === "active" ? "archived" : "active"}
              />
              <Button
                variant={course.status === "active" ? "secondary" : "accent"}
                type="submit"
              >
                {course.status === "active"
                  ? "Archive course"
                  : "Activate course"}
              </Button>
            </form>
          ) : undefined
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Badge
          variant={
            course.status === "active"
              ? "success"
              : course.status === "draft"
                ? "warning"
                : "neutral"
          }
          className="capitalize"
        >
          {course.status}
        </Badge>
        <Badge variant="brand">{labelOf(COURSE_LEVELS, course.level)}</Badge>
        <Badge variant="outline">
          {labelOf(COURSE_LANGUAGES, course.language)}
        </Badge>
        <span className="text-xs text-ink-faint">
          {course.start_date}
          {course.end_date ? ` → ${course.end_date}` : ""}
        </span>
      </div>

      <div className="mb-6 flex gap-1 border-b border-line">
        {allowedTabs.map((t) => (
          <Link
            key={t}
            href={`/courses/${course.id}?tab=${t}`}
            className={cn(
              "relative px-4 py-2.5 text-sm font-medium capitalize transition-colors",
              tab === t
                ? "text-brand-700"
                : "text-ink-faint hover:text-ink-soft",
            )}
          >
            {t}
            {tab === t ? (
              <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent-500" />
            ) : null}
          </Link>
        ))}
      </div>

      {tab === "overview" ? (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>About this course</CardTitle>
              </CardHeader>
              <CardContent>
                {course.description ? (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                    {course.description}
                  </p>
                ) : (
                  <p className="text-sm text-ink-faint">
                    No description yet.
                    {isAdmin ? " Add one to help students know what to expect." : ""}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Upcoming live sessions</CardTitle>
              </CardHeader>
              <CardContent>
                {upcoming.length === 0 ? (
                  <p className="text-sm text-ink-faint">
                    Nothing scheduled yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {upcoming.map((s) => (
                      <li
                        key={s.id}
                        className="flex items-center gap-3 rounded-field border border-line px-3 py-2.5"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-field bg-brand-50 text-brand-600">
                          <Video className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink">
                            {s.title}
                          </p>
                          <p className="text-xs text-ink-faint">
                            {format(
                              new Date(s.scheduled_start),
                              "EEE, d MMM · HH:mm",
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
                            Join link
                          </a>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Content</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-field bg-accent-50 text-accent-600">
                    <CalendarDays className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-2xl font-bold tabular-nums text-ink">
                      {publishedLessons}
                    </p>
                    <p className="text-xs text-ink-faint">published lessons</p>
                  </div>
                </div>
                <p className="mt-4 text-xs leading-relaxed text-ink-faint">
                  The modules &amp; lessons workspace lands in Phase 3 — for
                  now lesson links are managed by your teacher.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Teachers</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {courseTeachers.length === 0 ? (
                  <p className="text-sm text-ink-faint">
                    No teachers assigned yet.
                  </p>
                ) : (
                  courseTeachers.map((ct) => {
                    const p = teacherName(ct.teacher_id);
                    return (
                      <div key={ct.id} className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-[10px] font-bold text-white">
                          {(p?.full_name ?? "?")
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((x) => x[0]?.toUpperCase())
                            .join("")}
                        </span>
                        <span className="text-sm text-ink">
                          {p?.full_name ?? "Unknown"}
                        </span>
                        {ct.is_primary ? (
                          <Badge variant="accent">Lead</Badge>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {tab === "lessons" ? (
        <ContentTab
          supabase={supabase}
          courseId={course.id}
          isStaff={isStaff}
          studentId={profile.role === "student" ? profile.id : null}
        />
      ) : null}

      {tab === "homework" ? (
        <HomeworkTab
          supabase={supabase}
          courseId={course.id}
          isStaff={isStaff}
          studentId={profile.role === "student" ? profile.id : null}
        />
      ) : null}

      {tab === "sessions" ? (
        <SessionsTab supabase={supabase} courseId={course.id} isStaff={isStaff} />
      ) : null}

      {tab === "announcements" ? (
        <AnnouncementsTab
          supabase={supabase}
          courseId={course.id}
          isStaff={isStaff}
        />
      ) : null}

      {tab === "teachers" ? (
        <div className="max-w-2xl space-y-6">
          {isAdmin ? (
            <Card>
              <CardHeader>
                <CardTitle>Assign a teacher</CardTitle>
              </CardHeader>
              <CardContent>
                <AssignTeacherForm courseId={course.id} />
                <p className="mt-2 text-xs text-ink-faint">
                  The account must already exist — create it under People.
                </p>
              </CardContent>
            </Card>
          ) : null}

          {courseTeachers.length === 0 ? (
            <EmptyState
              title="No teachers yet"
              description="Assign Jahongir and a second teacher to run this cohort."
            />
          ) : (
            <Card>
              <CardContent className="divide-y divide-line pt-5">
                {courseTeachers.map((ct) => {
                  const p = teacherName(ct.teacher_id);
                  return (
                    <div
                      key={ct.id}
                      className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                        {(p?.full_name ?? "?")
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((x) => x[0]?.toUpperCase())
                          .join("")}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink">
                          {p?.full_name ?? "Unknown"}
                        </p>
                        <p className="text-xs text-ink-faint">{p?.email}</p>
                      </div>
                      {ct.is_primary ? (
                        <Badge variant="accent">Lead</Badge>
                      ) : null}
                      {isAdmin && !ct.is_primary ? (
                        <form action={removeTeacherAction}>
                          <input type="hidden" name="id" value={ct.id} />
                          <input
                            type="hidden"
                            name="course_id"
                            value={course.id}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            type="submit"
                            title="Remove from course"
                          >
                            <UserMinus className="h-4 w-4" />
                          </Button>
                        </form>
                      ) : null}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>
      ) : null}

      {tab === "students" && isStaff ? (
        <div className="max-w-2xl space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Enroll a student</CardTitle>
            </CardHeader>
            <CardContent>
              <EnrollStudentForm courseId={course.id} />
              <p className="mt-2 text-xs text-ink-faint">
                The account must already exist — create it under People.
              </p>
            </CardContent>
          </Card>

          {enrollments.length === 0 ? (
            <EmptyState
              title="No students enrolled"
              description="Enrolled students will see this course on their dashboard."
            />
          ) : (
            <Card>
              <CardContent className="divide-y divide-line pt-5">
                {enrollments.map((e) => {
                  const p = studentOf(e.student_id);
                  return (
                    <div
                      key={e.id}
                      className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-500 text-xs font-bold text-white">
                        {(p?.full_name ?? "?")
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((x) => x[0]?.toUpperCase())
                          .join("")}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink">
                          {p?.full_name ?? "Unknown"}
                        </p>
                        <p className="text-xs text-ink-faint">{p?.email}</p>
                      </div>
                      <Badge
                        variant={
                          e.status === "active"
                            ? "success"
                            : e.status === "completed"
                              ? "brand"
                              : "neutral"
                        }
                        className="capitalize"
                      >
                        {e.status}
                      </Badge>
                      {e.status === "active" ? (
                        <form action={setEnrollmentStatusAction}>
                          <input type="hidden" name="id" value={e.id} />
                          <input
                            type="hidden"
                            name="course_id"
                            value={course.id}
                          />
                          <input type="hidden" name="status" value="dropped" />
                          <Button
                            variant="ghost"
                            size="sm"
                            type="submit"
                            title="Mark as dropped"
                          >
                            <UserMinus className="h-4 w-4" />
                          </Button>
                        </form>
                      ) : null}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>
      ) : null}
    </>
  );
}
