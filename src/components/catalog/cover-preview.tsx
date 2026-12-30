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
const FRAMES = {
  /* Neobrutalism: ink outline and a hard pink shadow. */
  brutal: {
    hero: "rounded-[28px] border-2 border-ink bg-ink p-2 shadow-[6px_6px_0_0_var(--color-brand)]",
    card: "rounded-[22px] border-2 border-ink bg-ink p-1 shadow-[5px_5px_0_0_var(--color-brand)]",
  },
  /* A real phone: dark bezel, camera island and a soft shadow (landing page). */
  phone: {
    hero: "relative rounded-[44px] bg-ink p-2.5 shadow-[0_30px_60px_-20px_rgb(125_35_64/0.45),0_0_0_1px_rgb(24_20_17/0.9)] before:absolute before:top-4 before:left-1/2 before:z-10 before:h-6 before:w-24 before:-translate-x-1/2 before:rounded-full before:bg-ink",
    card: "relative rounded-[30px] bg-ink p-1.5 shadow-[0_24px_48px_-18px_rgb(24_20_17/0.55)] before:absolute before:top-3 before:left-1/2 before:z-10 before:h-4 before:w-16 before:-translate-x-1/2 before:rounded-full before:bg-ink",
  },
} as const;

export function CoverPreview({
  theme,
  cover,
  context,
  variant = "hero",
  frame = "brutal",
}: {
  readonly theme: Theme;
  readonly cover: Block;
  readonly context: RenderContext;
  readonly variant?: "hero" | "card";
  readonly frame?: keyof typeof FRAMES;
}) {
  const rounded = frame === "phone" ? "rounded-[36px]" : "rounded-[20px]";
  if (variant === "card") {
    return (
      <div className={`mx-auto w-fit ${FRAMES[frame].card}`}>
        <div
          className={`relative h-[426px] w-[210px] overflow-hidden ${
            frame === "phone" ? "rounded-[25px]" : "rounded-[18px]"
          }`}
        >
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
    <div className={`mx-auto w-full max-w-[300px] ${FRAMES[frame].hero}`}>
      <div
        style={themeStyle(theme)}
        data-decor={theme.decor}
        className={`${THEME_ROOT_CLASSES} h-[540px] overflow-hidden ${rounded} bg-(--inv-background) inv-body text-(--inv-text) [--inv-cover-height:540px]`}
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
