import type { Metadata } from "next";
import { ScrollText } from "lucide-react";
import { requireRole } from "@/lib/permissions";
import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import { formatDayTime } from "@/lib/datetime";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import type { AuditLog, Profile } from "@/types/database";

export const metadata: Metadata = { title: "Audit log" };

function actionVariant(
  action: string,
): "success" | "warning" | "brand" | "neutral" {
  if (action.includes("booked") || action.includes("created")) return "success";
  if (action.includes("cancelled") || action.includes("deleted"))
    return "warning";
  if (action.includes("login") || action.includes("password")) return "brand";
  return "neutral";
}

export default async function AuditPage() {
  const { supabase } = await requireRole("admin");
  const { locale, t } = await getI18n();

  const { data } = await supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  const logs = (data ?? []) as AuditLog[];

  const actorIds = [
    ...new Set(logs.map((l) => l.actor_id).filter(Boolean)),
  ] as string[];
  let actors = new Map<string, Profile>();
  if (actorIds.length > 0) {
    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .in("id", actorIds);
    actors = new Map(
      ((profileData ?? []) as Profile[]).map((p) => [p.id, p]),
    );
  }

  return (
    <>
      <PageHeader
        title={t.audit.title}
        description={fill(t.audit.subtitle, { n: logs.length })}
      />
      {logs.length === 0 ? (
        <EmptyState title={t.audit.emptyTitle} description={t.audit.emptyBody} />
      ) : (
        <div className="overflow-hidden rounded-card border border-line bg-white shadow-card">
          <ul className="divide-y divide-line">
            {logs.map((log) => {
              const actor = log.actor_id ? actors.get(log.actor_id) : undefined;
              const meta = Object.entries(log.metadata ?? {})
                .filter(([, v]) => typeof v !== "object")
                .slice(0, 3)
                .map(([k, v]) => `${k}: ${String(v)}`)
                .join(" · ");
              return (
                <li
                  key={log.id}
                  className="flex flex-wrap items-center gap-3 px-4 py-3"
                >
                  <span className="flex h-8 w-8 shrink-0 rotate-45 items-center justify-center rounded-[26%] border border-brand-200 bg-brand-50">
                    <ScrollText className="h-3.5 w-3.5 -rotate-45 text-brand-700" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-ink">
                      <span className="font-medium">
                        {actor?.full_name ?? t.audit.system}
                      </span>{" "}
                      <span className="text-ink-faint">·</span>{" "}
                      <span className="text-ink-soft">{log.entity_type}</span>
                    </p>
                    {meta ? (
                      <p className="mt-0.5 truncate text-xs text-ink-faint">
                        {meta}
                      </p>
                    ) : null}
                  </div>
                  <Badge variant={actionVariant(log.action)}>{log.action}</Badge>
                  <span className="text-xs tabular-nums text-ink-faint">
                    {formatDayTime(log.created_at, locale)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}
