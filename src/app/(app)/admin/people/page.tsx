import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/permissions";
import { getI18n } from "@/lib/i18n/server";
import { formatDate } from "@/lib/datetime";
import { fill } from "@/lib/i18n/config";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CreatePersonForm } from "@/features/people/components/create-person-form";
import { setUserStatusAction } from "@/features/people/actions";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types/database";

export const metadata: Metadata = { title: "People" };

const FILTERS = ["all", "student", "teacher", "admin"] as const;

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { supabase, user } = await requireRole("admin");
  const { t, locale } = await getI18n();
  const { role: rawRole } = await searchParams;
  const filter = (FILTERS as readonly string[]).includes(rawRole ?? "")
    ? (rawRole as (typeof FILTERS)[number])
    : "all";
  const filterLabel: Record<(typeof FILTERS)[number], string> = {
    all: t.people.everyone,
    student: t.people.students,
    teacher: t.people.teachers,
    admin: t.people.admins,
  };

  let query = supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });
  if (filter !== "all") query = query.eq("role", filter);

  const { data } = await query;
  const people = (data ?? []) as Profile[];

  return (
    <>
      <PageHeader
        title={t.people.title}
        description={t.people.subtitle}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
        <Card className="self-start">
          <CardHeader>
            <CardTitle>{t.people.newAccount}</CardTitle>
          </CardHeader>
          <CardContent>
            <CreatePersonForm />
          </CardContent>
        </Card>

        <div>
          <div className="mb-4 flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <Link
                key={f}
                href={f === "all" ? "/admin/people" : `/admin/people?role=${f}`}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                  filter === f
                    ? "bg-brand-600 text-white"
                    : "bg-white text-ink-soft shadow-sm hover:bg-brand-50",
                )}
              >
                {filterLabel[f]}
              </Link>
            ))}
          </div>

          <Card>
            <CardContent className="divide-y divide-line pt-5">
              {people.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-faint">
                  {t.people.noMatch}
                </p>
              ) : (
                people.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white",
                        p.role === "admin"
                          ? "bg-brand-900"
                          : p.role === "teacher"
                            ? "bg-brand-600"
                            : "bg-accent-500",
                      )}
                    >
                      {p.full_name
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((x) => x[0]?.toUpperCase())
                        .join("")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {p.full_name}
                        {p.id === user.id ? (
                          <span className="ml-1 text-xs text-ink-faint">
                            (you)
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-ink-faint">
                        {p.email}
                        {p.phone ? ` · ${p.phone}` : ""}
                      </p>
                    </div>
                    <div className="hidden text-right sm:block">
                      <Badge
                        variant={p.role === "student" ? "accent" : "brand"}
                      >
                        {t.nav.roles[p.role]}
                      </Badge>
                      <p className="mt-1 text-[10px] text-ink-faint">
                        {fill(t.people.joined, { date: formatDate(p.created_at, locale) })}
                      </p>
                    </div>
                    <Badge
                      variant={p.status === "active" ? "success" : "neutral"}
                    >
                      {p.status}
                    </Badge>
                    {p.id !== user.id ? (
                      <form action={setUserStatusAction}>
                        <input type="hidden" name="id" value={p.id} />
                        <input
                          type="hidden"
                          name="status"
                          value={p.status === "active" ? "inactive" : "active"}
                        />
                        <Button variant="ghost" size="sm" type="submit">
                          {p.status === "active" ? t.people.deactivate : t.people.activate}
                        </Button>
                      </form>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
