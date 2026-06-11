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
import { useT } from "@/lib/i18n/client";

export function CreateCourseForm() {
  const t = useT();
  const [state, formAction, pending] = useActionState<
    CourseFormState,
    FormData
  >(createCourseAction, null);

  return (
    <form action={formAction} className="space-y-5">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}

      <div>
        <Label htmlFor="title">{t.courses.fieldTitle}</Label>
        <Input
          id="title"
          name="title"
          placeholder={t.courses.titlePlaceholder}
          required
          minLength={3}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="course_type">{t.courses.fieldType}</Label>
          <Select id="course_type" name="course_type" defaultValue="ielts_academic">
            {COURSE_TYPES.map((o) => (
              <option key={o.value} value={o.value}>
                {t.courses.types[o.value as keyof typeof t.courses.types]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="level">{t.courses.fieldLevel}</Label>
          <Select id="level" name="level" defaultValue="band_6">
            {COURSE_LEVELS.map((o) => (
              <option key={o.value} value={o.value}>
                {t.courses.levels[o.value as keyof typeof t.courses.levels]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="language">{t.courses.fieldLanguage}</Label>
          <Select id="language" name="language" defaultValue="mixed">
            {COURSE_LANGUAGES.map((o) => (
              <option key={o.value} value={o.value}>
                {t.courses.languages[o.value as keyof typeof t.courses.languages]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="start_date">{t.courses.fieldStart}</Label>
          <Input id="start_date" name="start_date" type="date" required />
        </div>
        <div>
          <Label htmlFor="end_date">{t.courses.fieldEnd}</Label>
          <Input id="end_date" name="end_date" type="date" />
        </div>
        <div>
          <Label htmlFor="capacity">{t.courses.fieldCapacity}</Label>
          <Input
            id="capacity"
            name="capacity"
            type="number"
            min={1}
            max={500}
            placeholder={t.courses.capacityPlaceholder}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="description">{t.courses.fieldDescription}</Label>
        <Textarea
          id="description"
          name="description"
          rows={4}
          placeholder={t.courses.descriptionPlaceholder}
        />
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? t.common.creating : t.courses.createCta}
        </Button>
        <p className="text-xs text-ink-faint">
          New courses start as drafts — activate when ready.
        </p>
      </div>
    </form>
  );
}
