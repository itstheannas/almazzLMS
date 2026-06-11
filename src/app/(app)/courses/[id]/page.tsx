import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { formatDayTime } from "@/lib/datetime";
import { CalendarDays, Copy, Video, UserMinus } from "lucide-react";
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
  duplicateCourseAction,
  removeTeacherAction,
  setCourseStatusAction,
  setEnrollmentStatusAction,
} from "@/features/courses/actions";
import { Alert } from "@/components/ui/alert";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { fill } from "@/lib/i18n/config";
import { ContentTab } from "@/features/lessons/components/content-tab";
import { HomeworkTab } from "@/features/homework/components/homework-tab";
import { SessionsTab } from "@/features/sessions/components/sessions-tab";
import { SpeakingTab } from "@/features/speaking/components/speaking-tab";
import { ResourcesTab } from "@/features/resources/components/resources-tab";
import { ProgressTab } from "@/features/progress/components/progress-tab";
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

type Tab =
  | "overview"
  | "lessons"
  | "homework"
  | "sessions"
  | "speaking"
  | "resources"
  | "progress"
  | "announcements"
  | "teachers"
  | "students";

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; duplicated?: string }>;
}) {
  const { id } = await params;
  const searchParamsResolved = await searchParams;
  const { tab: rawTab } = searchParamsResolved;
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
    ? ["overview", "lessons", "homework", "sessions", "speaking", "resources", "progress", "announcements", "teachers", "students"]
    : ["overview", "lessons", "homework", "sessions", "speaking", "resources", "progress", "announcements", "teachers"];
  const { locale, t } = await getI18n();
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
        description={t.courses.types[course.course_type]}
        actions={
          isAdmin ? (
            <div className="flex flex-wrap items-center gap-2">
              <form action={duplicateCourseAction}>
                <input type="hidden" name="course_id" value={course.id} />
                <ConfirmButton
                  variant="secondary"
                  type="submit"
                  message={fill(t.courses.duplicateConfirm, {
                    title: course.title,
                  })}
                >
                  <Copy className="h-4 w-4" />
                  {t.courses.duplicate}
                </ConfirmButton>
              </form>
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
                    ? t.courses.archive
                    : t.courses.activate}
                </Button>
              </form>
            </div>
          ) : undefined
        }
      />

      {searchParamsResolved.duplicated === "1" ? (
        <Alert tone="success" className="mb-5">
          {t.courses.duplicatedNotice}
        </Alert>
      ) : searchParamsResolved.duplicated === "failed" ? (
        <Alert tone="error" className="mb-5">
          {t.courses.duplicateFailed}
        </Alert>
      ) : null}

      {course.status === "archived" && isStaff ? (
        <Alert tone="info" className="mb-5">
          {t.courses.archivedBanner}
        </Alert>
      ) : null}

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Badge
          variant={
            course.status === "active"
              ? "success"
              : course.status === "draft"
                ? "warning"
                : "neutral"
          }
        >
          {t.courses.statuses[course.status]}
        </Badge>
        <Badge variant="brand">{t.courses.levels[course.level]}</Badge>
        <Badge variant="outline">
          {t.courses.languages[course.language]}
        </Badge>
        <span className="text-xs text-ink-faint">
          {course.start_date}
          {course.end_date ? ` → ${course.end_date}` : ""}
        </span>
      </div>

      <div className="mb-6 flex gap-1 border-b border-line">
        {allowedTabs.map((tabKey) => (
          <Link
            key={tabKey}
            href={`/courses/${course.id}?tab=${tabKey}`}
            className={cn(
              "relative px-4 py-2.5 text-sm font-medium transition-colors",
              tab === tabKey
                ? "text-brand-700"
                : "text-ink-faint hover:text-ink-soft",
            )}
          >
            {t.courses.tabs[tabKey]}
            {tab === tabKey ? (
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
                <CardTitle>{t.courses.about}</CardTitle>
              </CardHeader>
              <CardContent>
                {course.description ? (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                    {course.description}
                  </p>
                ) : (
                  <p className="text-sm text-ink-faint">
                    {t.courses.noDescription}
                    {isAdmin ? t.courses.noDescriptionAdminHint : ""}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t.courses.upcomingSessions}</CardTitle>
              </CardHeader>
              <CardContent>
                {upcoming.length === 0 ? (
                  <p className="text-sm text-ink-faint">
                    {t.courses.nothingScheduled}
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
                            {formatDayTime(s.scheduled_start, locale)}
                          </p>
                        </div>
                        {s.join_url ? (
                          <a
                            href={s.join_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-medium text-brand-600 hover:text-brand-700"
                          >
                            {t.courses.joinLink}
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
                <CardTitle>{t.courses.contentCard}</CardTitle>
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
                    <p className="text-xs text-ink-faint">{t.courses.publishedLessonsWord}</p>
                  </div>
                </div>
                <p className="mt-4 text-xs leading-relaxed text-ink-faint">
                  {t.courses.contentCardBody}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t.courses.overviewTeachers}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {courseTeachers.length === 0 ? (
                  <p className="text-sm text-ink-faint">
                    {t.courses.noTeachers}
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
                          {p?.full_name ?? t.courses.unknownPerson}
                        </span>
                        {ct.is_primary ? (
                          <Badge variant="accent">{t.courses.lead}</Badge>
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

      {tab === "speaking" ? (
        <SpeakingTab
          supabase={supabase}
          courseId={course.id}
          isStaff={isStaff}
          userId={profile.id}
        />
      ) : null}

      {tab === "resources" ? (
        <ResourcesTab supabase={supabase} courseId={course.id} isStaff={isStaff} />
      ) : null}

      {tab === "progress" ? (
        <ProgressTab
          supabase={supabase}
          courseId={course.id}
          isStaff={isStaff}
          userId={profile.id}
        />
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
                <CardTitle>{t.courses.assignTeacher}</CardTitle>
              </CardHeader>
              <CardContent>
                <AssignTeacherForm courseId={course.id} />
                <p className="mt-2 text-xs text-ink-faint">
                  {t.courses.mustExistHint}
                </p>
              </CardContent>
            </Card>
          ) : null}

          {courseTeachers.length === 0 ? (
            <EmptyState
              title={t.courses.noTeachersYet}
              description={t.courses.noTeachersBody}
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
                          {p?.full_name ?? t.courses.unknownPerson}
                        </p>
                        <p className="text-xs text-ink-faint">{p?.email}</p>
                      </div>
                      {ct.is_primary ? (
                        <Badge variant="accent">{t.courses.lead}</Badge>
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
                            title={t.courses.removeFromCourse}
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
              <CardTitle>{t.courses.enrollStudent}</CardTitle>
            </CardHeader>
            <CardContent>
              <EnrollStudentForm courseId={course.id} />
              <p className="mt-2 text-xs text-ink-faint">
                {t.courses.mustExistHint}
              </p>
            </CardContent>
          </Card>

          {enrollments.length === 0 ? (
            <EmptyState
              title={t.courses.noStudentsYet}
              description={t.courses.noStudentsBody}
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
                          {p?.full_name ?? t.courses.unknownPerson}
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
                        {t.courses.enrollmentStatuses[e.status]}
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
                            title={t.courses.markDroppedTitle}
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
