import {
  BookMarked,
  BookOpen,
  Headphones,
  Layers,
  Mic,
  PenLine,
  SpellCheck,
  Target,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SKILL_ICONS: Record<string, LucideIcon> = {
  listening: Headphones,
  reading: BookOpen,
  writing: PenLine,
  speaking: Mic,
  grammar: SpellCheck,
  vocabulary: BookMarked,
  strategy: Target,
  mixed: Layers,
};

export function SkillChip({
  skill,
  size = "md",
  tone = "brand",
  className,
}: {
  skill: string;
  size?: "sm" | "md";
  tone?: "brand" | "accent" | "onDark";
  className?: string;
}) {
  const Icon = SKILL_ICONS[skill] ?? Layers;
  return (
    <span
      className={cn(
        "flex shrink-0 rotate-45 items-center justify-center rounded-[26%] transition-colors",
        size === "sm" ? "h-8 w-8" : "h-10 w-10",
        tone === "brand" && "bg-brand-50 text-brand-600",
        tone === "accent" && "bg-accent-50 text-accent-600",
        tone === "onDark" && "bg-white/10 text-accent-400",
        className,
      )}
      aria-hidden="true"
    >
      <Icon
        className={cn("-rotate-45", size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]")}
        strokeWidth={2.1}
      />
    </span>
  );
}
