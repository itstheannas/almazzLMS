import { cn } from "@/lib/utils";

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-field border border-line bg-white px-3 text-sm text-ink placeholder:text-ink-faint",
        "transition-colors focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100",
        "disabled:cursor-not-allowed disabled:bg-surface",
        className,
      )}
      {...props}
    />
  );
}
