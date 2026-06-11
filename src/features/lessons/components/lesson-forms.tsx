"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  createLessonAction,
  createModuleAction,
  updateLessonAction,
  type ContentFormState,
} from "@/features/lessons/actions";
import { isoToTashkentInput } from "@/lib/datetime";
import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import type { Lesson, Module } from "@/types/database";

export function ModuleForm({ courseId }: { courseId: string }) {
  const t = useT();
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
          <Label htmlFor="module-title">{t.lessons.moduleTitle}</Label>
          <Input
            id="module-title"
            name="title"
            placeholder={t.lessons.moduleTitlePlaceholder}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="module-from">{t.lessons.opensOn}</Label>
          <Input id="module-from" name="available_from" type="date" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="module-desc">{t.lessons.moduleDescription}</Label>
        <Textarea
          id="module-desc"
          name="description"
          rows={2}
          placeholder={t.lessons.moduleDescriptionPlaceholder}
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? t.common.adding : t.lessons.addModule}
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
  const t = useT();
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label>{t.lessons.lessonTitle}</Label>
          <Input
            name="title"
            defaultValue={initial?.title}
            placeholder={t.lessons.lessonTitlePlaceholder}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>{t.lessons.skill}</Label>
          <Select name="skill" defaultValue={initial?.skill ?? "mixed"}>
            {(
              Object.keys(t.labels.skills) as Array<keyof typeof t.labels.skills>
            ).map((value) => (
              <option key={value} value={value}>
                {t.labels.skills[value]}
              </option>
            ))}
          </Select>
        </div>
        {modules.length > 0 ? (
          <div className="space-y-1.5">
            <Label>{t.lessons.moduleField}</Label>
            <Select name="module_id" defaultValue={initial?.module_id ?? ""}>
              <option value="">{t.lessons.noModule}</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </Select>
          </div>
        ) : null}
        <div className="space-y-1.5">
          <Label>{t.lessons.videoSource}</Label>
          <Select
            name="content_type"
            defaultValue={initial?.content_type ?? "youtube"}
          >
            {(
              Object.keys(t.labels.lessonSources) as Array<
                keyof typeof t.labels.lessonSources
              >
            ).map((value) => (
              <option key={value} value={value}>
                {t.labels.lessonSources[value]}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>{t.lessons.durationField}</Label>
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
          <Label>{t.lessons.videoLink}</Label>
          <Input
            name="recording_url"
            type="url"
            inputMode="url"
            defaultValue={initial?.recording_url ?? ""}
            placeholder="https://youtu.be/… or https://drive.google.com/…"
          />
          <p className="text-xs text-ink-faint">{t.lessons.videoLinkHint}</p>
        </div>
        <div className="space-y-1.5">
          <Label>{t.lessons.unlocksAt}</Label>
          <Input
            name="available_from"
            type="datetime-local"
            defaultValue={
              initial?.available_from
                ? isoToTashkentInput(initial.available_from)
                : ""
            }
          />
          <p className="text-xs text-ink-faint">{t.lessons.tashkentHint}</p>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>{t.lessons.descriptionField}</Label>
        <Textarea
          name="description"
          rows={3}
          defaultValue={initial?.description ?? ""}
          placeholder={t.lessons.descriptionPlaceholder}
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
  const t = useT();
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
        {pending ? t.common.adding : t.lessons.addAsDraft}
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
  const t = useT();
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
        {pending ? t.common.saving : t.lessons.saveLesson}
      </Button>
    </form>
  );
}
