"use client";

import { useActionState } from "react";
import {
  updateProfileAction,
  type ProfileFormState,
} from "@/features/profile/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/lib/i18n/client";
import { Alert } from "@/components/ui/alert";

export function ProfileForm({
  fullName,
  phone,
  email,
}: {
  fullName: string;
  phone: string | null;
  email: string;
}) {
  const t = useT();
  const [state, formAction, pending] = useActionState<
    ProfileFormState,
    FormData
  >(updateProfileAction, null);

  return (
    <form action={formAction} className="max-w-sm space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.success ? <Alert tone="success">{state.success}</Alert> : null}

      <div>
        <Label htmlFor="email">{t.profile.emailLabel}</Label>
        <Input id="email" value={email} disabled />
        <p className="mt-1 text-xs text-ink-faint">
          Email changes are handled by your administrator.
        </p>
      </div>

      <div>
        <Label htmlFor="full_name">{t.profile.fullName}</Label>
        <Input
          id="full_name"
          name="full_name"
          defaultValue={fullName}
          required
          minLength={2}
        />
      </div>

      <div>
        <Label htmlFor="phone">{t.profile.phone}</Label>
        <Input
          id="phone"
          name="phone"
          defaultValue={phone ?? ""}
          placeholder="+998 …"
        />
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? t.common.saving : t.profile.saveProfile}
      </Button>
    </form>
  );
}
