import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "brand",
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: "brand" | "accent";
  className?: string;
}) {
  return (
    <Card className={cn("relative overflow-hidden p-5", className)}>
      <div
        className={cn(
          "absolute -right-3 -top-3 flex h-14 w-14 rotate-45 items-center justify-center rounded-2xl",
          tone === "brand" ? "bg-brand-50" : "bg-accent-50",
        )}
      >
        <Icon
          className={cn(
            "h-5 w-5 -rotate-45",
            tone === "brand" ? "text-brand-500" : "text-accent-500",
          )}
        />
      </div>
      <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">
        {label}
      </p>
      <p className="mt-2 text-3xl font-bold tabular-nums text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs text-ink-faint">{hint}</p> : null}
    </Card>
  );
}
