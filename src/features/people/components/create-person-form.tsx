"use client";

import { useActionState, useState } from "react";
import { Copy, Check } from "lucide-react";
import { toast } from "sonner";
import {
  createPersonAction,
  type CreatePersonState,
} from "@/features/people/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";
import { useT } from "@/lib/i18n/client";

function CredentialReveal({
  created,
}: {
  created: NonNullable<CreatePersonState>["created"];
}) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  if (!created) return null;

  const text = `Almazz LMS\nName: ${created.fullName}\nLogin: ${created.email}\nTemporary password: ${created.tempPassword}\nSign in at: ${typeof window !== "undefined" ? window.location.origin : ""}/login`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(t.people.copySuccess);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t.people.copyFailed);
    }
  };

  return (
    <div className="rounded-field border border-accent-200 bg-accent-50 p-4">
      <p className="text-sm font-semibold text-accent-800">
        Account created — share these details now
      </p>
      <p className="mt-1 text-xs text-accent-700">
        The temporary password is shown only once. The user should change it
        after first sign-in.
      </p>
      <dl className="mt-3 space-y-1 text-sm">
        <div className="flex gap-2">
          <dt className="w-20 shrink-0 text-accent-700">{t.people.login}</dt>
          <dd className="font-medium text-ink">{created.email}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-20 shrink-0 text-accent-700">{t.people.password}</dt>
          <dd className="font-mono font-medium text-ink">
            {created.tempPassword}
          </dd>
        </div>
      </dl>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="mt-3"
        onClick={copy}
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        {copied ? t.people.copied : t.people.copyCredentials}
      </Button>
    </div>
  );
}

export function CreatePersonForm() {
  const t = useT();
  const [state, formAction, pending] = useActionState<
    CreatePersonState,
    FormData
  >(createPersonAction, null);

  return (
    <div className="space-y-4">
      {state?.created ? <CredentialReveal created={state.created} /> : null}

      <form action={formAction} className="space-y-4">
        {state?.error ? <Alert tone="error">{state.error}</Alert> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="full_name">{t.people.fullName}</Label>
            <Input
              id="full_name"
              name="full_name"
              placeholder="Aziz Karimov"
              required
              minLength={2}
            />
          </div>
          <div>
            <Label htmlFor="role">{t.people.roleLabel}</Label>
            <Select id="role" name="role" defaultValue="student">
              <option value="student">{t.nav.roles.student}</option>
              <option value="teacher">{t.nav.roles.teacher}</option>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="email">Email (their login)</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="name@email.com"
              required
            />
          </div>
          <div>
            <Label htmlFor="phone">Phone (optional)</Label>
            <Input id="phone" name="phone" placeholder="+998 …" />
          </div>
        </div>

        <Button type="submit" disabled={pending}>
          {pending ? t.common.creating : t.people.createAccount}
        </Button>
      </form>
    </div>
  );
}
