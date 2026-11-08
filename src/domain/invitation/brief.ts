import { z } from "zod";
import {
  BRIEF_LIMITS,
  type BriefDayInput,
  type BriefEventInput,
  type BriefPersonInput,
  type BriefPhoto,
  type BriefRsvpInput,
  type BriefSectionInput,
  DEFAULT_RSVP,
  EMPTY_BRIEF,
  EMPTY_COUPLE,
  EMPTY_COVER,
  EMPTY_OPENING,
  EVENT_ICONS,
  emptyDay,
  type InvitationBriefInput,
  MAX_RSVP_PAX_SETTING,
  OPENING_EFFECTS,
  TIME_ZONES,
} from "./brief-limits";
import { youTubeId } from "./youtube";

/**
 * The customer's invitation data ("Data undangan"): what the team needs to build it.
 * Stored as JSON on the invitation; everything optional is an empty string or list.
 */
const shortText = z.string().trim().max(BRIEF_LIMITS.shortText);
const longText = z.string().trim().max(BRIEF_LIMITS.longText);
const required = (message: string) => shortText.min(1, message);

const photoSchema = z.object({
  path: z
    .string()
    .regex(
      /^invitation-media\/[0-9a-f-]{36}\/[A-Za-z0-9_.-]+$/,
      "Foto tidak valid.",
    ),
  width: z.int().positive(),
  height: z.int().positive(),
  name: z.string().max(200).optional(),
  size: z.int().nonnegative().optional(),
});

const personSchema = (who: string) =>
  z.object({
    nickname: required(`Nama panggilan ${who} wajib diisi.`),
    fullName: required(`Nama lengkap ${who} wajib diisi.`),
    parents: shortText.default(""),
    instagram: z
      .string()
      .trim()
      .regex(/^@?[A-Za-z0-9._]{0,30}$/, "Username Instagram tidak valid.")
      .transform((value) => value.replace(/^@/, ""))
      .default(""),
    showParents: z.boolean().default(true),
    bio: longText.default(""),
    photo: photoSchema.nullable().default(null),
  });

const coupleSchema = z
  .object({
    title: shortText.default(""),
    subtitle: longText.default(""),
    brideFirst: z.boolean().default(false),
    showPhotos: z.boolean().default(true),
  })
  .prefault({});

const rsvpSchema = z
  .object({
    show: z.boolean().default(DEFAULT_RSVP.show),
    question: shortText.default(DEFAULT_RSVP.question),
    attendLabel: shortText
      .min(1, "Teks tombol datang wajib diisi.")
      .default(DEFAULT_RSVP.attendLabel),
    declineLabel: shortText
      .min(1, "Teks tombol tidak datang wajib diisi.")
      .default(DEFAULT_RSVP.declineLabel),
    paxQuestion: shortText.default(DEFAULT_RSVP.paxQuestion),
    maxPax: z
      .int("Isi dengan angka.")
      .min(1, "Minimal 1 orang.")
      .max(MAX_RSVP_PAX_SETTING, `Maksimal ${MAX_RSVP_PAX_SETTING} orang.`)
      .default(DEFAULT_RSVP.maxPax),
    showEventChoice: z.boolean().default(DEFAULT_RSVP.showEventChoice),
    attendMessage: longText.default(""),
    declineMessage: longText.default(""),
  })
  .prefault({});

const sectionSchema = {
  show: z.boolean().default(true),
  title: shortText.default(""),
  description: longText.default(""),
};

const videoSchema = z.object({
  title: shortText.default(""),
  url: z
    .string()
    .trim()
    .refine((value) => youTubeId(value) !== null, {
      error: "Tempel link video YouTube, mis. https://youtu.be/abc123.",
    }),
});

const colorOr = (fallback: string) =>
  z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Warna harus berformat hex, mis. #9f1239.")
    .default(fallback);

const coverSchema = z
  .object({
    showLogo: z.boolean().default(EMPTY_COVER.showLogo),
    logo: photoSchema.nullable().default(null),
    title: shortText.default(""),
    topText: shortText.default(""),
    bottomText: shortText.default(""),
    desktopPhoto: photoSchema.nullable().default(null),
    mobilePhoto: photoSchema.nullable().default(null),
  })
  .prefault({});

const openingSchema = z
  .object({
    show: z.boolean().default(EMPTY_OPENING.show),
    title: shortText.default(""),
    greeting: shortText.default(EMPTY_OPENING.greeting),
    buttonText: z
      .string()
      .trim()
      .min(1, "Teks tombol wajib diisi.")
      .max(40)
      .default(EMPTY_OPENING.buttonText),
    showGuestName: z.boolean().default(EMPTY_OPENING.showGuestName),
    effect: z.enum(OPENING_EFFECTS).default("none"),
    effectIntensity: z.int().min(1).max(5).default(3),
    effectSpeed: z.enum(["normal", "fast"]).default("normal"),
    desktopPhoto: photoSchema.nullable().default(null),
    mobilePhoto: photoSchema.nullable().default(null),
    loading: z
      .object({
        show: z.boolean().default(false),
        background: colorOr(EMPTY_OPENING.loading.background),
        content: z.enum(["logo", "text"]).default("text"),
        logo: photoSchema.nullable().default(null),
        text: z.string().trim().max(60).default(""),
        textColor: colorOr(EMPTY_OPENING.loading.textColor),
        loadingText: z.string().trim().max(60).default(""),
        loadingTextColor: colorOr(EMPTY_OPENING.loading.loadingTextColor),
      })
      .prefault({}),
  })
  .prefault({});

const wishesSchema = z
  .object({ title: shortText.default(""), description: longText.default("") })
  .prefault({});

const optionalHttpsUrl = z
  .union([
    z.literal(""),
    z.url({ protocol: /^https$/, error: "Link harus diawali https://." }),
  ])
  .default("");

const eventSchema = z.object({
  title: required("Nama acara wajib diisi, mis. Akad Nikah."),
  date: z.iso.date("Tanggal acara wajib diisi."),
  startTime: z.iso.time({ precision: -1, error: "Jam mulai wajib diisi." }),
  endTime: z.union([z.literal(""), z.iso.time({ precision: -1 })]).default(""),
  timeZone: z.enum(TIME_ZONES).default("WIB"),
  venue: required("Nama tempat wajib diisi."),
  address: longText.default(""),
  mapsUrl: optionalHttpsUrl,
  description: longText.default(""),
  main: z.boolean().default(false),
  private: z.boolean().default(false),
  icon: z.enum(EVENT_ICONS).default("none"),
});

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna tidak valid.");

const daySchema = z.object({
  date: z.iso.date("Tanggal wajib diisi."),
  description: longText.default(""),
  sameLocation: z.boolean().default(false),
  dresscode: z
    .object({
      enabled: z.boolean().default(false),
      description: longText.default(""),
      colors: z.array(hexColor).max(BRIEF_LIMITS.dresscodeColors).default([]),
      men: photoSchema.nullable().default(null),
      women: photoSchema.nullable().default(null),
      notes: longText.default(""),
    })
    .prefault({}),
});

export const invitationBriefSchema = z.object({
  groom: personSchema("mempelai pria"),
  bride: personSchema("mempelai wanita"),
  couple: coupleSchema,
  eventsSection: z
    .object({
      title: shortText.default(""),
      description: longText.default(""),
    })
    .prefault({}),
  events: z
    .array(eventSchema)
    .min(1, "Isi minimal satu acara.")
    .max(BRIEF_LIMITS.events),
  days: z.array(daySchema).max(BRIEF_LIMITS.days).default([]),
  rsvp: rsvpSchema,
  gallery: z.object(sectionSchema).prefault({}),
  cover: coverSchema,
  opening: openingSchema,
  wishes: wishesSchema,
  videos: z
    .object({
      ...sectionSchema,
      items: z.array(videoSchema).max(BRIEF_LIMITS.videos).default([]),
    })
    .prefault({}),
  story: longText.default(""),
  giftAccounts: z
    .array(
      z.object({
        bank: required("Nama bank / e-wallet wajib diisi."),
        number: z
          .string()
          .trim()
          .regex(/^[0-9][0-9 -]{3,29}$/, "Nomor rekening tidak valid."),
        holder: required("Nama pemilik rekening wajib diisi."),
      }),
    )
    .max(BRIEF_LIMITS.giftAccounts)
    .default([]),
  giftAddress: longText.default(""),
  photos: z.array(photoSchema).max(BRIEF_LIMITS.photos).default([]),
  guestList: z.string().max(BRIEF_LIMITS.guestList).default(""),
  music: shortText.default(""),
  notes: longText.default(""),
});

export type InvitationBrief = z.output<typeof invitationBriefSchema>;

/** "Informasi Mempelai" on its own: the couple, saved without the rest of the data. */
export const briefCoupleSchema = invitationBriefSchema.pick({
  groom: true,
  bride: true,
  couple: true,
});
export type BriefCouple = z.output<typeof briefCoupleSchema>;

/** "Galeri Foto & Video" on its own. */
export const briefGallerySchema = invitationBriefSchema.pick({
  gallery: true,
  photos: true,
  videos: true,
});

/** "Ucapan Pernikahan" on its own. */
export const briefWishesSchema = invitationBriefSchema.pick({ wishes: true });

/** "Settingan Cover" on its own. */
export const briefCoverSchema = invitationBriefSchema.pick({ cover: true });

/** "Settingan Cover Pembuka" on its own. */
export const briefOpeningSchema = invitationBriefSchema.pick({ opening: true });

/** "Pengaturan RSVP" on its own. */
export const briefRsvpSchema = invitationBriefSchema.pick({ rsvp: true });

/** "Informasi Acara" on its own: the days and their events. */
export const briefEventsSchema = invitationBriefSchema.pick({
  eventsSection: true,
  events: true,
  days: true,
});

type PhotoOwner = Partial<
  Pick<
    InvitationBrief,
    "groom" | "bride" | "photos" | "days" | "cover" | "opening"
  >
>;

/** Every photo the data refers to: gallery, profile and dress code photos. */
export function briefPhotoPaths(brief: PhotoOwner): string[] {
  return [
    ...(brief.photos ?? []),
    brief.groom?.photo ?? null,
    brief.bride?.photo ?? null,
    ...(brief.days ?? []).flatMap((day) => [
      day.dresscode.men,
      day.dresscode.women,
    ]),
    brief.cover?.logo ?? null,
    brief.cover?.desktopPhoto ?? null,
    brief.cover?.mobilePhoto ?? null,
    brief.opening?.desktopPhoto ?? null,
    brief.opening?.mobilePhoto ?? null,
    brief.opening?.loading.logo ?? null,
  ]
    .filter((photo) => photo !== null)
    .map((photo) => photo.path);
}

/** Photos must have been uploaded for this invitation. */
export function briefPhotosBelongTo(
  brief: PhotoOwner,
  invitationId: string,
): boolean {
  return briefPhotoPaths(brief).every((path) =>
    path.startsWith(`invitation-media/${invitationId}/`),
  );
}

/** A stored brief as the form edits it (stored briefs are already valid). */
export function briefToInput(brief: InvitationBrief): InvitationBriefInput {
  return {
    ...brief,
    groom: { ...brief.groom },
    bride: { ...brief.bride },
    couple: { ...brief.couple },
    eventsSection: { ...brief.eventsSection },
    events: brief.events.map((event) => ({ ...event })),
    rsvp: { ...brief.rsvp },
    gallery: { ...brief.gallery },
    cover: { ...brief.cover },
    opening: { ...brief.opening, loading: { ...brief.opening.loading } },
    wishes: { ...brief.wishes },
    videos: {
      ...brief.videos,
      items: brief.videos.items.map((video) => ({ ...video })),
    },
    days: brief.days.map((day) => ({
      ...day,
      dresscode: { ...day.dresscode, colors: [...day.dresscode.colors] },
    })),
    giftAccounts: brief.giftAccounts.map((account) => ({ ...account })),
    photos: [...brief.photos],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function textOf(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function photoOf(value: unknown): BriefPhoto | null {
  const parsed = photoSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function oneOf<T extends string>(
  options: readonly T[],
  value: unknown,
  fallback: T,
): T {
  return options.includes(value as T) ? (value as T) : fallback;
}

function eventFrom(event: Record<string, unknown>): BriefEventInput {
  return {
    title: textOf(event.title),
    date: textOf(event.date),
    startTime: textOf(event.startTime),
    endTime: textOf(event.endTime),
    timeZone: oneOf(TIME_ZONES, event.timeZone, "WIB"),
    venue: textOf(event.venue),
    address: textOf(event.address),
    mapsUrl: textOf(event.mapsUrl),
    description: textOf(event.description),
    main: event.main === true,
    private: event.private === true,
    icon: oneOf(EVENT_ICONS, event.icon, "none"),
  };
}

function dayFrom(day: Record<string, unknown>): BriefDayInput {
  const dresscode = isRecord(day.dresscode) ? day.dresscode : {};
  const empty = emptyDay(textOf(day.date));
  return {
    ...empty,
    description: textOf(day.description),
    sameLocation: day.sameLocation === true,
    dresscode: {
      enabled: dresscode.enabled === true,
      description: textOf(dresscode.description),
      colors: Array.isArray(dresscode.colors)
        ? dresscode.colors.filter(
            (color): color is string => typeof color === "string",
          )
        : [],
      men: photoOf(dresscode.men),
      women: photoOf(dresscode.women),
      notes: textOf(dresscode.notes),
    },
  };
}

function rsvpFrom(value: unknown): BriefRsvpInput {
  const rsvp = isRecord(value) ? value : {};
  const text = (key: keyof BriefRsvpInput, fallback: string) =>
    typeof rsvp[key] === "string" ? (rsvp[key] as string) : fallback;
  const flag = (key: keyof BriefRsvpInput, fallback: boolean) =>
    typeof rsvp[key] === "boolean" ? (rsvp[key] as boolean) : fallback;
  return {
    show: flag("show", DEFAULT_RSVP.show),
    question: text("question", DEFAULT_RSVP.question),
    attendLabel: text("attendLabel", DEFAULT_RSVP.attendLabel),
    declineLabel: text("declineLabel", DEFAULT_RSVP.declineLabel),
    paxQuestion: text("paxQuestion", DEFAULT_RSVP.paxQuestion),
    maxPax:
      typeof rsvp.maxPax === "number" &&
      Number.isInteger(rsvp.maxPax) &&
      rsvp.maxPax >= 1 &&
      rsvp.maxPax <= MAX_RSVP_PAX_SETTING
        ? rsvp.maxPax
        : DEFAULT_RSVP.maxPax,
    showEventChoice: flag("showEventChoice", DEFAULT_RSVP.showEventChoice),
    attendMessage: text("attendMessage", ""),
    declineMessage: text("declineMessage", ""),
  };
}

/** Keeps the part of a draft that matches; anything malformed falls back to the default. */
function partFrom<T>(schema: z.ZodType<T>, value: unknown, fallback: T): T {
  const parsed = schema.safeParse(value ?? {});
  return parsed.success ? parsed.data : fallback;
}

function sectionFrom(value: unknown): BriefSectionInput {
  const section = isRecord(value) ? value : {};
  return {
    show: section.show !== false,
    title: textOf(section.title),
    description: textOf(section.description),
  };
}

function personFrom(value: unknown): BriefPersonInput {
  const person = isRecord(value) ? value : {};
  return {
    nickname: textOf(person.nickname),
    fullName: textOf(person.fullName),
    parents: textOf(person.parents),
    showParents: person.showParents !== false,
    instagram: textOf(person.instagram),
    bio: textOf(person.bio),
    photo: photoOf(person.photo),
  };
}

/**
 * Whatever is stored (a complete brief, or a draft saved one part at a time) as the
 * forms edit it; anything missing or malformed becomes the empty value.
 */
export function briefInputFrom(raw: unknown): InvitationBriefInput {
  const complete = invitationBriefSchema.safeParse(raw);
  if (complete.success) return briefToInput(complete.data);
  if (!isRecord(raw)) return structuredClone(EMPTY_BRIEF);
  const couple = isRecord(raw.couple) ? raw.couple : {};
  const events = Array.isArray(raw.events) ? raw.events.filter(isRecord) : [];
  return {
    ...EMPTY_BRIEF,
    groom: personFrom(raw.groom),
    bride: personFrom(raw.bride),
    couple: {
      ...EMPTY_COUPLE,
      title: textOf(couple.title),
      subtitle: textOf(couple.subtitle),
      brideFirst: couple.brideFirst === true,
      showPhotos: couple.showPhotos !== false,
    },
    eventsSection: {
      title: textOf(isRecord(raw.eventsSection) ? raw.eventsSection.title : ""),
      description: textOf(
        isRecord(raw.eventsSection) ? raw.eventsSection.description : "",
      ),
    },
    events:
      events.length > 0
        ? events.map(eventFrom)
        : EMPTY_BRIEF.events.map((event) => ({ ...event })),
    days: Array.isArray(raw.days) ? raw.days.filter(isRecord).map(dayFrom) : [],
    rsvp: rsvpFrom(raw.rsvp),
    gallery: sectionFrom(raw.gallery),
    cover: partFrom(coverSchema, raw.cover, { ...EMPTY_COVER }),
    wishes: partFrom(wishesSchema, raw.wishes, { title: "", description: "" }),
    opening: partFrom(openingSchema, raw.opening, {
      ...EMPTY_OPENING,
      loading: { ...EMPTY_OPENING.loading },
    }),
    videos: {
      ...sectionFrom(raw.videos),
      items:
        isRecord(raw.videos) && Array.isArray(raw.videos.items)
          ? raw.videos.items.filter(isRecord).map((video) => ({
              title: textOf(video.title),
              url: textOf(video.url),
            }))
          : [],
    },
    story: textOf(raw.story),
    giftAccounts: Array.isArray(raw.giftAccounts)
      ? raw.giftAccounts.filter(isRecord).map((account) => ({
          bank: textOf(account.bank),
          number: textOf(account.number),
          holder: textOf(account.holder),
        }))
      : [],
    giftAddress: textOf(raw.giftAddress),
    photos: Array.isArray(raw.photos)
      ? raw.photos.map(photoOf).filter((photo) => photo !== null)
      : [],
    guestList: textOf(raw.guestList),
    music: textOf(raw.music),
    notes: textOf(raw.notes),
  };
}
