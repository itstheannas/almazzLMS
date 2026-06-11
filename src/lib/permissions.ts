import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { AppRole, Profile } from "@/types/database";

export const ROLE_HOME: Record<AppRole, string> = {
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
};

export async function getSessionProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null };

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  return { supabase, user, profile };
}

export async function requireUser() {
  const ctx = await getSessionProfile();
  if (!ctx.user || !ctx.profile) redirect("/login");
  if (ctx.profile.status !== "active") redirect("/login?reason=inactive");
  return { supabase: ctx.supabase, user: ctx.user, profile: ctx.profile };
}

export async function requireRole(...roles: AppRole[]) {
  const ctx = await requireUser();
  if (!roles.includes(ctx.profile.role)) {
    redirect(ROLE_HOME[ctx.profile.role]);
  }
  return ctx;
}
