"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  createLessonAction,
  createModuleAction,
  updateLessonAction,
  type ContentFormState,
} from "@/features/lessons/actions";
import { LESSON_SKILLS, LESSON_SOURCES } from "@/lib/validation/lesson";
import { isoToTashkentInput } from "@/lib/datetime";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import type { Lesson, Module } from "@/types/database";

export function ModuleForm({ courseId }: { courseId: string }) {
  const [state, formAction, pending] = useActionState<ContentFormState, FormData>(
    createModuleAction,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) {
      toast.success(state.success);
      formRef.current?.reset();
      formRef.current?.closest("details")?.removeAttribute("open");
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="course_id" value={courseId} />
      <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
        <div className="space-y-1.5">
          <Label htmlFor="module-title">Module title</Label>
          <Input
            id="module-title"
            name="title"
            placeholder="Week 2 — Listening deep dive"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="module-from">Opens on (optional)</Label>
          <Input id="module-from" name="available_from" type="date" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="module-desc">Description (optional)</Label>
        <Textarea
          id="module-desc"
          name="description"
          rows={2}
          placeholder="What this week is about, in one or two lines."
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add module"}
      </Button>
    </form>
  );
}

function LessonFields({
  modules,
  initial,
}: {
  modules: Module[];
  initial?: Lesson;
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Lesson title</Label>
          <Input
            name="title"
            defaultValue={initial?.title}
            placeholder="Listening Part 2: following a map"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Skill</Label>
          <Select name="skill" defaultValue={initial?.skill ?? "mixed"}>
            {LESSON_SKILLS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>
        {modules.length > 0 ? (
          <div className="space-y-1.5">
            <Label>Module</Label>
            <Select name="module_id" defaultValue={initial?.module_id ?? ""}>
              <option value="">No module</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </Select>
          </div>
        ) : null}
        <div className="space-y-1.5">
          <Label>Video source</Label>
          <Select
            name="content_type"
            defaultValue={initial?.content_type ?? "youtube"}
          >
            {LESSON_SOURCES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Duration, minutes (optional)</Label>
          <Input
            name="duration_minutes"
            type="number"
            min={1}
            max={600}
            defaultValue={initial?.duration_minutes ?? ""}
            placeholder="45"
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Video link</Label>
          <Input
            name="recording_url"
            type="url"
            inputMode="url"
            defaultValue={initial?.recording_url ?? ""}
            placeholder="https://youtu.be/… or https://drive.google.com/…"
          />
          <p className="text-xs text-ink-faint">
            YouTube and Google Drive links play inside Almazz; Telegram and
            other links open in a new tab.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label>Unlocks at (optional)</Label>
          <Input
            name="available_from"
            type="datetime-local"
            defaultValue={
              initial?.available_from
                ? isoToTashkentInput(initial.available_from)
                : ""
            }
          />
          <p className="text-xs text-ink-faint">Tashkent time. Leave empty for immediately.</p>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Description (optional)</Label>
        <Textarea
          name="description"
          rows={3}
          defaultValue={initial?.description ?? ""}
          placeholder="What students will be able to do after this lesson."
        />
      </div>
    </>
  );
}

export function LessonCreateForm({
  courseId,
  modules,
  defaultModuleId,
}: {
  courseId: string;
  modules: Module[];
  defaultModuleId?: string;
}) {
  const [state, formAction, pending] = useActionState<ContentFormState, FormData>(
    createLessonAction,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) {
      toast.success(state.success);
      formRef.current?.reset();
      formRef.current?.closest("details")?.removeAttribute("open");
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="course_id" value={courseId} />
      {defaultModuleId ? (
        <input type="hidden" name="module_id" value={defaultModuleId} />
      ) : null}
      <LessonFields
        modules={defaultModuleId ? [] : modules}
        initial={undefined}
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add lesson as draft"}
      </Button>
    </form>
  );
}

export function LessonEditForm({
  lesson,
  modules,
}: {
  lesson: Lesson;
  modules: Module[];
}) {
  const [state, formAction, pending] = useActionState<ContentFormState, FormData>(
    updateLessonAction,
    null,
  );

  useEffect(() => {
    if (state?.success) toast.success(state.success);
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="lesson_id" value={lesson.id} />
      <LessonFields modules={modules} initial={lesson} />
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save lesson"}
      </Button>
    </form>
  );
}
