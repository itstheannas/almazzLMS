import { cn } from "@/lib/utils";

export function ZigzagStrip({
  className,
  height = 10,
}: {
  className?: string;
  height?: number;
}) {

  const tile = 28;
  return (
    <svg
      className={cn("block w-full", className)}
      style={{ height }}
      preserveAspectRatio="none"
      viewBox={`0 0 ${tile * 10} 20`}
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      {Array.from({ length: 10 }).map((_, i) => {
        const x = i * tile;
        return (
          <g key={i}>
            <path d={`M${x} 20 L${x + 12} 1 L${x + 24} 20 Z`} fill="#f49505" />
            <path
              d={`M${x + 14} 0 L${x + 26} 19 L${x + 28 + 10} 0 Z`}
              fill="#1860c6"
            />
          </g>
        );
      })}
    </svg>
  );
}

const FIELD = [
  { x: 8, y: 14, s: 26, r: -14, c: "#1860c6", o: 0.10 },
  { x: 78, y: 64, s: 18, r: 28, c: "#f49505", o: 0.14 },
  { x: 30, y: 78, s: 14, r: 90, c: "#1860c6", o: 0.08 },
  { x: 66, y: 10, s: 12, r: 160, c: "#f49505", o: 0.12 },
  { x: 90, y: 30, s: 22, r: -40, c: "#1860c6", o: 0.07 },
  { x: 46, y: 40, s: 10, r: 12, c: "#f49505", o: 0.10 },
];

export function TriangleField({ className }: { className?: string }) {
  return (
    <svg
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      {FIELD.map((t, i) => (
        <path
          key={i}
          d={`M0 ${t.s} L${t.s / 2} 0 L${t.s} ${t.s} Z`}
          fill={t.c}
          opacity={t.o}
          transform={`translate(${t.x} ${t.y}) rotate(${t.r} ${t.s / 2} ${t.s / 2})`}
        />
      ))}
    </svg>
  );
}
