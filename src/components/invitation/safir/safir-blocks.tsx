import type { CSSProperties, ReactNode } from "react";
import type {
  BlockProps,
  BlockType,
  ImageAsset,
} from "@/domain/invitation/block-schemas";
import { CountdownTimer } from "../blocks/countdown-timer";
import { CalendarLink } from "../blocks/event-block";
import { CopyButton } from "../copy-button";
import { formatTimeOrRange } from "../format";
import { InstagramIcon, MapIcon } from "../icons";
import type { BlockRenderer, RenderContext } from "../render-context";
import { StorageImage } from "../storage-image";
import { SafirGalleryGrid } from "./safir-gallery";
import {
  at,
  type Motion,
  motion,
  paragraphs,
  SAFIR_ASSET,
  sceneHeight,
  slashDate,
  splitCouple,
  splitDay,
} from "./safir-layout";
import { SafirResponses } from "./safir-responses";

/*
 * "Safir Motion": the art-directed Safir theme. Each block becomes one or more scenes
 * (`data-sf-scene`) laid out on the 1080 px canvas (safir-layout.ts); safir-motion.tsx
 * plays a scene's entrances when it scrolls into view, timed like the reference video.
 * Texts and photos are the invitation's own; only ornaments ship with the theme.
 */

/** A photo washed into the cream paper, like the faded portraits behind the design. */
function Ghost({
  photo,
  context,
  className,
  style,
}: {
  readonly photo: ImageAsset | undefined;
  readonly context: RenderContext;
  readonly className: string;
  readonly style?: CSSProperties;
}) {
  if (!photo) return null;
  return (
    <div aria-hidden="true" className={`sf-ghost ${className}`} style={style}>
      <StorageImage image={photo} assetBaseUrl={context.assetBaseUrl} />
    </div>
  );
}

function Ornament({
  file,
  className,
  style,
}: {
  readonly file: string;
  readonly className: string;
  readonly style: CSSProperties;
}) {
  return (
    // biome-ignore lint/performance/noImgElement: theme ornament from public/, see StorageImage
    <img
      src={`${SAFIR_ASSET}/${file}`}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={className}
      style={style}
    />
  );
}

/** Words drawn in the handwritten face, as in "SAVE the DATE" and "Ucapan ke Pengantin". */
function WithScript({ text }: { readonly text: string }) {
  const parts = text.split(/(\s+)/);
  return (
    <>
      {parts.map((part, index) =>
        /^(the|ke)$/i.test(part) ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: static text, never reordered
          <span key={index} className="sf-script">
            {part.toLowerCase()}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** "Angga" / "& Anggi": the second name on its own line behind a gold ampersand. */
/** Two lines, "&" hugging the second name; the hidden spaces keep "Dani & Rinita" readable. */
function CoupleNames({ title }: { readonly title: string }) {
  const [first, second] = splitCouple(title);
  if (!second) return <span className="sf-name-line">{first}</span>;
  return (
    <>
      <span className="sf-name-line">{first}</span>{" "}
      <span className="sf-name-line">
        <span className="sf-amp">&amp;</span>
        <span className="sf-gap"> </span>
        {second}
      </span>
    </>
  );
}

// ------------------------------------------------------------------------- cover ----

/** Petals drifting down the cover: fixed places and speeds, so every visit looks alike. */
const PETALS = [
  [120, 7.2, 4.0, 90],
  [310, 8.4, 4.6, -70],
  [520, 6.8, 5.1, 110],
  [700, 9.1, 4.3, -90],
  [880, 7.6, 5.6, 80],
  [230, 8.8, 6.2, -60],
  [960, 7.0, 6.8, 100],
  [430, 9.4, 7.3, -110],
  [620, 7.9, 7.9, 70],
  [60, 8.1, 8.4, 90],
] as const;

function Petals() {
  return (
    <div aria-hidden="true" className="sf-petals">
      {PETALS.map(([x, duration, delay, sway]) => (
        <span
          key={x}
          style={
            {
              "--sf-x": x,
              "--sf-lama": `${duration}s`,
              "--sf-mulai": `${delay - 0.2}s`,
              "--sf-goyang": sway,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

function SafirCover({
  props,
  context,
}: {
  readonly props: BlockProps<"cover">;
  readonly context: RenderContext;
}) {
  const [day, date] = splitDay(props.dateText);
  const pill = props.bottomText || "save the date";
  const pillStyle = at(295, 1445, 489, 99, {
    t: 3.68,
    d: 0.38,
    dx: -200,
    dy: 150,
    r: -15,
    b: 10,
  });
  return (
    <header
      className="sf-scene sf-fixed sf-cover"
      style={sceneHeight(1920)}
      data-sf-scene="cover"
    >
      <Ghost
        photo={props.backgroundImageMobile ?? props.backgroundImage}
        context={context}
        className="sf-ghost-cover"
      />
      <Ornament
        file="bunga-cover.webp"
        className="sf-l sf-cover-flowers"
        style={at(0, 0, 1080, 820)}
      />
      <Petals />
      <p
        className="sf-l sf-a sf-cover-eyebrow"
        style={at(90, 366, 900, 62, { t: 1.425, d: 0.25, b: 10 })}
      >
        {props.eyebrow}
      </p>
      <h1
        className="sf-l sf-a sf-cover-names"
        style={at(40, 436, 1000, 370, {
          t: 1.7,
          d: 0.5,
          s: 0.04,
          o0: 0.6,
          e: "cubic-bezier(.45,0,.55,1)",
        })}
      >
        <CoupleNames title={props.title} />
      </h1>
      {context.preview && context.guestName ? (
        // Previews (home page, gallery) have no envelope: the guest's name goes here.
        <p
          className="sf-l sf-cover-note sf-cover-guest"
          style={at(150, 990, 780, 170)}
        >
          <span>{props.guestGreeting}</span>{" "}
          <span className="sf-cover-guest-name">{context.guestName}</span>
        </p>
      ) : (
        <p
          className="sf-l sf-a sf-cover-note"
          style={at(150, 1018, 780, 118, { t: 2.25, d: 0.2, e: "linear" })}
        >
          Kami berharap Anda menjadi bagian dari hari istimewa kami
        </p>
      )}
      {day ? (
        <p
          className="sf-l sf-a sf-cover-day"
          style={at(90, 1188, 900, 90, { t: 3, d: 0.3, dy: -40, b: 8 })}
        >
          {day}
        </p>
      ) : null}
      {date ? (
        <p
          className="sf-l sf-a sf-cover-date"
          style={at(40, 1266, 1000, 98, {
            t: 2.85,
            d: 0.35,
            dy: -60,
            b: 5,
            o0: 0.6,
          })}
        >
          {date}
        </p>
      ) : null}
      {context.saveDateId ? (
        <a
          href={`#${context.saveDateId}`}
          className="sf-l sf-a sf-pill"
          style={pillStyle}
        >
          {pill}
        </a>
      ) : (
        <span className="sf-l sf-a sf-pill" style={pillStyle}>
          {pill}
        </span>
      )}
    </header>
  );
}

// -------------------------------------------------------------------------- text ----

/** Ar-Rum 21 on navy linen; a short last paragraph is the reference ("QS. Ar-Rum: 21"). */
function SafirVerse({ props }: { readonly props: BlockProps<"text"> }) {
  const parts = paragraphs(props.body);
  const last = parts.at(-1) ?? "";
  const hasReference = parts.length > 1 && last.length <= 60;
  const verse = hasReference ? parts.slice(0, -1) : parts;
  return (
    <section className="sf-scene sf-navy sf-verse" data-sf-scene="verse">
      <div className="sf-flow sf-verse-in">
        {props.title ? (
          <h2
            className="sf-a sf-verse-title"
            style={motion({ t: 0.1, d: 0.3, b: 10 })}
          >
            {props.title}
          </h2>
        ) : null}
        {verse.map((paragraph) => (
          <p
            key={paragraph}
            className="sf-a sf-verse-body"
            style={motion({ t: 0.15, d: 0.3, b: 10, o0: 0.35 })}
          >
            {paragraph}
          </p>
        ))}
        {hasReference ? (
          <p
            className="sf-a sf-verse-ref"
            style={motion({ t: 1.2, d: 0.45, b: 10, o0: 0.3 })}
          >
            {last}
          </p>
        ) : null}
      </div>
    </section>
  );
}

/** "Assalamu'alaikum" and the invitation's opening words, and any other plain text. */
function SafirGreeting({ props }: { readonly props: BlockProps<"text"> }) {
  return (
    <section
      className="sf-scene sf-greeting"
      data-sf-scene="greeting"
      data-sf-after="1.75"
      data-align={props.align}
    >
      <div className="sf-flow sf-greeting-in">
        {props.title ? (
          <h2
            className="sf-a sf-salam"
            style={motion({ t: 0.2, d: 0.25, dy: -25 })}
          >
            {props.title}
          </h2>
        ) : null}
        {paragraphs(props.body).map((paragraph) => (
          <p
            key={paragraph}
            className="sf-a sf-greeting-body"
            style={motion({ t: 0.55, d: 0.35, b: 8, o0: 0.2 })}
          >
            {paragraph}
          </p>
        ))}
      </div>
    </section>
  );
}

const SALAM = /^(wa(s|alaikum)salam|wassalamu|waalaikum)/i;

/**
 * The closing's photo across the top, and faded under the text the cover's phone photo, as
 * in the design (a close-up detail when that is the very photo shown sharp above).
 */
function ClosingPhoto({
  photo,
  context,
}: {
  readonly photo: ImageAsset;
  readonly context: RenderContext;
}) {
  const ghost = context.coverPhoto ?? photo;
  return (
    <>
      <div
        className="sf-l sf-a sf-closing-photo"
        style={at(-1, 0, 1082, 800, { t: 0.2, d: 1.7, e: "linear" })}
      >
        <StorageImage image={photo} assetBaseUrl={context.assetBaseUrl} />
      </div>
      <Ghost
        photo={ghost}
        context={context}
        className={`sf-ghost-closing ${ghost.path === photo.path ? "sf-ghost-detail" : ""}`}
      />
    </>
  );
}

/** The last page: the couple's photo, thanks, the closing salam and the names. */
function SafirClosing({
  props,
  context,
}: {
  readonly props: BlockProps<"text">;
  readonly context: RenderContext;
}) {
  const parts = paragraphs(props.body);
  const last = parts.at(-1) ?? "";
  const names = parts.length > 1 && last.length <= 60 ? last : null;
  const rest = names ? parts.slice(0, -1) : parts;
  const salam = rest.find((paragraph) => SALAM.test(paragraph)) ?? null;
  const text = rest.filter((paragraph) => paragraph !== salam);
  const photo = context.closingPhoto ?? context.coverPhoto;
  return (
    <section
      className={`sf-scene sf-closing ${photo ? "" : "sf-closing-plain"}`}
      data-sf-scene="closing"
    >
      {photo ? <ClosingPhoto photo={photo} context={context} /> : null}
      <Ornament
        file="bunga-atas.webp"
        className="sf-l sf-a sf-closing-top"
        style={at(227, photo ? 790 : 60, 636.3, 324, {
          t: photo ? 2.65 : 0.2,
          d: 0.75,
          s: 0.85,
          asal: "50% 0",
        })}
      />
      <div className="sf-flow sf-closing-in">
        {props.title ? <h2 className="sr-only">{props.title}</h2> : null}
        {text.map((paragraph) => (
          <p
            key={paragraph}
            className="sf-a sf-closing-body"
            style={motion({ t: 1.275, d: 0.625, b: 8, o0: 0.1 })}
          >
            {paragraph}
          </p>
        ))}
        {salam ? (
          <p
            className="sf-a sf-closing-salam"
            style={motion({ t: 2.275, d: 0.25, b: 8, o0: 0.2 })}
          >
            {salam}
          </p>
        ) : null}
        {names ? (
          <p
            className="sf-a sf-closing-names"
            style={motion({ t: 2.35, d: 0.4, sx: 0.95, sy: 0.08, o0: 0.6 })}
          >
            <CoupleNames title={names} />
          </p>
        ) : null}
      </div>
      <Ornament
        file="bunga-bawah.webp"
        className="sf-l sf-a sf-bottom sf-closing-left"
        style={at(-2, 4, 356.3, 419, {
          t: 3.85,
          d: 1,
          s: 0.9,
          asal: "30% 100%",
        })}
      />
      <Ornament
        file="bunga-bawah.webp"
        className="sf-l sf-a sf-bottom sf-flip sf-closing-right"
        style={at(730, -7, 356.3, 419, {
          t: 3.85,
          d: 1,
          s: 0.9,
          asal: "70% 100%",
        })}
      />
    </section>
  );
}

function SafirText({
  props,
  context,
}: {
  readonly props: BlockProps<"text">;
  readonly context: RenderContext;
}) {
  if (props.variant === "quote") return <SafirVerse props={props} />;
  if (context.closingId === props.id) {
    return <SafirClosing props={props} context={context} />;
  }
  return <SafirGreeting props={props} />;
}

// ------------------------------------------------------------------------ couple ----

type Person = BlockProps<"couple">["partners"][number];

/** Where each part of a profile sits: the first partner left, the second right. */
const PROFILE = {
  left: {
    height: 690,
    photo: { x: 126, y: 20 },
    column: { center: 777, y: 81 },
    flowers: { x: 228, y: 286 },
    photoIn: { t: 1.3, d: 1.25, dx: -430, ox: 60, r: -10, or: 2 },
    nameIn: { t: 1.85, d: 0.3, dx: 180, r: -6, b: 10 },
    parentsIn: { t: 2.9, d: 0.45, b: 8 },
    flowersIn: { t: 1.75, d: 0.55, s: 0.25, r: -15 },
  },
  right: {
    height: 960,
    photo: { x: 588, y: 230 },
    column: { center: 305, y: 292 },
    flowers: { x: 374, y: 500 },
    photoIn: { t: 0.29, d: 0.9, dx: 430, ox: -90, r: 10, or: -2 },
    nameIn: { t: 0.75, d: 0.35, dx: -180, b: 10 },
    parentsIn: { t: 1.85, d: 0.4, b: 8 },
    flowersIn: { t: 1.15, d: 0.5, s: 0.25, r: 15 },
  },
} as const satisfies Record<
  string,
  {
    readonly height: number;
    readonly photo: { readonly x: number; readonly y: number };
    readonly column: { readonly center: number; readonly y: number };
    readonly flowers: { readonly x: number; readonly y: number };
    readonly photoIn: Motion;
    readonly nameIn: Motion;
    readonly parentsIn: Motion;
    readonly flowersIn: Motion;
  }
>;

const COLUMN_WIDTH = 560;

function Profile({
  person,
  side,
  showPhoto,
  context,
}: {
  readonly person: Person;
  readonly side: keyof typeof PROFILE;
  readonly showPhoto: boolean;
  readonly context: RenderContext;
}) {
  const layout = PROFILE[side];
  const photoStyle = at(layout.photo.x, layout.photo.y, 383, 547, {
    ...layout.photoIn,
    b: 12,
    o0: 1,
  });
  return (
    <section
      className={`sf-scene sf-fixed sf-profile sf-profile-${side}`}
      style={sceneHeight(layout.height)}
      data-sf-scene={side === "left" ? "couple" : "couple-2"}
      data-sf-after={side === "left" ? "1.75" : undefined}
      data-sf-join={side === "left" ? "greeting" : undefined}
    >
      <Ghost
        photo={context.coverPhoto}
        context={context}
        className={`sf-ghost-profile-${side} ${side === "left" ? "sf-ghost-dim" : ""}`}
        style={
          side === "left"
            ? ({ "--sf-dim": `${layout.photoIn.t ?? 0}s` } as CSSProperties)
            : undefined
        }
      />
      <div className="sf-l sf-a sf-pantul sf-arch" style={photoStyle}>
        {showPhoto && person.photo ? (
          <StorageImage
            image={person.photo}
            assetBaseUrl={context.assetBaseUrl}
          />
        ) : (
          <span aria-hidden="true" className="sf-arch-initial">
            {person.name.charAt(0)}
          </span>
        )}
      </div>
      <div
        className="sf-l sf-profile-text"
        style={at(
          layout.column.center - COLUMN_WIDTH / 2,
          layout.column.y,
          COLUMN_WIDTH,
        )}
      >
        <h3 className="sf-a sf-profile-name" style={motion(layout.nameIn)}>
          {person.fullName || person.name}
        </h3>
        {person.parents && person.parentsShown === "show" ? (
          <p
            className="sf-a sf-profile-parents"
            style={motion(layout.parentsIn)}
          >
            {person.parents}
          </p>
        ) : null}
        {person.bio ? (
          <p className="sf-a sf-profile-bio" style={motion(layout.parentsIn)}>
            {person.bio}
          </p>
        ) : null}
        {person.instagram ? (
          <a
            href={`https://instagram.com/${person.instagram}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Instagram ${person.instagram}`}
            className="sf-a sf-instagram"
            style={motion(layout.parentsIn)}
          >
            <InstagramIcon className="sf-icon" />
            {person.instagram}
          </a>
        ) : null}
      </div>
      <Ornament
        file="bunga-mempelai.webp"
        className={`sf-l sf-a ${side === "right" ? "sf-flip" : ""}`}
        style={at(
          layout.flowers.x,
          layout.flowers.y,
          474.7,
          488.7,
          layout.flowersIn,
        )}
      />
    </section>
  );
}

function SafirCouple({
  props,
  context,
}: {
  readonly props: BlockProps<"couple">;
  readonly context: RenderContext;
}) {
  const [groom, bride] = props.partners;
  const [first, second] =
    props.order === "bride_first" ? [bride, groom] : [groom, bride];
  const showPhoto = props.photos === "show";
  return (
    <>
      {props.title || props.intro ? (
        <section className="sf-scene sf-greeting" data-sf-scene="greeting">
          <div className="sf-flow sf-greeting-in">
            {props.title ? (
              <h2
                className="sf-a sf-salam"
                style={motion({ t: 0.2, d: 0.25, dy: -25 })}
              >
                {props.title}
              </h2>
            ) : null}
            {props.intro ? (
              <p
                className="sf-a sf-greeting-body"
                style={motion({ t: 0.55, d: 0.35, b: 8, o0: 0.2 })}
              >
                {props.intro}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}
      <Profile
        person={first}
        side="left"
        showPhoto={showPhoto}
        context={context}
      />
      <Profile
        person={second}
        side="right"
        showPhoto={showPhoto}
        context={context}
      />
    </>
  );
}

// ---------------------------------------------------------- save the date & events ----

function SaveTheDate({ title }: { readonly title: string }) {
  if (/^\s*save\s+the\s+date\s*$/i.test(title)) {
    return (
      <>
        <span className="sf-std-line">
          SAVE<span className="sf-script">the</span>
        </span>
        <span className="sf-std-line">DATE</span>
      </>
    );
  }
  return <WithScript text={title} />;
}

function SafirCountdown({
  props,
}: {
  readonly props: BlockProps<"countdown">;
}) {
  return (
    <section
      className="sf-scene sf-fixed sf-navy sf-savedate"
      style={sceneHeight(569)}
      data-sf-scene="savedate"
      data-sf-after="2.35"
    >
      <h2
        className="sf-l sf-a sf-std"
        style={at(140, 136, 800, 207, { t: 0.45, d: 0.4, dy: -170, o0: 1 })}
      >
        <SaveTheDate title={props.title} />
      </h2>
      <div
        className="sf-l sf-a sf-timer"
        style={at(170, 368, 740, 143, { t: 0.75, d: 0.45, b: 10, o0: 0.25 })}
      >
        <CountdownTimer target={props.target} />
      </div>
    </section>
  );
}

/** Akad / resepsi on an embossed cream card; cards drop in from behind the countdown. */
function SafirEvent({
  props,
  context,
}: {
  readonly props: BlockProps<"event">;
  readonly context: RenderContext;
}) {
  return (
    <section
      className="sf-scene sf-navy sf-event"
      data-sf-scene="event"
      data-sf-after="0"
    >
      {props.sectionTitle || props.sectionIntro ? (
        <div className="sf-event-head">
          {props.sectionTitle ? (
            <h2
              className="sf-a sf-event-head-title"
              style={motion({ t: 0.2, d: 0.4, b: 10 })}
            >
              {props.sectionTitle}
            </h2>
          ) : null}
          {props.sectionIntro ? (
            <p
              className="sf-a sf-event-head-intro"
              style={motion({ t: 0.4, d: 0.4, b: 8 })}
            >
              {props.sectionIntro}
            </p>
          ) : null}
        </div>
      ) : null}
      <article
        className="sf-a sf-card"
        style={motion({ t: 0.75, d: 0.5, dy: -130, s: 0.7, b: 10, o0: 0.3 })}
      >
        <div
          className="sf-a sf-card-in"
          style={motion({ t: 3, d: 0.9, b: 9, o0: 0.15 })}
        >
          <h3 className="sf-card-title">{props.title}</h3>
          <p className="sf-card-date">{slashDate(props.date)}</p>
          <p className="sf-card-time">
            Pukul :{" "}
            {formatTimeOrRange(props.startTime, props.endTime, props.timeZone)}
          </p>
          <p className="sf-card-venue">{props.venue}</p>
          {props.address ? (
            <p className="sf-card-address">{props.address}</p>
          ) : null}
          {props.description ? (
            <p className="sf-card-address">{props.description}</p>
          ) : null}
          {props.dresscodeColors.length > 0 || props.dresscodeNote ? (
            <div className="sf-card-dresscode">
              <span>Dresscode</span>
              {props.dresscodeColors.map(({ color }) => (
                <span
                  key={color}
                  aria-hidden="true"
                  className="sf-swatch"
                  style={{ backgroundColor: color }}
                />
              ))}
              {props.dresscodeNote ? (
                <span className="sf-card-note">{props.dresscodeNote}</span>
              ) : null}
            </div>
          ) : null}
          <div className="sf-card-links">
            <CalendarLink
              props={props}
              coupleTitle={context.coupleTitle}
              className="sf-mini-button"
              iconClassName="sf-icon"
            />
            {props.mapsUrl ? (
              <a
                href={props.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sf-mini-button"
              >
                <MapIcon className="sf-icon" />
                Lihat Lokasi
                <span className="sr-only"> {props.title} (tab baru)</span>
              </a>
            ) : null}
            {props.streamUrl ? (
              <a
                href={props.streamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sf-mini-button"
              >
                Live Streaming
                <span className="sr-only"> (tab baru)</span>
              </a>
            ) : null}
          </div>
        </div>
      </article>
    </section>
  );
}

/**
 * Consecutive events as one navy band of cards, two side by side, with the design's
 * flowers at the band's lower corners. The guest page wraps them (invitation-view.tsx).
 */
export function SafirEventGroup({
  children,
}: {
  readonly children: ReactNode;
}) {
  return (
    <div className="sf-event-group" data-sf-scene="event" data-sf-after="0">
      <div aria-hidden="true" className="sf-event-group-bg" />
      <div className="sf-event-group-cards">{children}</div>
      <Ornament
        file="bunga-kartu-kiri.webp"
        className="sf-a sf-event-flower-left"
        style={motion({ t: 1.8, d: 0.5, s: 0.4, asal: "20% 80%" })}
      />
      <Ornament
        file="bunga-kartu-kanan.webp"
        className="sf-a sf-event-flower-right"
        style={motion({ t: 1.8, d: 0.5, s: 0.4, asal: "80% 80%" })}
      />
    </div>
  );
}

// ----------------------------------------------------------------------- gallery ----

function SafirGallery({
  props,
  context,
}: {
  readonly props: BlockProps<"gallery">;
  readonly context: RenderContext;
}) {
  return (
    <div className="sf-gallery">
      {props.intro ? (
        <section className="sf-scene sf-greeting" data-sf-scene="gallery-intro">
          <div className="sf-flow sf-greeting-in">
            <p
              className="sf-a sf-greeting-body"
              style={motion({ t: 0.2, d: 0.35, b: 8, o0: 0.2 })}
            >
              {props.intro}
            </p>
          </div>
        </section>
      ) : null}
      <SafirGalleryGrid
        title={props.title}
        photos={props.photos.map(({ photo }) => photo)}
        assetBaseUrl={context.assetBaseUrl}
        ghost={
          <Ghost
            photo={context.coverPhoto}
            context={context}
            className="sf-ghost-gallery"
          />
        }
      />
    </div>
  );
}

// ------------------------------------------------------------------------- story ----

function SafirStory({
  props,
  context,
}: {
  readonly props: BlockProps<"story">;
  readonly context: RenderContext;
}) {
  return (
    <div className="sf-story">
      <section className="sf-scene sf-greeting" data-sf-scene="story">
        <div className="sf-flow sf-story-head">
          <h2
            className="sf-a sf-section-title"
            style={motion({ t: 0.2, d: 0.4, dy: -40, b: 10 })}
          >
            <WithScript text={props.title} />
          </h2>
        </div>
      </section>
      <ol className="sf-story-list">
        {props.chapters.map((chapter, index) => {
          const side = index % 2 === 0 ? "left" : "right";
          return (
            <li
              key={chapter.title}
              className={`sf-scene sf-chapter sf-chapter-${side}`}
              data-sf-scene="chapter"
            >
              <div className="sf-flow sf-chapter-in">
                {chapter.photo ? (
                  <div
                    className="sf-a sf-pantul sf-arch sf-chapter-photo"
                    style={motion(
                      side === "left"
                        ? {
                            t: 0.2,
                            d: 1.1,
                            dx: -430,
                            ox: 50,
                            r: -10,
                            or: 2,
                            b: 12,
                            o0: 1,
                          }
                        : {
                            t: 0.2,
                            d: 1.1,
                            dx: 430,
                            ox: -50,
                            r: 10,
                            or: -2,
                            b: 12,
                            o0: 1,
                          },
                    )}
                  >
                    <StorageImage
                      image={chapter.photo}
                      assetBaseUrl={context.assetBaseUrl}
                    />
                  </div>
                ) : null}
                <div className="sf-chapter-text">
                  <h3
                    className="sf-a sf-chapter-title"
                    style={motion({
                      t: 0.7,
                      d: 0.35,
                      dx: side === "left" ? 180 : -180,
                      b: 10,
                    })}
                  >
                    {chapter.title}
                  </h3>
                  <p
                    className="sf-a sf-chapter-body"
                    style={motion({ t: 1.2, d: 0.45, b: 8 })}
                  >
                    {chapter.body}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// -------------------------------------------------------------------------- gift ----

function SafirGift({ props }: { readonly props: BlockProps<"gift"> }) {
  const cardIn = (index: number): Motion => ({
    t: 0.75 + index * 0.4,
    d: 0.5,
    dy: -130,
    s: 0.7,
    b: 10,
    o0: 0.3,
  });
  return (
    <section className="sf-scene sf-navy sf-gift" data-sf-scene="gift">
      <div className="sf-flow sf-gift-in">
        <h2
          className="sf-a sf-section-title"
          style={motion({ t: 0.2, d: 0.4, dy: -120, o0: 1 })}
        >
          <WithScript text={props.title} />
        </h2>
        {props.intro ? (
          <p
            className="sf-a sf-gift-intro"
            style={motion({ t: 0.5, d: 0.45, b: 10, o0: 0.25 })}
          >
            {props.intro}
          </p>
        ) : null}
        {props.accounts.map((account, index) => (
          <article
            key={`${account.bank}-${account.number}`}
            className="sf-a sf-card sf-gift-card"
            style={motion(cardIn(index))}
          >
            <h3 className="sf-card-title">{account.bank}</h3>
            <p className="sf-card-date sf-number">{account.number}</p>
            <p className="sf-card-time">a.n. {account.holder}</p>
            <CopyButton
              value={account.number.replace(/[ -]/g, "")}
              label="Salin nomor"
            />
          </article>
        ))}
        {props.address ? (
          <article
            className="sf-a sf-card sf-gift-card"
            style={motion(cardIn(props.accounts.length))}
          >
            <h3 className="sf-card-title">Kirim Kado</h3>
            {props.recipient ? (
              <p className="sf-card-venue">{props.recipient}</p>
            ) : null}
            <p className="sf-card-address">{props.address}</p>
            <CopyButton
              value={[props.recipient, props.address]
                .filter(Boolean)
                .join("\n")}
              label="Salin alamat"
            />
          </article>
        ) : null}
      </div>
    </section>
  );
}

// ------------------------------------------------------------- RSVP & wishes card ----

function ResponsesCard({
  title,
  intro,
  children,
  context,
}: {
  readonly title: string;
  readonly intro: string;
  readonly children: ReactNode;
  readonly context: RenderContext;
}) {
  return (
    <section className="sf-scene sf-responses" data-sf-scene="responses">
      <Ghost
        photo={context.coverPhoto}
        context={context}
        className="sf-ghost-responses"
      />
      <div className="sf-responses-card">
        <h2
          className="sf-a sf-responses-title"
          style={motion({ t: 0.2, d: 0.3, b: 12, o0: 0.2 })}
        >
          <WithScript text={title} />
        </h2>
        {intro ? (
          <p
            className="sf-a sf-responses-intro"
            style={motion({
              t: 0.5,
              d: 1.9,
              b: 14,
              o0: 0.25,
              // Stays soft a long while and sharpens at the end, as in the video.
              e: "cubic-bezier(0.7, 0, 0.9, 0.6)",
            })}
          >
            {intro}
          </p>
        ) : null}
        <div className="sf-responses-panel">{children}</div>
        <Ornament
          file="bunga-ucapan.webp"
          className="sf-responses-flowers"
          style={{}}
        />
      </div>
    </section>
  );
}

function SafirWishes({
  props,
  context,
}: {
  readonly props: BlockProps<"wishes">;
  readonly context: RenderContext;
}) {
  return (
    <ResponsesCard title={props.title} intro={props.intro} context={context}>
      <SafirResponses
        guest={context.guest}
        guestName={context.guestName}
        rsvp={context.rsvp}
        wishes={context.wishes}
        events={context.eventTitles ?? []}
      />
    </ResponsesCard>
  );
}

function SafirRsvp({
  props,
  context,
}: {
  readonly props: BlockProps<"rsvp">;
  readonly context: RenderContext;
}) {
  return (
    <ResponsesCard title={props.title} intro={props.intro} context={context}>
      <SafirResponses
        guest={context.guest}
        guestName={context.guestName}
        rsvp={props}
        wishes={undefined}
        events={context.eventTitles ?? []}
        rsvpOnly
      />
    </ResponsesCard>
  );
}

/** Blocks Safir draws itself; the rest (video) keep the shared renderer, restyled in CSS. */
export const SAFIR_RENDERERS: {
  readonly [Type in BlockType]?: BlockRenderer<Type>;
} = {
  cover: SafirCover,
  text: SafirText,
  couple: SafirCouple,
  countdown: SafirCountdown,
  event: SafirEvent,
  gallery: SafirGallery,
  story: SafirStory,
  gift: SafirGift,
  rsvp: SafirRsvp,
  wishes: SafirWishes,
};
