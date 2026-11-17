import { z } from "zod";
import { SITE_ASSET_PREFIX } from "./asset-url";
import { EVENT_ICONS } from "./brief-limits";
import { youTubeId } from "./youtube";

/**
 * Props contract for every component the renderer knows, keyed by `library_items.code`.
 * The database may add variants (different default props) of these codes without a deploy;
 * a brand-new code needs a schema here and a renderer in src/components/invitation.
 */

const MAX_GALLERY_IMAGES = 30;
const PUBLIC_BUCKETS = ["invitation-media", "library-assets"] as const;

const shortText = z.string().trim().max(120);
const longText = z.string().trim().max(2000);

const STORAGE_PATH = /^[A-Za-z0-9][A-Za-z0-9/_.-]*$/;
/** Files in the app's `public/` folder may have spaces and "&" ("Dani & Rinita"). */
const SITE_PATH = /^site\/[A-Za-z0-9][A-Za-z0-9 &()/_.-]*$/;

/**
 * Object path inside a public Storage bucket, e.g. "invitation-media/<invitation>/<uuid>.webp",
 * or an image shipped in the app's `public/` folder, "site/images/…" (see asset-url.ts).
 */
export const imageSchema = z.object({
  path: z
    .string()
    .refine(
      (path) => STORAGE_PATH.test(path) || SITE_PATH.test(path),
      "Path tidak valid.",
    )
    .refine((path) => !path.includes(".."), "Path tidak valid.")
    .refine(
      (path) =>
        path.startsWith(SITE_ASSET_PREFIX) ||
        PUBLIC_BUCKETS.some((bucket) => path.startsWith(`${bucket}/`)),
      "Gambar harus berada di bucket publik.",
    ),
  width: z.int().positive(),
  height: z.int().positive(),
  alt: shortText.default(""),
});
export type ImageAsset = z.output<typeof imageSchema>;

/** Optional links are stored as "" when left empty in the editor. */
const optionalHttpsUrl = z
  .union([z.literal(""), z.url({ protocol: /^https$/ })])
  .default("");

const alignment = z.enum(["left", "center", "right"]).default("center");

const blockId = z.string().min(1);

const personSchema = z.object({
  name: shortText.min(1),
  fullName: shortText.default(""),
  parents: shortText.default(""),
  /** Username without "@"; empty hides the link. */
  instagram: z
    .string()
    .trim()
    .regex(/^@?[A-Za-z0-9._]{0,30}$/, "Username Instagram tidak valid.")
    .transform((value) => value.replace(/^@/, ""))
    .default(""),
  photo: imageSchema.optional(),
  bio: longText.default(""),
  /** "hide" keeps the parents' names out of the invitation. */
  parentsShown: z.enum(["show", "hide"]).default("show"),
});

const MAX_STORY_CHAPTERS = 6;
const MAX_GIFT_ACCOUNTS = 4;

export const BLOCK_SCHEMAS = {
  cover: z.object({
    id: blockId,
    eyebrow: shortText.default("The Wedding of"),
    title: shortText.min(1),
    dateText: shortText.default(""),
    guestGreeting: shortText.default("Kepada Yth. Bapak/Ibu/Saudara/i"),
    backgroundImage: imageSchema.optional(),
    /** Portrait photo for phones; the desktop photo is used when missing. */
    backgroundImageMobile: imageSchema.optional(),
    /** Monogram / initials above the names. */
    logo: imageSchema.optional(),
    /** Under the date, e.g. the couple's hashtag. */
    bottomText: shortText.default(""),
  }),
  text: z.object({
    id: blockId,
    title: shortText.default(""),
    body: longText.min(1),
    variant: z.enum(["plain", "quote"]).default("plain"),
    align: alignment,
  }),
  couple: z.object({
    id: blockId,
    title: shortText.default(""),
    intro: longText.default(""),
    /** partners[0] is the groom; "bride_first" shows the bride first. */
    order: z.enum(["groom_first", "bride_first"]).default("groom_first"),
    photos: z.enum(["show", "hide"]).default("show"),
    partners: z.tuple([personSchema, personSchema]),
    separator: z.string().trim().max(5).default("&"),
  }),
  event: z.object({
    id: blockId,
    title: shortText.min(1),
    date: z.iso.date(),
    startTime: z.iso.time({ precision: -1 }),
    endTime: z.iso.time({ precision: -1 }).optional(),
    timeZone: z.enum(["WIB", "WITA", "WIT"]).default("WIB"),
    venue: shortText.min(1),
    address: longText.default(""),
    mapsUrl: z.url({ protocol: /^https$/ }).optional(),
    /** Live streaming link (Instagram, YouTube, Zoom). */
    streamUrl: optionalHttpsUrl,
    icon: z.enum(EVENT_ICONS).default("none"),
    description: longText.default(""),
    /** Shown above the card, usually on the first event only ("Hari Pernikahan"). */
    sectionTitle: shortText.default(""),
    sectionIntro: longText.default(""),
    dresscodeNote: longText.default(""),
    dresscodeColors: z
      .array(
        z.object({
          color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna tidak valid."),
        }),
      )
      .max(6)
      .default([]),
  }),
  countdown: z.object({
    id: blockId,
    title: shortText.default("Menuju Hari Bahagia"),
    target: z.iso.datetime({ offset: true }),
  }),
  gallery: z.object({
    id: blockId,
    title: shortText.default("Galeri"),
    intro: longText.default(""),
    photos: z
      .array(z.object({ photo: imageSchema }))
      .min(1)
      .max(MAX_GALLERY_IMAGES),
  }),
  /** YouTube videos ("Galeri Video"); a Premium feature (advanced media). */
  video: z.object({
    id: blockId,
    title: shortText.default("Galeri Video"),
    intro: longText.default(""),
    videos: z
      .array(
        z.object({
          title: shortText.default(""),
          url: z
            .string()
            .trim()
            .refine((value) => youTubeId(value) !== null, {
              error: "Link YouTube tidak valid.",
            }),
        }),
      )
      .min(1)
      .max(6),
  }),
  story: z.object({
    id: blockId,
    title: shortText.default("Cerita Kami"),
    chapters: z
      .array(
        z.object({
          title: shortText.min(1),
          body: longText.min(1),
          photo: imageSchema.optional(),
        }),
      )
      .min(1)
      .max(MAX_STORY_CHAPTERS),
  }),
  gift: z.object({
    id: blockId,
    title: shortText.default("Amplop Digital"),
    intro: longText.default(""),
    accounts: z
      .array(
        z.object({
          bank: shortText.min(1),
          number: z
            .string()
            .trim()
            .regex(/^[0-9][0-9 -]{3,29}$/, "Nomor rekening tidak valid."),
          holder: shortText.min(1),
        }),
      )
      .max(MAX_GIFT_ACCOUNTS)
      .default([]),
    /** "Kirim Kado": physical gifts; empty hides the address. */
    recipient: shortText.default(""),
    address: longText.default(""),
  }),
  rsvp: z.object({
    id: blockId,
    title: shortText.default("Konfirmasi Kehadiran"),
    intro: longText.default(""),
    /** "Pengaturan RSVP": the customer's own wording. */
    question: shortText.default(""),
    attendLabel: shortText.default("Hadir"),
    declineLabel: shortText.default("Tidak hadir"),
    paxQuestion: shortText.default("Jumlah orang"),
    maxPax: z.coerce.number().int().min(1).max(10).default(10),
    /** "show": attending guests tick the events they come to. */
    eventChoice: z.enum(["show", "hide"]).default("hide"),
    attendMessage: longText.default(""),
    declineMessage: longText.default(""),
  }),
  wishes: z.object({
    id: blockId,
    title: shortText.default("Ucapan & Doa"),
    intro: longText.default(""),
  }),
} as const;

export type BlockType = keyof typeof BLOCK_SCHEMAS;
export type BlockProps<Type extends BlockType> = z.output<
  (typeof BLOCK_SCHEMAS)[Type]
>;

export function isBlockType(type: string): type is BlockType {
  return Object.hasOwn(BLOCK_SCHEMAS, type);
}
