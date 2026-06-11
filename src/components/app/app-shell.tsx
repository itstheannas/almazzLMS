"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { AlmazzLogo, AlmazzIcon } from "@/components/brand/logo";
import { ZigzagStrip } from "@/components/brand/triangles";
import { cn } from "@/lib/utils";
import type { AppRole } from "@/types/database";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
};

const NAV: Record<AppRole, NavItem[]> = {
  admin: [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/courses", label: "Courses", icon: GraduationCap },
    { href: "/admin/people", label: "People", icon: Users },
  ],
  teacher: [
    { href: "/teacher", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/courses", label: "My courses", icon: GraduationCap },
  ],
  student: [
    { href: "/student", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/courses", label: "My course", icon: GraduationCap },
  ],
};

const ROLE_LABEL: Record<AppRole, string> = {
  admin: "Administrator",
  teacher: "Teacher",
  student: "Student",
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function SidebarBody({
  role,
  fullName,
  signOutAction,
  onNavigate,
}: {
  role: AppRole;
  fullName: string;
  signOutAction: () => Promise<void>;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-2 pt-6">
        <Link href="/dashboard" onClick={onNavigate} className="block w-36">
          <AlmazzLogo variant="on-blue" className="w-full" />
        </Link>
      </div>

      <nav className="mt-4 flex-1 space-y-1 px-3">
        {NAV[role].map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "relative flex items-center gap-3 rounded-field px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-white/10 text-white"
                  : "text-brand-200 hover:bg-white/5 hover:text-white",
              )}
            >
              {active ? (
                <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-accent-500" />
              ) : null}
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-5 pb-3">
        <div className="rounded-card bg-white/5 p-4">
          <div className="flex items-center gap-2">
            <AlmazzIcon className="h-4 w-4" color="#f49505" />
            <p className="text-xs font-semibold text-white">
              Roadmap: homework &amp; CDI practice
            </p>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-brand-200">
            Lessons, daily homework and the computer-delivered IELTS workspace
            arrive in the next phases.
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-500 text-xs font-bold text-white">
            {initials(fullName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">
              {fullName}
            </p>
            <p className="text-[11px] text-brand-300">{ROLE_LABEL[role]}</p>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              title="Sign out"
              className="rounded-field p-2 text-brand-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      <ZigzagStrip className="opacity-30" height={8} />
    </div>
  );
}

export function AppShell({
  role,
  fullName,
  signOutAction,
  children,
}: {
  role: AppRole;
  fullName: string;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen lg:flex">

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] bg-brand-900 lg:block">
        <SidebarBody
          role={role}
          fullName={fullName}
          signOutAction={signOutAction}
        />
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white px-4 py-3 lg:hidden">
        <Link href="/dashboard" className="block w-28">
          <AlmazzLogo className="w-full" />
        </Link>
        <button
          onClick={() => setOpen(true)}
          className="rounded-field p-2 text-ink-soft hover:bg-surface"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            className="absolute inset-0 bg-brand-950/50"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          />
          <div className="absolute inset-y-0 left-0 w-[280px] animate-fade-in bg-brand-900 shadow-card-lg">
            <button
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-field p-2 text-brand-200 hover:bg-white/10 hover:text-white"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarBody
              role={role}
              fullName={fullName}
              signOutAction={signOutAction}
              onNavigate={() => setOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <main className="min-w-0 flex-1 lg:ml-[260px]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10">
          {children}
        </div>
      </main>
    </div>
  );
}
