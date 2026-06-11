import { CalendarClock } from "lucide-react";
import { dueInfo } from "@/lib/datetime";
import { getI18n } from "@/lib/i18n/server";
import { Badge } from "@/components/ui/badge";

export async function DueChip({ dueAt }: { dueAt: string | null }) {
  const { locale, t } = await getI18n();
  const { label, urgency } = dueInfo(dueAt, locale, t.homework.due, t.units);
  const variant =
    urgency === "overdue"
      ? "danger"
      : urgency === "soon"
        ? "accent"
        : urgency === "later"
          ? "brand"
          : "outline";
  return (
    <Badge variant={variant} className="gap-1">
      <CalendarClock className="h-3 w-3" />
      {label}
    </Badge>
  );
}
