"use client";

import { useActionState } from "react";
import {
  createCourseAction,
  type CourseFormState,
} from "@/features/courses/actions";
import {
  COURSE_TYPES,
  COURSE_LEVELS,
  COURSE_LANGUAGES,
} from "@/lib/validation/course";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";

export function CreateCourseForm() {
  const [state, formAction, pending] = useActionState<
    CourseFormState,
    FormData
  >(createCourseAction, null);

  return (
    <form action={formAction} className="space-y-5">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}

      <div>
        <Label htmlFor="title">Course title</Label>
        <Input
          id="title"
          name="title"
          placeholder="IELTS Intensive — Band 7.0+"
          required
          minLength={3}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="course_type">Type</Label>
          <Select id="course_type" name="course_type" defaultValue="ielts_academic">
            {COURSE_TYPES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="level">Level</Label>
          <Select id="level" name="level" defaultValue="band_6">
            {COURSE_LEVELS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="language">Language</Label>
          <Select id="language" name="language" defaultValue="mixed">
            {COURSE_LANGUAGES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="start_date">Start date</Label>
          <Input id="start_date" name="start_date" type="date" required />
        </div>
        <div>
          <Label htmlFor="end_date">End date (optional)</Label>
          <Input id="end_date" name="end_date" type="date" />
        </div>
        <div>
          <Label htmlFor="capacity">Capacity (optional)</Label>
          <Input
            id="capacity"
            name="capacity"
            type="number"
            min={1}
            max={500}
            placeholder="e.g. 25"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          rows={4}
          placeholder="What students will achieve, the weekly rhythm, who it's for…"
        />
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create course"}
        </Button>
        <p className="text-xs text-ink-faint">
          New courses start as drafts — activate when ready.
        </p>
      </div>
    </form>
  );
}
