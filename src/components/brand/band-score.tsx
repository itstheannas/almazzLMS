import { cn } from "@/lib/utils";

const SIZES = {
  sm: { box: "h-8 w-8", text: "text-[11px]" },
  md: { box: "h-11 w-11", text: "text-sm" },
  lg: { box: "h-16 w-16", text: "text-xl" },
} as const;

const TONES = {
  brand: "bg-brand-600 text-white",
  accent: "bg-accent-500 text-white",
  outline: "border-2 border-brand-200 bg-white text-brand-700",
  muted: "bg-brand-50 text-brand-400",
} as const;

export function BandDiamond({
  value,
  size = "md",
  tone = "brand",
  className,
  label,
}: {
  value: string | number | null | undefined;
  size?: keyof typeof SIZES;
  tone?: keyof typeof TONES;
  className?: string;
  label?: string;
}) {
  const s = SIZES[size];
  const display =
    value === null || value === undefined || value === ""
      ? "–"
      : typeof value === "number"
        ? value.toFixed(1)
        : value;

  return (
    <span
      className={cn("inline-flex flex-col items-center gap-1.5", className)}
      title={label}
    >
      <span
        className={cn(
          "flex rotate-45 items-center justify-center rounded-[22%] shadow-sm",
          s.box,
          TONES[tone],
        )}
      >
        <span className={cn("-rotate-45 font-semibold tabular-nums", s.text)}>
          {display}
        </span>
      </span>
      {label ? (
        <span className="text-[10px] font-medium uppercase tracking-wide text-ink-faint">
          {label}
        </span>
      ) : null}
    </span>
  );
}
