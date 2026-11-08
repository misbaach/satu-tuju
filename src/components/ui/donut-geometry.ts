export const DONUT_RADIUS = 42;
export const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

/** Path length of one donut segment; 0 when the value is 0. */
export function donutSegmentLength(
  value: number,
  total: number,
  { gap = 2, min = 1 }: { readonly gap?: number; readonly min?: number } = {},
): number {
  if (value <= 0) return 0;
  return Math.max(
    (value / Math.max(total, 1)) * DONUT_CIRCUMFERENCE - gap,
    min,
  );
}
