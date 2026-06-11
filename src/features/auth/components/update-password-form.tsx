"use client";

import { useActionState } from "react";
import {
  updatePasswordAction,
  type AuthFormState,
} from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { useT } from "@/lib/i18n/client";

export function UpdatePasswordForm() {
  const t = useT();
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    updatePasswordAction,
    null,
  );

  return (
    <form action={formAction} className="max-w-sm space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state?.success ? <Alert tone="success">{state.success}</Alert> : null}

      <div>
        <Label htmlFor="password">{t.auth.newPassword}</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </div>

      <div>
        <Label htmlFor="confirm">{t.auth.confirmPassword}</Label>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? t.common.saving : t.auth.savePassword}
      </Button>
    </form>
  );
}
