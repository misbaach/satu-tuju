/**
 * How much the invitation moves. "standard": a calm, still page (the opening effect a
 * theme sets still plays). "full": sections and photos animate in as guests scroll, the
 * cover photo drifts slowly, ornaments sway and the "Buka Undangan" screen lifts away.
 * Everything is CSS (see components/invitation/motion.css): no video, a few KB at most,
 * and nothing moves for guests whose phone asks for reduced motion.
 */
export const MOTION_LEVELS = ["standard", "full"] as const;
export type MotionLevel = (typeof MOTION_LEVELS)[number];

export const MOTION_LABELS: Readonly<Record<MotionLevel, string>> = {
  standard: "Standard Motion",
  full: "Full Motion",
};

export function isMotionLevel(
  value: string | null | undefined,
): value is MotionLevel {
  return (MOTION_LEVELS as readonly (string | null | undefined)[]).includes(
    value,
  );
}
