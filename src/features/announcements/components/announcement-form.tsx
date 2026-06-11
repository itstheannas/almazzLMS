"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  createAnnouncementAction,
  type AnnouncementFormState,
} from "@/features/announcements/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useT } from "@/lib/i18n/client";
import { Alert } from "@/components/ui/alert";

export function AnnouncementForm({ courseId }: { courseId: string }) {
  const t = useT();
  const [state, formAction, pending] = useActionState<
    AnnouncementFormState,
    FormData
  >(createAnnouncementAction, null);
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
      <div className="space-y-1.5">
        <Label htmlFor="ann-title">{t.announcements.headline}</Label>
        <Input
          id="ann-title"
          name="title"
          placeholder={t.announcements.headlinePlaceholder}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ann-body">{t.announcements.message}</Label>
        <Textarea
          id="ann-body"
          name="body"
          rows={4}
          placeholder={t.announcements.messagePlaceholder}
          required
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? t.common.posting : t.announcements.postCta}
      </Button>
    </form>
  );
}
