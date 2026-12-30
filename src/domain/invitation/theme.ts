import { z } from "zod";
import { imageSchema } from "./block-schemas";
import { OPENING_EFFECTS } from "./brief-limits";
import { MOTION_LEVELS } from "./motion";

export { OPENING_EFFECTS, type OpeningEffect } from "./brief-limits";

/** Font families the renderer ships; adding one requires a renderer change. */
export const FONT_KEYS = [
  "serif",
  "script",
  "sans",
  "classic",
  "tenor",
  "italiana",
  "cormorant",
  "signature",
  "cinzel",
  "josefin",
  "brush",
  "typewriter",
  "angelle",
  "poppins",
] as const;
export type FontKey = (typeof FONT_KEYS)[number];

export const FONT_CATEGORIES = [
  "serif",
  "sans",
  "display",
  "handwriting",
  "monospace",
] as const;
export type FontCategory = (typeof FONT_CATEGORIES)[number];

export const FONT_WEIGHTS = ["regular", "medium", "semibold", "bold"] as const;
export type FontWeight = (typeof FONT_WEIGHTS)[number];

export const FONT_WEIGHT_VALUES: Readonly<Record<FontWeight, number>> = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
};

export const LETTER_CASES = [
  "none",
  "capitalize",
  "uppercase",
  "lowercase",
] as const;
export type LetterCase = (typeof LETTER_CASES)[number];

export interface FontInfo {
  readonly name: string;
  readonly category: FontCategory;
  /** Weights the renderer loads; anything else would be faked by the browser. */
  readonly weights: readonly FontWeight[];
}

export const FONT_CATALOG: Readonly<Record<FontKey, FontInfo>> = {
  serif: { name: "Playfair Display", category: "serif", weights: FONT_WEIGHTS },
  classic: {
    name: "Old Standard",
    category: "serif",
    weights: ["regular", "bold"],
  },
  cormorant: { name: "Cormorant", category: "serif", weights: FONT_WEIGHTS },
  sans: { name: "Sans Modern", category: "sans", weights: FONT_WEIGHTS },
  josefin: { name: "Josefin Sans", category: "sans", weights: FONT_WEIGHTS },
  tenor: { name: "Tenor Sans", category: "sans", weights: ["regular"] },
  italiana: { name: "Italiana", category: "display", weights: ["regular"] },
  cinzel: { name: "Cinzel", category: "display", weights: FONT_WEIGHTS },
  script: {
    name: "Great Vibes",
    category: "handwriting",
    weights: ["regular"],
  },
  signature: {
    name: "Mrs Saint Delafield",
    category: "handwriting",
    weights: ["regular"],
  },
  brush: { name: "Alex Brush", category: "handwriting", weights: ["regular"] },
  typewriter: {
    name: "Courier Prime",
    category: "monospace",
    weights: ["regular", "bold"],
  },
  /** Safir's own faces (its template's defaults). */
  angelle: { name: "Angelle", category: "serif", weights: ["regular", "bold"] },
  poppins: { name: "Poppins", category: "sans", weights: FONT_WEIGHTS },
};

/** The weight actually drawn: one the font does not ship falls back to regular. */
export function supportedWeight(font: FontKey, weight: FontWeight): FontWeight {
  return FONT_CATALOG[font].weights.includes(weight) ? weight : "regular";
}

const hexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Warna harus berformat hex, mis. #9f1239.");

/** Size multiplier of a font role, set with the "Ukuran" slider. */
export const TEXT_SCALE = { min: 0.7, max: 1.5, step: 0.05 } as const;

function hexColorOr(fallback: string) {
  return z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Warna harus berformat hex, mis. #9f1239.")
    .default(fallback);
}

const textStyleSchema = z
  .object({
    weight: z.enum(FONT_WEIGHTS).default("regular"),
    letterCase: z.enum(LETTER_CASES).default("none"),
    scale: z.number().min(TEXT_SCALE.min).max(TEXT_SCALE.max).default(1),
  })
  .prefault({});

export const themeSchema = z.object({
  palette: z
    .object({
      primary: hexColor.default("#9f1239"),
      secondary: hexColor.default("#b08d57"),
      background: hexColor.default("#fffaf5"),
      text: hexColor.default("#292524"),
      button: hexColor.default("#9f1239"),
      /** Text on buttons; dark for light buttons such as gold. */
      buttonText: hexColor.default("#ffffff"),
    })
    .prefault({}),
  fonts: z
    .object({
      heading: z.enum(FONT_KEYS).default("serif"),
      accent: z.enum(FONT_KEYS).default("script"),
      body: z.enum(FONT_KEYS).default("sans"),
    })
    .prefault({}),
  /** Weight and letter case per font role, set in the editor's "Tipografi" tab. */
  textStyles: z
    .object({
      heading: textStyleSchema,
      accent: textStyleSchema,
      body: textStyleSchema,
    })
    .prefault({}),
  /**
   * Ornament set drawn around the content: "javanese" (gunungan, batik parang, jasmine,
   * dark and light sections), "floral" (hydrangea, arch photo frames) or "safir" (navy
   * linen, embossed flowers, blue hydrangeas, a navy envelope with a gold wax seal).
   */
  decor: z.enum(["none", "javanese", "floral", "safir"]).default("none"),
  /** "Full Motion" packages animate the page (see domain/invitation/motion.ts). */
  motion: z.enum(MOTION_LEVELS).default("standard"),
  /** Fixed menu at the bottom that jumps to the main sections. */
  navigation: z.boolean().default(false),
  /** "gate": guests first see a "Buka Undangan" screen (which also starts the music). */
  opening: z.enum(["none", "gate"]).default("none"),
  /** "Cover Pembuka": wording, photos and effect of the opening screen, and the loading screen. */
  openingScreen: z
    .object({
      /** Empty: the cover's names. */
      title: z.string().trim().max(120).default(""),
      /** Empty: the cover's greeting. */
      greeting: z.string().trim().max(120).default(""),
      buttonText: z.string().trim().max(40).default("Buka Undangan"),
      showGuestName: z.boolean().default(true),
      image: imageSchema.optional(),
      imageMobile: imageSchema.optional(),
      effect: z.enum(OPENING_EFFECTS).default("none"),
      /** 1 (very few) to 5 (very many). */
      effectIntensity: z.int().min(1).max(5).default(3),
      effectSpeed: z.enum(["normal", "fast"]).default("normal"),
      /** "Konten Loading Undangan": shown for a moment while the page opens. */
      loading: z
        .object({
          show: z.boolean().default(false),
          background: hexColorOr("#ffffff"),
          content: z.enum(["logo", "text"]).default("text"),
          logo: imageSchema.optional(),
          text: z.string().trim().max(60).default(""),
          textColor: hexColorOr("#1c1917"),
          loadingText: z.string().trim().max(60).default(""),
          loadingTextColor: hexColorOr("#1c1917"),
        })
        .prefault({}),
    })
    .prefault({}),
  /**
   * Block ids switched off in "Susunan": kept in the layout with their content, but not
   * shown to guests.
   */
  hiddenBlocks: z.array(z.string().min(1)).max(100).default([]),
});

export type Theme = z.output<typeof themeSchema>;
export type Palette = Theme["palette"];
export type FontRole = keyof Theme["fonts"];
export type TextStyle = Theme["textStyles"][FontRole];

export const DEFAULT_THEME: Theme = themeSchema.parse({});
