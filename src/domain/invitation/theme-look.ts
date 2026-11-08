import { type Block, parseLayout } from "./layout";
import type { Theme } from "./theme";

export interface ThemeLook {
  readonly theme: Theme;
  /** The cover's title, or the theme's name when it has no cover yet. */
  readonly coverTitle: string;
  readonly blocks: readonly Block[];
}

/** The look and thumbnail text of a stored theme template. */
export function parseThemeLook(
  layout: unknown,
  fallbackTitle: string,
): ThemeLook {
  const { theme, blocks } = parseLayout(layout);
  const cover = blocks.find((block) => block.type === "cover");
  return {
    theme,
    coverTitle: cover?.props.title ?? fallbackTitle,
    blocks,
  };
}
