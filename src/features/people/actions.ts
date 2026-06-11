"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/permissions";
import { getI18n } from "@/lib/i18n/server";
import { createServiceClient } from "@/lib/supabase/admin";
import { createPersonSchema } from "@/lib/validation/people";

export type CreatePersonState = {
  error?: string;
  created?: {
    fullName: string;
    email: string;
    tempPassword: string;
    role: "teacher" | "student";
  };
} | null;

function generateTempPassword() {

  const chunk = () =>
    randomBytes(3).toString("base64url").replace(/[-_]/g, "x").slice(0, 4);
  return `Almazz-${chunk()}-${chunk()}`;
}

export async function createPersonAction(
  _prev: CreatePersonState,
  formData: FormData,
): Promise<CreatePersonState> {
  const { t } = await getI18n();
  await requireRole("admin");

  const parsed = createPersonSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    role: formData.get("role"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? t.forms.checkForm };
  }

  const d = parsed.data;
  const tempPassword = generateTempPassword();

  const service = createServiceClient();
  const { error } = await service.auth.admin.createUser({
    email: d.email,
    password: tempPassword,
    email_confirm: true,
    user_metadata: {
      full_name: d.full_name,
      role: d.role,
      phone: d.phone || null,
    },
  });

  if (error) {
    if (/already/i.test(error.message)) {
      return { error: t.people.emailExists };
    }
    return { error: t.people.createFailed };
  }

  revalidatePath("/admin/people");
  return {
    created: {
      fullName: d.full_name,
      email: d.email,
      tempPassword,
      role: d.role,
    },
  };
}

export async function setUserStatusAction(formData: FormData) {
  const { supabase, user } = await requireRole("admin");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !["active", "inactive"].includes(status)) return;
  if (id === user.id) return;

  await supabase.from("profiles").update({ status }).eq("id", id);
  revalidatePath("/admin/people");
}
