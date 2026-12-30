import type { ReactNode } from "react";
import { preload } from "react-dom";
import type { Block } from "@/domain/invitation/layout";
import type { Theme } from "@/domain/invitation/theme";
import { renderBlock } from "./block-registry";
import "./decor.css";
import "./motion.css";
import "./safir/safir.css";
import { GuestGreeting } from "./guest-greeting";
import { InvitationNav } from "./invitation-nav";
import { InvitationOpening } from "./invitation-opening";
import { MotionReveal } from "./motion-reveal";
import { FallingEffect, LoadingScreen } from "./opening-effects";
import type { RenderContext } from "./render-context";
import { SafirEventGroup } from "./safir/safir-blocks";
import { monogram } from "./safir/safir-layout";
import { SafirMotion } from "./safir/safir-motion";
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

/**
 * The Safir envelope is the first thing a guest sees (its LCP); its CSS images would
 * otherwise be found late and queue behind the page's photos.
 */
function preloadEnvelope() {
  for (const file of ["amplop.webp", "segel.webp"]) {
    preload(`/themes/safir/${file}`, { as: "image", fetchPriority: "high" });
  }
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
  const envelope = theme.decor === "safir" && cover;
  if (envelope) preloadEnvelope();
  return (
    <InvitationOpening
      cover={cover}
      musicUrl={musicUrl}
      animated={theme.motion === "full"}
      envelope={
        envelope
          ? { monogram: monogram(screen.title, coverBlock?.props.title ?? "") }
          : null
      }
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

/**
 * What Safir's layouts need from the rest of the page: the cover photo (reused faded and
 * as the closing photo), which text block closes the invitation, where "save the date"
 * jumps to, and the RSVP wording when the RSVP sits next to the wishes (one card).
 */
function safirContext(blocks: readonly Block[]): Partial<RenderContext> {
  const cover = findCover(blocks);
  const last = blocks.at(-1);
  const saveDate = blocks.find(
    (block) => block.type === "countdown" || block.type === "event",
  );
  const rsvp = mergedRsvp(blocks);
  return {
    decor: "safir",
    ...(cover
      ? {
          coverPhoto:
            cover.props.backgroundImageMobile ?? cover.props.backgroundImage,
          closingPhoto:
            cover.props.backgroundImage ?? cover.props.backgroundImageMobile,
        }
      : {}),
    ...(last?.type === "text" && last.props.variant === "plain"
      ? { closingId: last.props.id }
      : {}),
    ...(saveDate ? { saveDateId: saveDate.props.id } : {}),
    ...(rsvp ? { rsvp: rsvp.props } : {}),
  };
}

type RsvpBlock = Extract<Block, { type: "rsvp" }>;

/** An RSVP right before or after the wishes joins the wishes card (Safir). */
function mergedRsvp(blocks: readonly Block[]): RsvpBlock | undefined {
  const index = blocks.findIndex((block) => block.type === "wishes");
  const neighbours = [blocks[index - 1], blocks[index + 1]];
  return index < 0
    ? undefined
    : neighbours.find((block): block is RsvpBlock => block?.type === "rsvp");
}

/** Each block in its anchor (the bottom menu jumps to the id). */
function BlockAnchor({
  block,
  context,
}: {
  readonly block: Block;
  readonly context: RenderContext;
}) {
  return <div id={block.props.id}>{renderBlock(block, context)}</div>;
}

/**
 * Safir: events next to each other share one navy band of cards, and an RSVP merged into
 * the wishes card keeps only its anchor.
 */
function SafirBlocks({
  blocks,
  context,
}: {
  readonly blocks: readonly Block[];
  readonly context: RenderContext;
}) {
  const merged = mergedRsvp(blocks);
  const runs: Block[][] = [];
  for (const block of blocks) {
    const run = runs.at(-1);
    if (block.type === "event" && run?.[0]?.type === "event") run.push(block);
    else runs.push([block]);
  }
  return runs.map((run) => {
    const [first] = run;
    if (!first) return null;
    if (first.type === "event" && run.length > 1) {
      return (
        <SafirEventGroup key={first.props.id}>
          {run.map((block) => (
            <BlockAnchor key={block.props.id} block={block} context={context} />
          ))}
        </SafirEventGroup>
      );
    }
    if (first === merged) {
      return <div key={first.props.id} id={first.props.id} />;
    }
    return <BlockAnchor key={first.props.id} block={first} context={context} />;
  });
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
  const safir = theme.decor === "safir";
  const eventContext: RenderContext = {
    ...context,
    ...(safir ? safirContext(visible) : {}),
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
        {safir ? (
          <SafirBlocks blocks={visible} context={eventContext} />
        ) : (
          visible.map((block) => (
            <BlockAnchor
              key={block.props.id}
              block={block}
              context={eventContext}
            />
          ))
        )}
      </div>
      {theme.navigation ? <InvitationNav blocks={visible} /> : null}
      {theme.motion === "full" ? (
        safir ? (
          <SafirMotion />
        ) : (
          <MotionReveal />
        )
      ) : null}
    </ThemeRoot>
  );
}
