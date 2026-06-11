import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CirclePlay,
  Clock3,
  Eye,
  EyeOff,
  FolderPlus,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  deleteLessonAction,
  deleteModuleAction,
  moveLessonAction,
  toggleLessonPublishedAction,
} from "@/features/lessons/actions";
import {
  LessonCreateForm,
  ModuleForm,
} from "@/features/lessons/components/lesson-forms";
import { SkillChip } from "@/features/lessons/components/skill-chip";
import { formatDate, formatDayTime, isFutureIso } from "@/lib/datetime";
import { getI18n } from "@/lib/i18n/server";
import { fill, plural, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dictionaries/en";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { EmptyState } from "@/components/ui/empty-state";
import type { Lesson, Module } from "@/types/database";

function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 w-28 overflow-hidden rounded-full bg-brand-100">
        <div
          className="h-full rounded-full bg-accent-500 transition-[width] duration-700 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs tabular-nums text-ink-faint">
        {done}/{total}
      </span>
    </div>
  );
}

function StaffLessonControls({
  lesson,
  first,
  last,
  t,
}: {
  lesson: Lesson;
  first: boolean;
  last: boolean;
  t: Dict;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <form action={moveLessonAction}>
        <input type="hidden" name="lesson_id" value={lesson.id} />
        <input type="hidden" name="course_id" value={lesson.course_id} />
        <input type="hidden" name="direction" value="up" />
        <Button variant="ghost" size="sm" type="submit" disabled={first} aria-label="up">
          <ArrowUp className="h-4 w-4" />
        </Button>
      </form>
      <form action={moveLessonAction}>
        <input type="hidden" name="lesson_id" value={lesson.id} />
        <input type="hidden" name="course_id" value={lesson.course_id} />
        <input type="hidden" name="direction" value="down" />
        <Button variant="ghost" size="sm" type="submit" disabled={last} aria-label="down">
          <ArrowDown className="h-4 w-4" />
        </Button>
      </form>
      <form action={toggleLessonPublishedAction}>
        <input type="hidden" name="lesson_id" value={lesson.id} />
        <input type="hidden" name="course_id" value={lesson.course_id} />
        <input type="hidden" name="publish" value={String(!lesson.is_published)} />
        <Button
          variant="ghost"
          size="sm"
          type="submit"
          title={lesson.is_published ? t.lessons.unpublish : t.lessons.publish}
        >
          {lesson.is_published ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4 text-accent-600" />
          )}
        </Button>
      </form>
      <form action={deleteLessonAction}>
        <input type="hidden" name="lesson_id" value={lesson.id} />
        <input type="hidden" name="course_id" value={lesson.course_id} />
        <ConfirmButton
          variant="ghost"
          size="sm"
          type="submit"
          message={fill(t.lessons.deleteLessonConfirm, { title: lesson.title })}
          aria-label="delete"
          className="text-ink-faint hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="h-4 w-4" />
        </ConfirmButton>
      </form>
    </div>
  );
}

function LessonRow({
  lesson,
  isStaff,
  watched,
  first,
  last,
  index,
  locale,
  t,
}: {
  lesson: Lesson;
  isStaff: boolean;
  watched: boolean;
  first: boolean;
  last: boolean;
  index: number;
  locale: Locale;
  t: Dict;
}) {
  const dripPending = isFutureIso(lesson.available_from);

  return (
    <li
      className="group flex animate-fade-up items-center gap-3 px-4 py-3 transition-colors hover:bg-brand-50/50"
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
    >
      <SkillChip skill={lesson.skill} size="sm" tone={watched ? "accent" : "brand"} />
      <div className="min-w-0 flex-1">
        <Link
          href={`/courses/${lesson.course_id}/lessons/${lesson.id}`}
          className="block truncate text-sm font-medium text-ink transition-colors hover:text-brand-700"
        >
          {lesson.title}
        </Link>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-ink-faint">
          <span>
            {t.labels.lessonSources[
              lesson.content_type as keyof typeof t.labels.lessonSources
            ] ?? lesson.content_type}
          </span>
          {lesson.duration_minutes ? (
            <span className="inline-flex items-center gap-1">
              <Clock3 className="h-3 w-3" />
              {fill(t.lessons.minutes, { n: lesson.duration_minutes })}
            </span>
          ) : null}
          {isStaff && dripPending ? (
            <span className="inline-flex items-center gap-1 text-accent-700">
              <Lock className="h-3 w-3" />
              {fill(t.lessons.unlocks, {
                when: formatDayTime(lesson.available_from!, locale),
              })}
            </span>
          ) : null}
        </p>
      </div>
      {isStaff ? (
        <>
          <Badge variant={lesson.is_published ? "success" : "warning"}>
            {lesson.is_published ? t.lessons.published : t.lessons.draft}
          </Badge>
          <StaffLessonControls lesson={lesson} first={first} last={last} t={t} />
        </>
      ) : watched ? (
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      ) : (
        <CirclePlay className="h-6 w-6 text-brand-300 transition-colors group-hover:text-brand-600" />
      )}
    </li>
  );
}

function AddDetails({
  label,
  icon,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <details className="group/add rounded-card border border-dashed border-brand-200 bg-brand-50/40 transition-colors open:border-solid open:bg-white">
      <summary className="flex cursor-pointer select-none items-center gap-2 px-4 py-3 text-sm font-medium text-brand-700 transition-colors hover:text-brand-800 [&::-webkit-details-marker]:hidden">
        {icon}
        {label}
      </summary>
      <div className="border-t border-line p-4">{children}</div>
    </details>
  );
}

export async function ContentTab({
  supabase,
  courseId,
  isStaff,
  studentId,
}: {
  supabase: SupabaseClient;
  courseId: string;
  isStaff: boolean;
  studentId: string | null;
}) {
  const [{ data: moduleData }, { data: lessonData }] = await Promise.all([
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
  const modules = (moduleData ?? []) as Module[];
  const lessons = (lessonData ?? []) as Lesson[];

  let watchedIds = new Set<string>();
  if (studentId && lessons.length > 0) {
    const { data: progress } = await supabase
      .from("lesson_progress")
      .select("lesson_id, watched")
      .eq("student_id", studentId)
      .in("lesson_id", lessons.map((l) => l.id));
    watchedIds = new Set(
      ((progress ?? []) as { lesson_id: string; watched: boolean }[])
        .filter((p) => p.watched)
        .map((p) => p.lesson_id),
    );
  }

  const { locale, t } = await getI18n();
  const byModule = (moduleId: string | null) =>
    lessons.filter((l) => l.module_id === moduleId);
  const unassigned = byModule(null);

  if (!isStaff && lessons.length === 0) {
    return (
      <EmptyState
        title={t.lessons.emptyStudentTitle}
        description={t.lessons.emptyStudentBody}
      />
    );
  }

  return (
    <div className="space-y-6">
      {isStaff ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-soft">
            {fill(
              plural(locale, lessons.length, {
                one: t.lessons.statsLineOne,
                other: t.lessons.statsLine,
              }),
              {
                total: lessons.length,
                published: lessons.filter((l) => l.is_published).length,
                drafts: lessons.filter((l) => !l.is_published).length,
              },
            )}
          </p>
        </div>
      ) : null}

      {modules.map((module) => {
        const moduleLessons = byModule(module.id);
        const visibleLessons = moduleLessons;
        const moduleLocked = !isStaff && isFutureIso(module.available_from);
        const watchedCount = visibleLessons.filter((l) =>
          watchedIds.has(l.id),
        ).length;

        return (
          <section
            key={module.id}
            className="overflow-hidden rounded-card border border-line bg-white shadow-card"
          >
            <header className="flex flex-wrap items-center gap-3 border-b border-line bg-surface/60 px-4 py-3">
              <div className="min-w-0 flex-1">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  {moduleLocked ? <Lock className="h-4 w-4 text-ink-faint" /> : null}
                  {module.title}
                </h3>
                {module.description ? (
                  <p className="mt-0.5 truncate text-xs text-ink-faint">
                    {module.description}
                  </p>
                ) : null}
              </div>
              {module.available_from ? (
                <Badge variant={moduleLocked ? "warning" : "outline"}>
                  {moduleLocked ? t.lessons.opens : t.lessons.opened}{" "}
                  {formatDate(module.available_from, locale)}
                </Badge>
              ) : null}
              {!isStaff && !moduleLocked ? (
                <ProgressBar done={watchedCount} total={visibleLessons.length} />
              ) : null}
              {isStaff && moduleLessons.length === 0 ? (
                <form action={deleteModuleAction}>
                  <input type="hidden" name="module_id" value={module.id} />
                  <input type="hidden" name="course_id" value={courseId} />
                  <ConfirmButton
                    variant="ghost"
                    size="sm"
                    type="submit"
                    message={fill(t.lessons.deleteModuleConfirm, { title: module.title })}
                    className="text-ink-faint hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </ConfirmButton>
                </form>
              ) : null}
            </header>

            {moduleLocked ? (
              <p className="px-4 py-6 text-sm text-ink-faint">
                {fill(t.lessons.moduleLockedBody, {
                  date: formatDate(module.available_from!, locale),
                })}
              </p>
            ) : visibleLessons.length === 0 ? (
              <p className="px-4 py-6 text-sm text-ink-faint">
                {isStaff
                  ? t.lessons.noLessonsInModule
                  : t.lessons.lessonsComingSoon}
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {visibleLessons.map((lesson, i) => (
                  <LessonRow
                    key={lesson.id}
                    lesson={lesson}
                    isStaff={isStaff}
                    watched={watchedIds.has(lesson.id)}
                    first={i === 0}
                    last={i === visibleLessons.length - 1}
                    index={i}
                    locale={locale}
                    t={t}
                  />
                ))}
              </ul>
            )}

            {isStaff ? (
              <div className="border-t border-line bg-surface/40 p-3">
                <AddDetails
                  label={t.lessons.addLessonHere}
                  icon={<Plus className="h-4 w-4" />}
                >
                  <LessonCreateForm
                    courseId={courseId}
                    modules={[]}
                    defaultModuleId={module.id}
                  />
                </AddDetails>
              </div>
            ) : null}
          </section>
        );
      })}

      {(unassigned.length > 0 || isStaff) && (
        <section className="overflow-hidden rounded-card border border-line bg-white shadow-card">
          <header className="border-b border-line bg-surface/60 px-4 py-3">
            <h3 className="text-sm font-semibold text-ink">
              {modules.length > 0 ? t.lessons.otherLessons : t.lessons.lessonsHeader}
            </h3>
          </header>
          {unassigned.length === 0 ? (
            <p className="px-4 py-6 text-sm text-ink-faint">
              {isStaff
                ? t.lessons.unassignedHintStaff
                : t.lessons.allInModules}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {unassigned.map((lesson, i) => (
                <LessonRow
                  key={lesson.id}
                  lesson={lesson}
                  isStaff={isStaff}
                  watched={watchedIds.has(lesson.id)}
                  first={i === 0}
                  last={i === unassigned.length - 1}
                  index={i}
                  locale={locale}
                  t={t}
                />
              ))}
            </ul>
          )}
          {isStaff ? (
            <div className="border-t border-line bg-surface/40 p-3">
              <AddDetails label="Add lesson" icon={<Plus className="h-4 w-4" />}>
                <LessonCreateForm courseId={courseId} modules={modules} />
              </AddDetails>
            </div>
          ) : null}
        </section>
      )}

      {isStaff ? (
        <AddDetails
          label={t.lessons.addModule}
          icon={<FolderPlus className="h-4 w-4" />}
        >
          <ModuleForm courseId={courseId} />
        </AddDetails>
      ) : null}
    </div>
  );
}
