import {
  BookMarked,
  ExternalLink,
  FileText,
  Headphones,
  Library,
  Link2,
  MonitorPlay,
  Paperclip,
  Sparkles,
} from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { deleteResourceAction } from "@/features/resources/actions";
import { ResourceForm } from "@/features/resources/components/resource-form";
import { getI18n } from "@/lib/i18n/server";
import { Badge } from "@/components/ui/badge";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { EmptyState } from "@/components/ui/empty-state";
import { fill } from "@/lib/i18n/config";
import type { Profile, Resource } from "@/types/database";

const TYPE_ICONS: Record<Resource["resource_type"], typeof FileText> = {
  pdf: FileText,
  link: Link2,
  vocab: BookMarked,
  model_answer: Sparkles,
  slides: MonitorPlay,
  audio: Headphones,
  file: Paperclip,
  other: Library,
};

export async function ResourcesTab({
  supabase,
  courseId,
  isStaff,
}: {
  supabase: SupabaseClient;
  courseId: string;
  isStaff: boolean;
}) {
  const { locale, t } = await getI18n();
  const { data } = await supabase
    .from("resources")
    .select("*")
    .eq("course_id", courseId)
    .order("created_at", { ascending: false });
  const resources = (data ?? []) as Resource[];

  let authors = new Map<string, Profile>();
  const authorIds = [
    ...new Set(resources.map((r) => r.created_by).filter(Boolean)),
  ] as string[];
  if (isStaff && authorIds.length > 0) {
    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .in("id", authorIds);
    authors = new Map(
      ((profileData ?? []) as Profile[]).map((p) => [p.id, p]),
    );
  }

  return (
    <div className="space-y-6">
      {isStaff ? (
        <details
          className="rounded-card border border-dashed border-brand-200 bg-brand-50/40 open:border-solid open:bg-white"
          open={resources.length === 0}
        >
          <summary className="flex cursor-pointer select-none items-center gap-2 px-4 py-3 text-sm font-medium text-brand-700 [&::-webkit-details-marker]:hidden">
            <Library className="h-4 w-4" />
            {t.resources.form.title}
          </summary>
          <div className="border-t border-line p-4">
            <ResourceForm courseId={courseId} />
          </div>
        </details>
      ) : null}

      {resources.length === 0 ? (
        <EmptyState
          title={t.resources.emptyTitle}
          description={isStaff ? t.resources.emptyStaff : t.resources.emptyStudent}
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {resources.map((resource) => {
            const Icon = TYPE_ICONS[resource.resource_type] ?? Library;
            const author = resource.created_by
              ? authors.get(resource.created_by)
              : undefined;
            return (
              <li
                key={resource.id}
                className="group flex flex-col overflow-hidden rounded-card border border-line bg-white shadow-card transition-shadow hover:shadow-card-lg"
              >
                <div className="flex flex-1 items-start gap-4 px-4 py-4">
                  <span className="flex h-11 w-11 shrink-0 rotate-45 items-center justify-center rounded-[26%] border-2 border-brand-200 bg-brand-50">
                    <Icon className="h-5 w-5 -rotate-45 text-brand-700" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug text-ink">
                      {resource.title}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-faint">
                      <span>{t.labels.resourceTypes[resource.resource_type]}</span>
                      {resource.skill ? (
                        <Badge variant="outline">
                          {t.labels.skills[resource.skill as keyof typeof t.labels.skills]}
                        </Badge>
                      ) : null}
                    </p>
                    {resource.description ? (
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink-soft">
                        {resource.description}
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-line bg-surface/50 px-4 py-2.5">
                  {resource.url ? (
                    <a
                      href={resource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:text-brand-800"
                    >
                      <ExternalLink className="h-4 w-4" />
                      {t.resources.openCta}
                    </a>
                  ) : (
                    <span className="text-xs text-ink-faint">—</span>
                  )}
                  {isStaff ? (
                    <span className="flex items-center gap-3">
                      {author ? (
                        <span className="text-[11px] text-ink-faint">
                          {fill(t.resources.addedBy, {
                            name: author.full_name,
                            when: new Date(resource.created_at).toLocaleDateString(
                              locale,
                            ),
                          })}
                        </span>
                      ) : null}
                      <form action={deleteResourceAction}>
                        <input type="hidden" name="resource_id" value={resource.id} />
                        <input type="hidden" name="course_id" value={courseId} />
                        <ConfirmButton
                          variant="ghost"
                          size="sm"
                          type="submit"
                          message={fill(t.resources.deleteConfirm, {
                            title: resource.title,
                          })}
                          className="text-ink-faint hover:text-red-600"
                        >
                          {t.common.delete}
                        </ConfirmButton>
                      </form>
                    </span>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
