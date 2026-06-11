import { Megaphone, Trash2 } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { deleteAnnouncementAction } from "@/features/announcements/actions";
import { AnnouncementForm } from "@/features/announcements/components/announcement-form";
import { formatDayTime } from "@/lib/datetime";
import { getI18n } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/config";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { EmptyState } from "@/components/ui/empty-state";
import type { Announcement, Profile } from "@/types/database";

export async function AnnouncementsTab({
  supabase,
  courseId,
  isStaff,
}: {
  supabase: SupabaseClient;
  courseId: string;
  isStaff: boolean;
}) {
  const { data } = await supabase
    .from("announcements")
    .select("*")
    .eq("course_id", courseId)
    .order("published_at", { ascending: false });
  const announcements = (data ?? []) as Announcement[];

  const authorIds = [
    ...new Set(announcements.map((a) => a.created_by).filter(Boolean)),
  ] as string[];
  let authors: Profile[] = [];
  if (authorIds.length > 0) {
    const { data: profs } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", authorIds);
    authors = (profs ?? []) as Profile[];
  }
  const nameOf = (id: string | null) =>
    authors.find((a) => a.id === id)?.full_name ?? "Almazz";
  const { locale, t } = await getI18n();

  return (
    <div className="space-y-6">
      {isStaff ? (
        <details className="rounded-card border border-dashed border-brand-200 bg-brand-50/40 open:border-solid open:bg-white">
          <summary className="flex cursor-pointer select-none items-center gap-2 px-4 py-3 text-sm font-medium text-brand-700 [&::-webkit-details-marker]:hidden">
            <Megaphone className="h-4 w-4" />
            {t.announcements.post}
          </summary>
          <div className="border-t border-line p-4">
            <AnnouncementForm courseId={courseId} />
          </div>
        </details>
      ) : null}

      {announcements.length === 0 ? (
        <EmptyState
          title={t.announcements.emptyTitle}
          description={isStaff ? t.announcements.emptyStaff : t.announcements.emptyStudent}
        />
      ) : (
        <ul className="space-y-4">
          {announcements.map((a, i) => (
            <li
              key={a.id}
              className="relative animate-fade-up overflow-hidden rounded-card border border-line bg-white p-5 shadow-card"
              style={{ animationDelay: `${Math.min(i, 6) * 50}ms` }}
            >
              <span className="absolute inset-y-0 left-0 w-1 bg-accent-500" />
              <div className="flex items-start gap-3 pl-2">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-ink">{a.title}</h3>
                  <p className="mt-1 text-xs text-ink-faint">
                    {nameOf(a.created_by)} · {formatDayTime(a.published_at, locale)}
                  </p>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                    {a.body}
                  </p>
                </div>
                {isStaff ? (
                  <form action={deleteAnnouncementAction}>
                    <input type="hidden" name="announcement_id" value={a.id} />
                    <input type="hidden" name="course_id" value={courseId} />
                    <ConfirmButton
                      variant="ghost"
                      size="sm"
                      type="submit"
                      message={fill(t.announcements.deleteConfirm, { title: a.title })}
                      className="text-ink-faint hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </ConfirmButton>
                  </form>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
