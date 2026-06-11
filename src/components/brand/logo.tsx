import { cn } from "@/lib/utils";

type LogoVariant = "color" | "on-blue" | "mono-dark" | "mono-light";

const PALETTE: Record<LogoVariant, { letter: string; swoosh: string }> = {
  color: { letter: "#1860c6", swoosh: "#f49505" },
  "on-blue": { letter: "#ffffff", swoosh: "#f49505" },
  "mono-dark": { letter: "#171717", swoosh: "#171717" },
  "mono-light": { letter: "#ffffff", swoosh: "#ffffff" },
};

export function AlmazzIcon({
  className,
  color = "#1860c6",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M50 2 L97 96 L50 70 L3 96 Z M42 30 L58 30 L66 40 L50 58 L34 40 Z"
        fill={color}
        fillRule="evenodd"
      />
    </svg>
  );
}

export function AlmazzLogo({
  className,
  variant = "color",
}: {
  className?: string;
  variant?: LogoVariant;
}) {
  const c = PALETTE[variant];
  return (
    <svg
      viewBox="0 0 372 120"
      className={className}
      role="img"
      aria-label="Almazz"
      xmlns="http://www.w3.org/2000/svg"
    >

      <path
        d="M46 14 L86 94 L46 72 L6 94 Z M39.2 38 L52.8 38 L59.6 46.5 L46 61.8 L32.4 46.5 Z"
        fill={c.letter}
        fillRule="evenodd"
      />

      <text
        x="96"
        y="96"
        fontFamily="var(--font-poppins), Poppins, sans-serif"
        fontSize="92"
        fontWeight="700"
        letterSpacing="-4"
        fill={c.letter}
        textLength="258"
        lengthAdjust="spacingAndGlyphs"
      >
        lmazz
      </text>

      <path
        d="M64 42
           C 130 8, 232 4, 312 26
           L 318 14
           C 326 24, 330 32, 330 42
           C 322 40, 312 38, 304 38
           L 310 30
           C 234 12, 138 16, 70 46
           Z"
        fill={c.swoosh}
      />
    </svg>
  );
}

export function AlmazzLockup({
  className,
  variant = "color",
  iconClassName = "h-8 w-8",
  textClassName = "text-lg font-bold tracking-tight",
}: {
  className?: string;
  variant?: LogoVariant;
  iconClassName?: string;
  textClassName?: string;
}) {
  const c = PALETTE[variant];
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <AlmazzIcon className={iconClassName} color={c.letter} />
      <span className={textClassName} style={{ color: c.letter }}>
        Almazz
      </span>
    </span>
  );
}
