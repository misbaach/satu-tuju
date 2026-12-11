const BASE =
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold disabled:opacity-60";

const SIZES = {
  sm: "min-h-9 px-3 text-xs",
  md: "min-h-11 px-4 text-sm",
  form: "min-h-11 w-full px-4 py-2.5 text-base",
} as const;

const VARIANTS = {
  /** The one main action per screen: pink with ink text, outlined, hard shadow. */
  primary: "nb-press border-2 border-ink bg-brand text-ink",
  secondary: "nb-press border-2 border-ink bg-surface text-ink",
  quiet: "text-ink transition-colors duration-150 hover:bg-muted",
  /** Irreversible actions: destructive fill, still outlined. */
  danger: "nb-press border-2 border-ink bg-danger text-white",
  /** Destructive actions that should not compete with the page's primary action. */
  dangerQuiet:
    "text-danger transition-colors duration-150 hover:bg-status-warn-soft",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;
export type ButtonSize = keyof typeof SIZES;

/** One source of truth for every button-like control and link. */
export function buttonClass(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
): string {
  return `${BASE} ${SIZES[size]} ${VARIANTS[variant]}`;
}

/** Classes for buttons and links that look like buttons (light neobrutalism). */
export const BUTTON_CLASSES = {
  primary: buttonClass("primary"),
  secondary: buttonClass("secondary"),
  quiet: buttonClass("quiet"),
  danger: buttonClass("danger"),
  dangerQuiet: buttonClass("dangerQuiet"),
} as const;

/** Wide submit button used in the team's dialogs. */
export const SUBMIT_BUTTON = `${buttonClass("primary")} w-full`;
