"use server";

import { redirect } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { getCanonicalOrigin } from "@/lib/security/origin";
import { safeInternalPath } from "@/lib/security/redirect";
import { ROLE_HOME } from "@/lib/permissions";
import {
  signInSchema,
  resetRequestSchema,
  updatePasswordSchema,
} from "@/lib/validation/auth";
import type { AppRole } from "@/types/database";

export type AuthFormState = {
  error?: string;
  success?: string;
} | null;

export async function signInAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { t } = await getI18n();
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.auth.checkDetails };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error || !data.user) {
    return { error: t.auth.incorrect };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", data.user.id)
    .single<{ role: AppRole; status: string }>();

  if (!profile || profile.status !== "active") {
    await supabase.auth.signOut();
    return {
      error:
        t.auth.inactiveLong,
    };
  }

  const next = safeInternalPath(formData.get("next"));
  redirect(next ?? ROLE_HOME[profile.role]);
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function requestPasswordResetAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { t } = await getI18n();
  const parsed = resetRequestSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.auth.checkEmail };
  }

  const origin = await getCanonicalOrigin();
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=/update-password`,
  });

  return {
    success:
      t.auth.resetSentLong,
  };
}

export async function updatePasswordAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { t } = await getI18n();
  const parsed = updatePasswordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.auth.checkPassword };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { error: t.auth.updateFailed };
  }
  return { success: t.auth.passwordUpdated };
}
