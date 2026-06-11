export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function overallBand(
  ta: number | null,
  cc: number | null,
  lr: number | null,
  gra: number | null,
): number | null {
  if (ta == null || cc == null || lr == null || gra == null) return null;
  const avg = (ta + cc + lr + gra) / 4;
  const whole = Math.floor(avg);
  const frac = avg - whole;
  if (frac < 0.25) return whole;
  if (frac < 0.75) return whole + 0.5;
  return whole + 1;
}

export const BAND_STEPS: number[] = Array.from(
  { length: 17 },
  (_, i) => 1 + i * 0.5,
);

export function isValidBand(value: number): boolean {
  return value >= 0 && value <= 9 && Number.isInteger(value * 2);
}
