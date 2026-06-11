import { cn } from "@/lib/utils";

export function Alert({
  tone = "info",
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  tone?: "info" | "success" | "error";
}) {
  const tones = {
    info: "border-brand-200 bg-brand-50 text-brand-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    error: "border-red-200 bg-red-50 text-red-800",
  };
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-field border px-4 py-3 text-sm",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
