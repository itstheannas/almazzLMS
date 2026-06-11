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
import { useI18n } from "@/lib/i18n/client";
import { LocaleSwitcher } from "@/components/app/locale-switcher";
import { cn } from "@/lib/utils";
import type { AppRole } from "@/types/database";
import type { Dict } from "@/lib/i18n/dictionaries/en";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
};

function navFor(role: AppRole, t: Dict): NavItem[] {
  if (role === "admin") {
    return [
      { href: "/admin", label: t.nav.overview, icon: LayoutDashboard, exact: true },
      { href: "/courses", label: t.nav.courses, icon: GraduationCap },
      { href: "/admin/people", label: t.nav.people, icon: Users },
    ];
  }
  if (role === "teacher") {
    return [
      { href: "/teacher", label: t.nav.overview, icon: LayoutDashboard, exact: true },
      { href: "/courses", label: t.nav.myCourses, icon: GraduationCap },
    ];
  }
  return [
    { href: "/student", label: t.nav.overview, icon: LayoutDashboard, exact: true },
    { href: "/courses", label: t.nav.myCourse, icon: GraduationCap },
  ];
}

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
  const { locale, t } = useI18n();

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-2 pt-6">
        <Link href="/dashboard" onClick={onNavigate} className="block w-36">
          <AlmazzLogo variant="on-blue" className="w-full" />
        </Link>
      </div>

      <nav className="mt-4 flex-1 space-y-1 px-3">
        {navFor(role, t).map((item) => {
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
              {t.nav.roadmapTitle}
            </p>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-brand-200">
            {t.nav.roadmapBody}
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
            <p className="text-[11px] text-brand-300">{t.nav.roles[role]}</p>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              title={t.common.signOut}
              className="rounded-field p-2 text-brand-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      <div className="px-5 pb-4">
        <LocaleSwitcher current={locale} tone="dark" />
      </div>
      <ZigzagStrip className="opacity-30" height={8} />
    </div>
  );
}

function MobileHeader({ onOpen }: { onOpen: () => void }) {
  const { t } = useI18n();
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white px-4 py-3 lg:hidden">
      <Link href="/dashboard" className="block w-28">
        <AlmazzLogo className="w-full" />
      </Link>
      <button
        onClick={onOpen}
        className="rounded-field p-2 text-ink-soft hover:bg-surface"
        aria-label={t.nav.openMenu}
      >
        <Menu className="h-5 w-5" />
      </button>
    </header>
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

      <MobileHeader onOpen={() => setOpen(true)} />

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            className="absolute inset-0 bg-brand-950/50"
            onClick={() => setOpen(false)}
            aria-label=""
          />
          <div className="absolute inset-y-0 left-0 w-[280px] animate-fade-in bg-brand-900 shadow-card-lg">
            <button
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-field p-2 text-brand-200 hover:bg-white/10 hover:text-white"
              aria-label="x"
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
