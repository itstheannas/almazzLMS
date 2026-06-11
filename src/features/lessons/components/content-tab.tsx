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
import { LESSON_SOURCES } from "@/lib/validation/lesson";
import { formatDate, formatDayTime, isFutureIso } from "@/lib/datetime";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { EmptyState } from "@/components/ui/empty-state";
import type { Lesson, Module } from "@/types/database";

const sourceLabel = (value: string) =>
  LESSON_SOURCES.find((s) => s.value === value)?.label ?? value;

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
}: {
  lesson: Lesson;
  first: boolean;
  last: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <form action={moveLessonAction}>
        <input type="hidden" name="lesson_id" value={lesson.id} />
        <input type="hidden" name="course_id" value={lesson.course_id} />
        <input type="hidden" name="direction" value="up" />
        <Button variant="ghost" size="sm" type="submit" disabled={first} aria-label="Move up">
          <ArrowUp className="h-4 w-4" />
        </Button>
      </form>
      <form action={moveLessonAction}>
        <input type="hidden" name="lesson_id" value={lesson.id} />
        <input type="hidden" name="course_id" value={lesson.course_id} />
        <input type="hidden" name="direction" value="down" />
        <Button variant="ghost" size="sm" type="submit" disabled={last} aria-label="Move down">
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
          title={lesson.is_published ? "Unpublish" : "Publish"}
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
          message={`Delete “${lesson.title}”? Student progress on it will be lost.`}
          aria-label="Delete lesson"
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
}: {
  lesson: Lesson;
  isStaff: boolean;
  watched: boolean;
  first: boolean;
  last: boolean;
  index: number;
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
          <span>{sourceLabel(lesson.content_type)}</span>
          {lesson.duration_minutes ? (
            <span className="inline-flex items-center gap-1">
              <Clock3 className="h-3 w-3" />
              {lesson.duration_minutes} min
            </span>
          ) : null}
          {isStaff && dripPending ? (
            <span className="inline-flex items-center gap-1 text-accent-700">
              <Lock className="h-3 w-3" />
              Unlocks {formatDayTime(lesson.available_from!)}
            </span>
          ) : null}
        </p>
      </div>
      {isStaff ? (
        <>
          <Badge variant={lesson.is_published ? "success" : "warning"}>
            {lesson.is_published ? "Published" : "Draft"}
          </Badge>
          <StaffLessonControls lesson={lesson} first={first} last={last} />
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

  const byModule = (moduleId: string | null) =>
    lessons.filter((l) => l.module_id === moduleId);
  const unassigned = byModule(null);

  if (!isStaff && lessons.length === 0) {
    return (
      <EmptyState
        title="Lessons are on the way"
        description="Your teacher hasn’t published any recorded lessons yet. They’ll appear here the moment they go live."
      />
    );
  }

  return (
    <div className="space-y-6">
      {isStaff ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-soft">
            <span className="font-semibold text-ink">{lessons.length}</span>{" "}
            lesson{lessons.length === 1 ? "" : "s"} ·{" "}
            <span className="font-semibold text-emerald-700">
              {lessons.filter((l) => l.is_published).length} published
            </span>{" "}
            ·{" "}
            <span className="font-semibold text-amber-700">
              {lessons.filter((l) => !l.is_published).length} draft
            </span>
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
                  {moduleLocked ? "Opens" : "Opened"} {formatDate(module.available_from)}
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
                    message={`Delete the empty module “${module.title}”?`}
                    className="text-ink-faint hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </ConfirmButton>
                </form>
              ) : null}
            </header>

            {moduleLocked ? (
              <p className="px-4 py-6 text-sm text-ink-faint">
                This module opens on {formatDate(module.available_from!)} — a
                little patience, a lot of payoff.
              </p>
            ) : visibleLessons.length === 0 ? (
              <p className="px-4 py-6 text-sm text-ink-faint">
                {isStaff
                  ? "No lessons in this module yet."
                  : "Lessons for this module are coming soon."}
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
                  />
                ))}
              </ul>
            )}

            {isStaff ? (
              <div className="border-t border-line bg-surface/40 p-3">
                <AddDetails
                  label="Add lesson to this module"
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
              {modules.length > 0 ? "Other lessons" : "Lessons"}
            </h3>
          </header>
          {unassigned.length === 0 ? (
            <p className="px-4 py-6 text-sm text-ink-faint">
              {isStaff
                ? "Nothing here — lessons without a module will appear in this list."
                : "All lessons live inside the modules above."}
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
          label="Add module"
          icon={<FolderPlus className="h-4 w-4" />}
        >
          <ModuleForm courseId={courseId} />
        </AddDetails>
      ) : null}
    </div>
  );
}
