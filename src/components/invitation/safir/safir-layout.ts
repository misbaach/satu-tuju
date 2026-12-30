import type { CSSProperties } from "react";

/**
 * Safir is drawn on the designer's 1080 px wide canvas: every position and size below is
 * in canvas pixels, and safir.css turns them into `calc(n * var(--u))`, where --u is one
 * canvas pixel at the column's real width. The numbers come from the After Effects
 * reference videos (final frames for positions, frames every 0.125 s for timings).
 */

/** Theme files in public/themes/safir. */
export const SAFIR_ASSET = "/themes/safir";

/**
 * One entrance (safir.css `sf-in`): from this offset, tilt, scale, blur and opacity to the
 * layer's resting place. Seconds count from the moment its scene starts playing.
 */
export interface Motion {
  /** Delay, s. */
  readonly t?: number;
  /** Duration, s. */
  readonly d?: number;
  /** Start offset, canvas px. */
  readonly dx?: number;
  readonly dy?: number;
  /** Start tilt, deg. */
  readonly r?: number;
  /** Start scale (both axes, or one each). */
  readonly s?: number;
  readonly sx?: number;
  readonly sy?: number;
  /** Start blur, canvas px. */
  readonly b?: number;
  /** Start opacity (default 0). */
  readonly o0?: number;
  /** Easing (default ease-out quad, which the tracked photo paths matched). */
  readonly e?: string;
  /** transform-origin. */
  readonly asal?: string;
  /** "pantul" overshoot (profile photos): how far past the end it swings, px and deg. */
  readonly ox?: number;
  readonly or?: number;
}

const UNITS: Readonly<Record<string, string>> = {
  t: "s",
  d: "s",
  r: "deg",
  or: "deg",
};

export function motion(m: Motion | undefined): CSSProperties {
  if (!m) return {};
  const vars: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(m)) {
    if (value === undefined) continue;
    vars[`--sf-${key}`] =
      typeof value === "number" ? `${value}${UNITS[key] ?? ""}` : value;
  }
  return vars as CSSProperties;
}

/** An absolutely placed layer: left, top, width and (optional) height in canvas px. */
export function at(
  x: number,
  y: number,
  w: number,
  h?: number,
  m?: Motion,
): CSSProperties {
  return {
    "--sf-x": x,
    "--sf-y": y,
    "--sf-w": w,
    ...(h === undefined ? {} : { "--sf-lh": h }),
    ...motion(m),
  } as CSSProperties;
}

/** A scene's height in canvas px (its aspect ratio at any width). */
export function sceneHeight(h: number): CSSProperties {
  return { "--sf-sh": h } as CSSProperties;
}

/** "Dani & Rinita" -> ["Dani", "Rinita"]; a title without "&" stays whole. */
export function splitCouple(title: string): readonly [string, string | null] {
  const match = /^(.+?)\s*&\s*(.+)$/.exec(title.trim());
  return match?.[1] && match[2] ? [match[1], match[2]] : [title.trim(), null];
}

/** "D&R" for the wax seal: the opening's own title when short, else the initials. */
export function monogram(openingTitle: string, coupleTitle: string): string {
  const own = openingTitle.trim();
  if (own && own.length <= 5) return own;
  const [first, second] = splitCouple(coupleTitle);
  const initial = (name: string) => name.trim().charAt(0).toUpperCase();
  return second ? `${initial(first)}&${initial(second)}` : initial(first);
}

/** "Minggu, 13 Desember 2026" -> ["Minggu", "13 Desember 2026"]. */
export function splitDay(dateText: string): readonly [string, string] {
  const comma = dateText.indexOf(",");
  if (comma < 0) return ["", dateText.trim()];
  return [dateText.slice(0, comma).trim(), dateText.slice(comma + 1).trim()];
}

/** "2027-11-01" -> "01 / 11 / 2027", as on the design's cards. */
export function slashDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return [day, month, year].join(" / ");
}

export function paragraphs(body: string): string[] {
  return body
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}
