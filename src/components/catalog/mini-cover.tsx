import {
  THEME_ROOT_CLASSES,
  themeStyle,
} from "@/components/invitation/theme-style";
import type { Theme } from "@/domain/invitation/theme";

/** Image-free thumbnail: a miniature cover drawn with the theme's own colours and fonts. */
export function MiniCover({
  theme,
  title,
  className = "aspect-[4/3]",
  compact = false,
}: {
  readonly theme: Theme;
  readonly title: string;
  /** Sizing, e.g. a portrait aspect ratio for the editor's template grid. */
  readonly className?: string;
  /** Small thumbnails (dashboard cards): smaller names, no eyebrow. */
  readonly compact?: boolean;
}) {
  const { palette } = theme;
  const swatches = [
    ...new Set([palette.primary, palette.secondary, palette.button]),
  ];
  return (
    <div
      style={themeStyle(theme)}
      className={`${THEME_ROOT_CLASSES} ${className} flex flex-col items-center justify-center gap-2 bg-(--inv-background) text-center ${compact ? "px-2" : "px-4"}`}
    >
      {compact ? null : (
        <span className="text-[10px] uppercase tracking-[0.3em] text-(--inv-secondary)">
          The Wedding of
        </span>
      )}
      <span
        className={`inv-accent leading-tight text-(--inv-primary) ${compact ? "text-xl" : "text-3xl"}`}
      >
        {title}
      </span>
      <span aria-hidden="true" className="mt-2 flex gap-1">
        {swatches.map((color) => (
          <span
            key={color}
            style={{ backgroundColor: color }}
            className="size-3 rounded-full ring-1 ring-black/10"
          />
        ))}
      </span>
    </div>
  );
}
