import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { requireRole } from "@/lib/permissions";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CreatePersonForm } from "@/features/people/components/create-person-form";
import { setUserStatusAction } from "@/features/people/actions";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types/database";

export const metadata: Metadata = { title: "People" };

const FILTERS = [
  { value: "all", label: "Everyone" },
  { value: "student", label: "Students" },
  { value: "teacher", label: "Teachers" },
  { value: "admin", label: "Admins" },
] as const;

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { supabase, user } = await requireRole("admin");
  const { role: rawRole } = await searchParams;
  const filter = FILTERS.some((f) => f.value === rawRole)
    ? (rawRole as (typeof FILTERS)[number]["value"])
    : "all";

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
        title="People"
        description="Create accounts for teachers and students, and manage access."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
        <Card className="self-start">
          <CardHeader>
            <CardTitle>New account</CardTitle>
          </CardHeader>
          <CardContent>
            <CreatePersonForm />
          </CardContent>
        </Card>

        <div>
          <div className="mb-4 flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <Link
                key={f.value}
                href={
                  f.value === "all"
                    ? "/admin/people"
                    : `/admin/people?role=${f.value}`
                }
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                  filter === f.value
                    ? "bg-brand-600 text-white"
                    : "bg-white text-ink-soft shadow-sm hover:bg-brand-50",
                )}
              >
                {f.label}
              </Link>
            ))}
          </div>

          <Card>
            <CardContent className="divide-y divide-line pt-5">
              {people.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-faint">
                  No accounts match this filter yet.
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
                        className="capitalize"
                      >
                        {p.role}
                      </Badge>
                      <p className="mt-1 text-[10px] text-ink-faint">
                        joined {format(new Date(p.created_at), "d MMM yyyy")}
                      </p>
                    </div>
                    <Badge
                      variant={p.status === "active" ? "success" : "neutral"}
                      className="capitalize"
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
                          {p.status === "active" ? "Deactivate" : "Activate"}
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
