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
          {pending ? "Adding…" : cta}
        </Button>
      </div>
    </form>
  );
}

export function AssignTeacherForm({ courseId }: { courseId: string }) {
  return (
    <EmailForm
      courseId={courseId}
      action={assignTeacherAction}
      placeholder="teacher@email.com"
      cta="Assign"
    />
  );
}

export function EnrollStudentForm({ courseId }: { courseId: string }) {
  return (
    <EmailForm
      courseId={courseId}
      action={enrollStudentAction}
      placeholder="student@email.com"
      cta="Enroll"
    />
  );
}
