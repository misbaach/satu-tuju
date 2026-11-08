import "./opening-effects.css";
import type { CSSProperties } from "react";
import type { OpeningEffect, Theme } from "@/domain/invitation/theme";
import { StorageImage } from "./storage-image";

/** How many particles each intensity step draws ("Sangat sedikit" … "Sangat banyak"). */
const COUNTS = [0, 6, 10, 16, 24, 34] as const;

/** Colour and shape per effect; drawn with CSS only (see opening-effects.css). */
const LOOKS: Readonly<
  Record<Exclude<OpeningEffect, "none">, { color: string; shape: string }>
> = {
  rose: { color: "#9b1023", shape: "petal" },
  sakura: { color: "#f6a9c6", shape: "petal" },
  sparkle: { color: "#fff6d6", shape: "sparkle" },
  cream: { color: "#ead7b1", shape: "petal" },
  snow: { color: "#ffffff", shape: "dot" },
  white: { color: "#fbfaf6", shape: "petal" },
};

/**
 * Falling petals, snow or sparkles over the opening screen. Positions come from the index
 * (no randomness), so the server and the browser draw the same thing; no script runs, and
 * nothing moves for guests who ask for reduced motion.
 */
export function FallingEffect({
  effect,
  intensity,
  speed,
}: {
  readonly effect: OpeningEffect;
  readonly intensity: number;
  readonly speed: "normal" | "fast";
}) {
  if (effect === "none") return null;
  const look = LOOKS[effect];
  const count = COUNTS[Math.min(Math.max(intensity, 1), 5)] ?? 16;
  const base = speed === "fast" ? 5 : 9;
  return (
    <div
      aria-hidden="true"
      className="inv-fall pointer-events-none absolute inset-0 overflow-hidden"
    >
      {Array.from({ length: count }, (_, index) => {
        const style = {
          "--fall-left": `${(index * 37 + 11) % 100}%`,
          "--fall-size": `${8 + ((index * 7) % 9)}px`,
          "--fall-duration": `${base + ((index * 13) % 6)}s`,
          "--fall-delay": `-${(index * 1.7) % (base + 5)}s`,
          "--fall-sway": `${((index * 29) % 60) - 30}px`,
          "--fall-color": look.color,
        } as CSSProperties;
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: particles are identical but for their index
            key={index}
            data-shape={look.shape}
            style={style}
          />
        );
      })}
    </div>
  );
}

/**
 * "Konten Loading Undangan": the couple's logo or names on a plain background for a moment
 * while the page opens, then it fades away by itself (CSS animation, no script).
 */
export function LoadingScreen({
  loading,
  assetBaseUrl,
}: {
  readonly loading: Theme["openingScreen"]["loading"];
  readonly assetBaseUrl: string;
}) {
  if (!loading.show) return null;
  return (
    <div
      aria-hidden="true"
      style={{ backgroundColor: loading.background }}
      className="inv-loading pointer-events-none fixed inset-0 z-[6] flex flex-col items-center justify-center gap-3 px-6 text-center"
    >
      {loading.content === "logo" && loading.logo ? (
        <StorageImage
          image={loading.logo}
          assetBaseUrl={assetBaseUrl}
          priority
          className="max-h-32 w-auto max-w-[60vw] object-contain"
        />
      ) : loading.text ? (
        <p
          style={{ color: loading.textColor }}
          className="inv-accent text-4xl leading-tight"
        >
          {loading.text}
        </p>
      ) : null}
      {loading.loadingText ? (
        <p
          style={{ color: loading.loadingTextColor }}
          className="inv-loading-text text-sm tracking-wide"
        >
          {loading.loadingText}
        </p>
      ) : null}
    </div>
  );
}
