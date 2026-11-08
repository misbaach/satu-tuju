import type { InvitationBrief } from "./brief";
import { TIME_ZONE_OFFSETS } from "./brief-limits";

interface LayoutBlock {
  readonly type: string;
  readonly props: Record<string, unknown>;
}

interface EditorLayout {
  readonly root?: unknown;
  readonly content: readonly LayoutBlock[];
}

const LONG_DATE = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "2026-12-12" -> "Sabtu, 12 Desember 2026". */
export function formatBriefDate(isoDate: string): string {
  return LONG_DATE.format(new Date(`${isoDate}T00:00:00Z`));
}

function isLayout(value: unknown): value is EditorLayout {
  return (
    typeof value === "object" &&
    value !== null &&
    Array.isArray((value as { content?: unknown }).content)
  );
}

function person(
  input: InvitationBrief["groom"],
  existing: unknown,
): Record<string, unknown> {
  const previous =
    typeof existing === "object" && existing !== null
      ? (existing as Record<string, unknown>)
      : {};
  return {
    ...previous,
    name: input.nickname,
    fullName: input.fullName,
    parents: input.parents,
    parentsShown: input.showParents ? "show" : "hide",
    instagram: input.instagram,
    bio: input.bio,
    // The theme's sample photo is kept until the customer sends their own.
    ...(input.photo ? { photo: { ...input.photo, alt: input.nickname } } : {}),
  };
}

type BriefEvent = InvitationBrief["events"][number];

/** Events guests see: private ones (family only) stay out of the invitation. */
export function publicEvents(brief: InvitationBrief): BriefEvent[] {
  return brief.events.filter((event) => !event.private);
}

/** "Acara utama": the event the cover date and the countdown point at. */
export function mainEvent(brief: InvitationBrief): BriefEvent | undefined {
  const shown = publicEvents(brief);
  return shown.find((event) => event.main) ?? shown[0] ?? brief.events[0];
}

function dresscodeProps(
  brief: InvitationBrief,
  event: BriefEvent,
  isFirstOfDay: boolean,
): Record<string, unknown> {
  const day = brief.days.find((item) => item.date === event.date);
  if (!isFirstOfDay || !day?.dresscode.enabled) {
    return { dresscodeNote: "", dresscodeColors: [] };
  }
  const { dresscode } = day;
  return {
    dresscodeNote: [dresscode.description, dresscode.notes]
      .filter(Boolean)
      .join("\n\n"),
    dresscodeColors: dresscode.colors.map((color) => ({ color })),
  };
}

function eventProps(
  event: BriefEvent,
  existing: Record<string, unknown>,
  extra: Record<string, unknown>,
): Record<string, unknown> {
  const { endTime: _end, mapsUrl: _maps, ...rest } = existing;
  return {
    ...rest,
    title: event.title,
    date: event.date,
    startTime: event.startTime,
    ...(event.endTime ? { endTime: event.endTime } : {}),
    timeZone: event.timeZone,
    venue: event.venue,
    address: event.address,
    ...(event.mapsUrl ? { mapsUrl: event.mapsUrl } : {}),
    description: event.description,
    icon: event.icon,
    ...extra,
  };
}

export const BRIEF_PARTS = {
  cover: "Sampul",
  couple: "Mempelai",
  event: "Acara",
  countdown: "Hitung mundur",
  story: "Cerita",
  gift: "Hadiah",
  gallery: "Galeri",
  rsvp: "RSVP",
  video: "Video",
  wishes: "Ucapan",
} as const;
export type BriefPart = keyof typeof BRIEF_PARTS;

type Props = Record<string, unknown>;

/** New props for one block, or null to leave it as it is. */
type Filler = (
  props: Props,
  brief: InvitationBrief,
  /** For event blocks: the event and what else goes on its card. */
  event: { readonly data: BriefEvent; readonly extra: Props } | undefined,
) => Props | null;

function asImage(
  photo: InvitationBrief["cover"]["logo"],
  alt: string,
): Record<string, unknown> | undefined {
  return photo
    ? { path: photo.path, width: photo.width, height: photo.height, alt }
    : undefined;
}

const fillCover: Filler = (props, brief) => {
  const first = mainEvent(brief);
  const { cover } = brief;
  const couple = `${brief.groom.nickname} & ${brief.bride.nickname}`;
  const { logo: _logo, backgroundImageMobile: _mobile, ...rest } = props;
  const logo = cover.showLogo
    ? asImage(cover.logo, `Logo ${couple}`)
    : undefined;
  const mobile = asImage(cover.mobilePhoto, "");
  return {
    ...rest,
    title: cover.title || couple,
    ...(cover.topText ? { eyebrow: cover.topText } : {}),
    bottomText: cover.bottomText,
    ...(first ? { dateText: formatBriefDate(first.date) } : {}),
    // The theme's sample photo is kept until the customer sends their own.
    ...(cover.desktopPhoto
      ? { backgroundImage: asImage(cover.desktopPhoto, "") }
      : {}),
    ...(mobile ? { backgroundImageMobile: mobile } : {}),
    ...(logo ? { logo } : {}),
  };
};

const fillCouple: Filler = (props, brief) => {
  const partners = Array.isArray(props.partners) ? props.partners : [];
  const { couple } = brief;
  return {
    ...props,
    ...(couple.title ? { title: couple.title } : {}),
    ...(couple.subtitle ? { intro: couple.subtitle } : {}),
    order: couple.brideFirst ? "bride_first" : "groom_first",
    photos: couple.showPhotos ? "show" : "hide",
    partners: [
      person(brief.groom, partners[0]),
      person(brief.bride, partners[1]),
    ],
  };
};

const fillEvent: Filler = (props, _brief, event) =>
  event ? eventProps(event.data, props, event.extra) : null;

const fillCountdown: Filler = (props, brief) => {
  const main = mainEvent(brief);
  // Events are entered in local time of their zone.
  return main
    ? {
        ...props,
        target: `${main.date}T${main.startTime}:00${TIME_ZONE_OFFSETS[main.timeZone]}`,
      }
    : null;
};

const fillStory: Filler = (props, brief) => {
  if (!brief.story) return null;
  const chapters = Array.isArray(props.chapters) ? props.chapters : [];
  const first = (chapters[0] ?? {}) as Props;
  const title =
    typeof first.title === "string" && first.title ? first.title : "Kisah Kami";
  return { ...props, chapters: [{ ...first, title, body: brief.story }] };
};

const fillGift: Filler = (props, brief) => {
  const { giftAccounts, giftAddress } = brief;
  if (giftAccounts.length === 0 && !giftAddress) return null;
  return {
    ...props,
    ...(giftAccounts.length > 0 ? { accounts: giftAccounts } : {}),
    ...(giftAddress
      ? { address: giftAddress, recipient: brief.bride.fullName }
      : {}),
  };
};

const fillGallery: Filler = (props, brief) =>
  brief.photos.length > 0
    ? {
        ...props,
        ...(brief.gallery.title ? { title: brief.gallery.title } : {}),
        intro: brief.gallery.description,
        photos: brief.photos.map(({ path, width, height }) => ({
          photo: { path, width, height, alt: "" },
        })),
      }
    : null;

/** Left as the theme has it until the customer writes their own title or intro. */
const fillWishes: Filler = (props, { wishes }) =>
  wishes.title || wishes.description
    ? {
        ...props,
        ...(wishes.title ? { title: wishes.title } : {}),
        intro: wishes.description,
      }
    : null;

const fillVideo: Filler = (props, brief) => {
  const { videos } = brief;
  if (videos.items.length === 0) return null;
  return {
    ...props,
    ...(videos.title ? { title: videos.title } : {}),
    intro: videos.description,
    videos: videos.items.map(({ title, url }) => ({ title, url })),
  };
};

const fillRsvp: Filler = (props, brief) => {
  const { rsvp } = brief;
  return {
    ...props,
    question: rsvp.question,
    attendLabel: rsvp.attendLabel,
    declineLabel: rsvp.declineLabel,
    paxQuestion: rsvp.paxQuestion,
    maxPax: rsvp.maxPax,
    eventChoice: rsvp.showEventChoice ? "show" : "hide",
    attendMessage: rsvp.attendMessage,
    declineMessage: rsvp.declineMessage,
  };
};

/** "Settingan Cover Pembuka" onto the theme (root props). */
function withOpening(
  root: unknown,
  opening: InvitationBrief["opening"],
): unknown {
  const base = typeof root === "object" && root !== null ? root : {};
  const props = (base as { props?: Record<string, unknown> }).props ?? {};
  const loading = opening.loading;
  return {
    ...base,
    props: {
      ...props,
      opening: opening.show ? "gate" : "none",
      openingScreen: {
        title: opening.title,
        greeting: opening.greeting,
        buttonText: opening.buttonText,
        showGuestName: opening.showGuestName,
        effect: opening.effect,
        effectIntensity: opening.effectIntensity,
        effectSpeed: opening.effectSpeed,
        ...(opening.desktopPhoto
          ? { image: asImage(opening.desktopPhoto, "") }
          : {}),
        ...(opening.mobilePhoto
          ? { imageMobile: asImage(opening.mobilePhoto, "") }
          : {}),
        loading: {
          show: loading.show,
          background: loading.background,
          content: loading.content,
          ...(loading.logo ? { logo: asImage(loading.logo, "") } : {}),
          text: loading.text,
          textColor: loading.textColor,
          loadingText: loading.loadingText,
          loadingTextColor: loading.loadingTextColor,
        },
      },
    },
  };
}

/**
 * The customer's on/off switches ("Tampilkan RSVP", "Foto", "Video") show or hide the
 * sections of that type (see theme.hiddenBlocks); other hidden sections stay as they are.
 */
function withVisibility(
  root: unknown,
  content: readonly LayoutBlock[],
  shown: Readonly<Record<string, boolean>>,
): unknown {
  const base = typeof root === "object" && root !== null ? root : {};
  const props = (base as { props?: Record<string, unknown> }).props ?? {};
  let hidden = Array.isArray(props.hiddenBlocks)
    ? props.hiddenBlocks.filter((id): id is string => typeof id === "string")
    : [];
  let touched = false;
  for (const [type, show] of Object.entries(shown)) {
    const ids = content.flatMap((block) =>
      block.type === type && typeof block.props?.id === "string"
        ? [block.props.id]
        : [],
    );
    if (ids.length === 0) continue;
    touched = true;
    hidden = show
      ? hidden.filter((id) => !ids.includes(id))
      : [...new Set([...hidden, ...ids])];
  }
  if (!touched) return root;
  return { ...base, props: { ...props, hiddenBlocks: hidden } };
}

const FILLERS: Readonly<Record<BriefPart, Filler>> = {
  cover: fillCover,
  couple: fillCouple,
  event: fillEvent,
  countdown: fillCountdown,
  story: fillStory,
  gift: fillGift,
  gallery: fillGallery,
  rsvp: fillRsvp,
  video: fillVideo,
  wishes: fillWishes,
};

function isBriefPart(type: string): type is BriefPart {
  return Object.hasOwn(BRIEF_PARTS, type);
}

/**
 * Fills the theme's blocks with the customer's data, so the team only polishes the result.
 * Blocks the theme does not have are skipped; nothing is added or removed, and anything
 * the data does not cover (photos on people, intros, styling) is kept. Event blocks take
 * the events in order.
 */
export function applyBriefToLayout(
  layout: unknown,
  brief: InvitationBrief,
): { readonly layout: unknown; readonly filled: readonly BriefPart[] } {
  if (!isLayout(layout)) {
    return { layout, filled: [] };
  }
  const filled = new Set<BriefPart>();
  const events = publicEvents(brief);
  let eventIndex = 0;
  const nextEvent = () => {
    const data = events[eventIndex];
    const index = eventIndex;
    eventIndex += 1;
    if (!data) return undefined;
    const isFirstOfDay =
      events.findIndex((item) => item.date === data.date) === index;
    return {
      data,
      extra: {
        // The section title goes on the first event card only.
        sectionTitle: index === 0 ? brief.eventsSection.title : "",
        sectionIntro: index === 0 ? brief.eventsSection.description : "",
        ...dresscodeProps(brief, data, isFirstOfDay),
      },
    };
  };

  const content = layout.content.map((block): LayoutBlock => {
    if (!isBriefPart(block.type)) return block;
    const event = block.type === "event" ? nextEvent() : undefined;
    const props = FILLERS[block.type](block.props ?? {}, brief, event);
    if (!props) return block;
    filled.add(block.type);
    return { ...block, props };
  });

  return {
    layout: {
      ...layout,
      content,
      root: withVisibility(withOpening(layout.root, brief.opening), content, {
        rsvp: brief.rsvp.show,
        gallery: brief.gallery.show,
        video: brief.videos.show,
      }),
    },
    filled: [...filled],
  };
}
