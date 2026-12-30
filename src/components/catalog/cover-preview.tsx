import "@/components/invitation/decor.css";
import "@/components/invitation/safir/safir.css";
import { renderBlock } from "@/components/invitation/block-registry";
import type { RenderContext } from "@/components/invitation/render-context";
import {
  THEME_ROOT_CLASSES,
  themeStyle,
} from "@/components/invitation/theme-style";
import type { Block } from "@/domain/invitation/layout";
import type { Theme } from "@/domain/invitation/theme";

/**
 * A theme's real cover block in a plain phone frame: the home page and the gallery show
 * the product itself. "card" draws it at a real phone size (375 × 760) and shrinks the
 * whole thing, so ornaments and names keep the proportions guests see.
 */
export function CoverPreview({
  theme,
  cover,
  context,
  variant = "hero",
}: {
  readonly theme: Theme;
  readonly cover: Block;
  readonly context: RenderContext;
  readonly variant?: "hero" | "card";
}) {
  if (variant === "card") {
    return (
      <div className="mx-auto w-fit rounded-[22px] border-2 border-ink bg-ink p-1 shadow-[5px_5px_0_0_var(--color-brand)]">
        <div className="relative h-[426px] w-[210px] overflow-hidden rounded-[18px]">
          <div
            style={themeStyle(theme)}
            data-decor={theme.decor}
            className={`${THEME_ROOT_CLASSES} absolute top-0 left-0 h-[760px] w-[375px] origin-top-left scale-[0.56] bg-(--inv-background) inv-body text-(--inv-text) [--inv-cover-height:760px]`}
          >
            {renderBlock(cover, {
              ...context,
              preview: true,
              decor: theme.decor,
            })}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto w-full max-w-[300px] rounded-[28px] border-2 border-ink bg-ink p-2 shadow-[6px_6px_0_0_var(--color-brand)]">
      <div
        style={themeStyle(theme)}
        data-decor={theme.decor}
        className={`${THEME_ROOT_CLASSES} h-[540px] overflow-hidden rounded-[20px] bg-(--inv-background) inv-body text-(--inv-text) [--inv-cover-height:540px]`}
      >
        {renderBlock(cover, {
          ...context,
          preview: true,
          decor: theme.decor,
        })}
      </div>
    </div>
  );
}
