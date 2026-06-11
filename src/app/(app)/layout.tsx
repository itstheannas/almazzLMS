import { requireUser } from "@/lib/permissions";
import { signOutAction } from "@/features/auth/actions";
import { AppShell } from "@/components/app/app-shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireUser();

  return (
    <AppShell
      role={profile.role}
      fullName={profile.full_name}
      signOutAction={signOutAction}
    >
      {children}
    </AppShell>
  );
}
