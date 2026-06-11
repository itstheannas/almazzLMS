import { redirect } from "next/navigation";
import { requireUser, ROLE_HOME } from "@/lib/permissions";

export default async function DashboardPage() {
  const { profile } = await requireUser();
  redirect(ROLE_HOME[profile.role]);
}
