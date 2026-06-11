"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  createHomeworkAction,
  updateHomeworkAction,
  type HomeworkFormState,
} from "@/features/homework/actions";
import {
  HOMEWORK_SKILLS,
  HOMEWORK_TYPES,
} from "@/lib/validation/homework";
import { isoToTashkentInput } from "@/lib/datetime";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import type { Homework, Lesson } from "@/types/database";

function HomeworkFields({
  lessons,
  initial,
  defaultDate,
}: {
  lessons: Pick<Lesson, "id" | "title">[];
  initial?: Homework;
  defaultDate: string;
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Title</Label>
          <Input
            name="title"
            defaultValue={initial?.title}
            placeholder="Listening practice: campus conversation"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Type</Label>
          <Select
            name="homework_type"
            defaultValue={initial?.homework_type ?? "general"}
          >
            {HOMEWORK_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
          <p className="text-xs text-ink-faint">
            Reading and Listening sets carry question sections with answer keys.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label>Skill</Label>
          <Select name="skill" defaultValue={initial?.skill ?? "mixed"}>
            {HOMEWORK_SKILLS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Assigned date</Label>
          <Input
            name="assigned_date"
            type="date"
            defaultValue={initial?.assigned_date ?? defaultDate}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Due (optional, Tashkent time)</Label>
          <Input
            name="due_at"
            type="datetime-local"
            defaultValue={
              initial?.due_at ? isoToTashkentInput(initial.due_at) : ""
            }
          />
        </div>
        <div className="space-y-1.5">
          <Label>Time limit, minutes (optional)</Label>
          <Input
            name="time_limit_minutes"
            type="number"
            min={1}
            max={240}
            defaultValue={initial?.time_limit_minutes ?? ""}
            placeholder="20"
          />
          <p className="text-xs text-ink-faint">
            Enforced when the timed test player arrives; shown to students now.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label>Max score (optional)</Label>
          <Input
            name="max_score"
            type="number"
            min={0}
            max={9999}
            step="0.5"
            defaultValue={initial?.max_score ?? ""}
            placeholder="4"
          />
        </div>
        {lessons.length > 0 ? (
          <div className="space-y-1.5">
            <Label>Linked lesson (optional)</Label>
            <Select name="lesson_id" defaultValue={initial?.lesson_id ?? ""}>
              <option value="">No lesson</option>
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </Select>
          </div>
        ) : null}
      </div>
      <div className="space-y-1.5">
        <Label>Instructions (optional)</Label>
        <Textarea
          name="instructions"
          rows={4}
          defaultValue={initial?.instructions ?? ""}
          placeholder="What to do, how long it should take, and what good work looks like."
        />
      </div>
    </>
  );
}

export function HomeworkCreateForm({
  courseId,
  lessons,
  defaultDate,
}: {
  courseId: string;
  lessons: Pick<Lesson, "id" | "title">[];
  defaultDate: string;
}) {
  const [state, formAction, pending] = useActionState<HomeworkFormState, FormData>(
    createHomeworkAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="course_id" value={courseId} />
      <HomeworkFields lessons={lessons} defaultDate={defaultDate} />
      <Button type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create homework as draft"}
      </Button>
    </form>
  );
}

export function HomeworkEditForm({
  homework,
  lessons,
  defaultDate,
}: {
  homework: Homework;
  lessons: Pick<Lesson, "id" | "title">[];
  defaultDate: string;
}) {
  const [state, formAction, pending] = useActionState<HomeworkFormState, FormData>(
    updateHomeworkAction,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) {
      toast.success(state.success);
      formRef.current?.closest("details")?.removeAttribute("open");
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="homework_id" value={homework.id} />
      <HomeworkFields
        lessons={lessons}
        initial={homework}
        defaultDate={defaultDate}
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save homework"}
      </Button>
    </form>
  );
}
