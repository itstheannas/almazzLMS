import { CalendarClock } from "lucide-react";
import { dueInfo } from "@/lib/datetime";
import { Badge } from "@/components/ui/badge";

export function DueChip({ dueAt }: { dueAt: string | null }) {
  const { label, urgency } = dueInfo(dueAt);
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
