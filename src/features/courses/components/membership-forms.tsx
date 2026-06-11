"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  assignTeacherAction,
  enrollStudentAction,
  type CourseFormState,
} from "@/features/courses/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { useT } from "@/lib/i18n/client";

function EmailForm({
  courseId,
  action,
  placeholder,
  cta,
}: {
  courseId: string;
  action: (
    prev: CourseFormState,
    formData: FormData,
  ) => Promise<CourseFormState>;
  placeholder: string;
  cta: string;
}) {
  const [state, formAction, pending] = useActionState<
    CourseFormState,
    FormData
  >(action, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) {
      toast.success(state.success);
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-2">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <div className="flex gap-2">
        <input type="hidden" name="course_id" value={courseId} />
        <Input
          name="email"
          type="email"
          placeholder={placeholder}
          required
          className="flex-1"
        />
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "…" : cta}
        </Button>
      </div>
    </form>
  );
}

export function AssignTeacherForm({ courseId }: { courseId: string }) {
  const t = useT();
  return (
    <EmailForm
      courseId={courseId}
      action={assignTeacherAction}
      placeholder={t.courses.teacherEmailPlaceholder}
      cta={t.courses.assignCta}
    />
  );
}

export function EnrollStudentForm({ courseId }: { courseId: string }) {
  const t = useT();
  return (
    <EmailForm
      courseId={courseId}
      action={enrollStudentAction}
      placeholder={t.courses.studentEmailPlaceholder}
      cta={t.courses.enrollCta}
    />
  );
}
