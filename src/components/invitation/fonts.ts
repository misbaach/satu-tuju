import {
  Alex_Brush,
  Cinzel,
  Cormorant_Garamond,
  Courier_Prime,
  Great_Vibes,
  Italiana,
  Josefin_Sans,
  Mrs_Saint_Delafield,
  Old_Standard_TT,
  Playfair_Display,
  Poppins,
  Tenor_Sans,
} from "next/font/google";
import localFont from "next/font/local";
import type { FontKey } from "@/domain/invitation/theme";

// Not preloaded and swapped in: text renders immediately with a fallback, so fonts
// never delay the first paint on slow mobile connections. Browsers only download the
// files a page actually uses, so unused theme fonts cost nothing.
const serif = Playfair_Display({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-inv-serif",
});

const script = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
  variable: "--font-inv-script",
});

const classic = Old_Standard_TT({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
  variable: "--font-inv-classic",
});

const tenor = Tenor_Sans({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
  variable: "--font-inv-tenor",
});

const italiana = Italiana({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
  variable: "--font-inv-italiana",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  preload: false,
  variable: "--font-inv-cormorant",
});

const signature = Mrs_Saint_Delafield({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
  variable: "--font-inv-signature",
});

const cinzel = Cinzel({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-inv-cinzel",
});

const josefin = Josefin_Sans({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-inv-josefin",
});

const brush = Alex_Brush({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
  variable: "--font-inv-brush",
});

const typewriter = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
  variable: "--font-inv-typewriter",
});

/*
 * Safir's own faces (its template's defaults), also offered in the editor.
 * Angelle is a commercial font (rmdndsign): its web licence must cover the invitations.
 */
const angelle = localFont({
  src: [
    { path: "./fonts/angelle-regular.woff2", weight: "400" },
    { path: "./fonts/angelle-bold.woff2", weight: "700" },
  ],
  display: "swap",
  preload: false,
  variable: "--font-inv-angelle",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-inv-poppins",
});

/** Playfair doubles as the vendor UI display face (see globals.css `--font-display`). */
export const DISPLAY_FONT_VARIABLE = serif.variable;

export const FONT_VARIABLE_CLASSES = [
  serif,
  script,
  classic,
  tenor,
  italiana,
  cormorant,
  signature,
  cinzel,
  josefin,
  brush,
  typewriter,
  angelle,
  poppins,
]
  .map((font) => font.variable)
  .join(" ");

export const FONT_STACKS: Readonly<Record<FontKey, string>> = {
  serif: "var(--font-inv-serif), Georgia, serif",
  script: "var(--font-inv-script), cursive",
  sans: "ui-sans-serif, system-ui, sans-serif",
  classic: "var(--font-inv-classic), Georgia, serif",
  tenor: "var(--font-inv-tenor), ui-sans-serif, sans-serif",
  italiana: "var(--font-inv-italiana), Georgia, serif",
  cormorant: "var(--font-inv-cormorant), Georgia, serif",
  signature: "var(--font-inv-signature), cursive",
  cinzel: "var(--font-inv-cinzel), Georgia, serif",
  josefin: "var(--font-inv-josefin), ui-sans-serif, sans-serif",
  brush: "var(--font-inv-brush), cursive",
  typewriter: "var(--font-inv-typewriter), ui-monospace, monospace",
  angelle: 'var(--font-inv-angelle), "Cormorant Garamond", Georgia, serif',
  poppins: "var(--font-inv-poppins), ui-sans-serif, system-ui, sans-serif",
};
