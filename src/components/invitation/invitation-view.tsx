import type { ReactNode } from "react";
import type { Block } from "@/domain/invitation/layout";
import type { Theme } from "@/domain/invitation/theme";
import { renderBlock } from "./block-registry";
import "./decor.css";
import "./decor-safir.css";
import "./motion.css";
import { GuestGreeting } from "./guest-greeting";
import { InvitationNav } from "./invitation-nav";
import { InvitationOpening } from "./invitation-opening";
import { MotionReveal } from "./motion-reveal";
import { FallingEffect, LoadingScreen } from "./opening-effects";
import type { RenderContext } from "./render-context";
import { ResponsiveImage } from "./storage-image";
import { THEME_ROOT_CLASSES, themeStyle } from "./theme-style";

/** Applies the theme (colours, fonts, ornaments) to everything inside; shared by guest page and editor. */
export function ThemeRoot({
  theme,
  children,
  className = "min-h-dvh",
}: {
  readonly theme: Theme;
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <div
      style={themeStyle(theme)}
      data-decor={theme.decor}
      data-motion={theme.motion}
      className={`${THEME_ROOT_CLASSES} ${className} bg-(--inv-background) inv-body text-(--inv-text)`}
    >
      {children}
    </div>
  );
}

type CoverBlock = Extract<Block, { type: "cover" }>;

function findCover(blocks: readonly Block[]): CoverBlock | undefined {
  return blocks.find((block): block is CoverBlock => block.type === "cover");
}

function visibleBlocks(
  blocks: readonly Block[],
  theme: Theme,
  context: RenderContext,
): readonly Block[] {
  const hidden = new Set(theme.hiddenBlocks);
  const cannotAnswer = context.guestNameFromLink === true && !context.guest;
  return blocks.filter(
    (block) =>
      !hidden.has(block.props.id) &&
      !(cannotAnswer && (block.type === "rsvp" || block.type === "wishes")),
  );
}

/** "Buka Undangan" screen and background music, when the theme or the music asks for them. */
function OpeningScreen({
  theme,
  coverBlock,
  context,
  musicUrl,
}: {
  readonly theme: Theme;
  readonly coverBlock: CoverBlock | undefined;
  readonly context: RenderContext;
  readonly musicUrl: string | null;
}) {
  const screen = theme.openingScreen;
  const cover =
    theme.opening === "gate" && coverBlock
      ? {
          eyebrow: coverBlock.props.eyebrow,
          title: screen.title || coverBlock.props.title,
          dateText: coverBlock.props.dateText,
        }
      : null;
  if (!cover && !musicUrl) return null;
  return (
    <InvitationOpening
      cover={cover}
      musicUrl={musicUrl}
      animated={theme.motion === "full"}
      buttonText={screen.buttonText || "Buka Undangan"}
      background={
        screen.image || screen.imageMobile ? (
          <ResponsiveImage
            desktop={screen.image}
            mobile={screen.imageMobile}
            assetBaseUrl={context.assetBaseUrl}
            priority
          />
        ) : null
      }
      decoration={
        <FallingEffect
          effect={screen.effect}
          intensity={screen.effectIntensity}
          speed={screen.effectSpeed}
        />
      }
      greeting={
        screen.showGuestName ? (
          <GuestGreeting
            greeting={
              screen.greeting ||
              coverBlock?.props.guestGreeting ||
              "Kepada Yth."
            }
            guestName={context.guestName}
            nameFromLink={context.guestNameFromLink === true}
            variant="opening"
          />
        ) : null
      }
    />
  );
}

/** Server-rendered invitation; ships no editor code to guests. */
export function InvitationView({
  theme,
  blocks,
  context,
  musicUrl = null,
}: {
  readonly theme: Theme;
  readonly blocks: readonly Block[];
  readonly context: RenderContext;
  readonly musicUrl?: string | null;
}) {
  // Sections switched off in the editor stay in the layout but are not shown. RSVP and
  // wishes need a way to answer: a personal link, or the shared link where guests type
  // their name; without one (a shared-link preview) they would be dead ends.
  const visible = visibleBlocks(blocks, theme, context);
  const coverBlock = findCover(visible);
  // "RSVP per acara" offers the events guests can see.
  const eventContext: RenderContext = {
    ...context,
    ...(coverBlock ? { coupleTitle: coverBlock.props.title } : {}),
    eventTitles: [
      ...new Set(
        visible.flatMap((block) =>
          block.type === "event" ? [block.props.title] : [],
        ),
      ),
    ],
  };
  return (
    <ThemeRoot
      theme={theme}
      className={
        theme.navigation
          ? "min-h-dvh pb-[calc(6rem+env(safe-area-inset-bottom))]"
          : "min-h-dvh"
      }
    >
      <OpeningScreen
        theme={theme}
        coverBlock={coverBlock}
        context={context}
        musicUrl={musicUrl}
      />
      <LoadingScreen
        loading={theme.openingScreen.loading}
        assetBaseUrl={context.assetBaseUrl}
      />
      <div id="invitation-content" tabIndex={-1} className="outline-none">
        {visible.map((block) => (
          // The id is the anchor the bottom menu jumps to.
          <div key={block.props.id} id={block.props.id}>
            {renderBlock(block, eventContext)}
          </div>
        ))}
      </div>
      {theme.navigation ? <InvitationNav blocks={visible} /> : null}
      {theme.motion === "full" ? <MotionReveal /> : null}
    </ThemeRoot>
  );
}
