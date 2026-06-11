"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import {
  addResourceAction,
  type ResourceFormState,
} from "@/features/resources/actions";
import { RESOURCE_SKILLS, RESOURCE_TYPES } from "@/lib/validation/resources";
import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

export function ResourceForm({ courseId }: { courseId: string }) {
  const t = useT();
  const [state, formAction, pending] = useActionState<ResourceFormState, FormData>(
    addResourceAction,
    null,
  );
  useEffect(() => {
    if (state?.success) toast.success(state.success);
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="course_id" value={courseId} />
      <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-1.5">
          <Label>{t.resources.form.titleLabel}</Label>
          <Input
            name="title"
            placeholder={t.resources.form.titlePlaceholder}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>{t.resources.form.kind}</Label>
          <Select name="resource_type" defaultValue="link">
            {RESOURCE_TYPES.map((value) => (
              <option key={value} value={value}>
                {t.labels.resourceTypes[value]}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>{t.resources.form.skill}</Label>
          <Select name="skill" defaultValue="">
            <option value="">{t.resources.form.skillAny}</option>
            {RESOURCE_SKILLS.map((value) => (
              <option key={value} value={value}>
                {t.labels.skills[value]}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>{t.resources.form.url}</Label>
        <Input
          name="url"
          type="url"
          inputMode="url"
          placeholder="https://drive.google.com/…"
          required
        />
        <p className="text-xs text-ink-faint">{t.resources.form.urlHint}</p>
      </div>
      <div className="space-y-1.5">
        <Label>{t.resources.form.description}</Label>
        <Textarea
          name="description"
          rows={2}
          placeholder={t.resources.form.descriptionPlaceholder}
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? t.common.adding : t.resources.form.addCta}
      </Button>
    </form>
  );
}
