import "@/components/invitation/decor.css";
import { renderBlock } from "@/components/invitation/block-registry";
import type { RenderContext } from "@/components/invitation/render-context";
import {
  THEME_ROOT_CLASSES,
  themeStyle,
} from "@/components/invitation/theme-style";
import type { Block } from "@/domain/invitation/layout";
import type { Theme } from "@/domain/invitation/theme";

/** A theme's real cover block in a plain phone frame: the home page shows the product itself. */
export function CoverPreview({
  theme,
  cover,
  context,
}: {
  readonly theme: Theme;
  readonly cover: Block;
  readonly context: RenderContext;
}) {
  return (
    <div className="mx-auto w-full max-w-[300px] rounded-[28px] border-2 border-ink bg-ink p-2 shadow-[6px_6px_0_0_var(--color-gold)]">
      <div
        style={themeStyle(theme)}
        data-decor={theme.decor}
        className={`${THEME_ROOT_CLASSES} h-[540px] overflow-hidden rounded-[20px] bg-(--inv-background) inv-body text-(--inv-text) [--inv-cover-height:540px]`}
      >
        {renderBlock(cover, context)}
      </div>
    </div>
  );
}
