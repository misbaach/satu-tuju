/**
 * The customer area's softer look: thin warm lines and rounded cards instead of ink
 * outlines and hard shadows. The one main action keeps the pink, outlined button.
 */
export const SOFT_CARD = "rounded-2xl border border-line bg-surface";

export const SOFT_BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-paper disabled:cursor-not-allowed disabled:opacity-50";

export const SOFT_BUTTON_SM =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink transition-colors duration-150 hover:bg-paper disabled:cursor-not-allowed disabled:opacity-50";

export const PRIMARY_BUTTON =
  "nb-press inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-ink bg-brand px-5 text-sm font-bold text-ink disabled:cursor-not-allowed disabled:border-line disabled:bg-muted disabled:text-ink-soft disabled:shadow-none";

export const PRIMARY_BUTTON_SM =
  "nb-press inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border-2 border-ink bg-brand px-3 text-xs font-bold text-ink disabled:cursor-not-allowed disabled:border-line disabled:bg-muted disabled:text-ink-soft disabled:shadow-none";

/** Rounded choice chips (templates, "Sisipkan data"). */
export const CHIP =
  "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors duration-150 hover:bg-paper aria-pressed:border-ink aria-pressed:bg-brand aria-pressed:font-semibold";

export const FIELD =
  "block w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink placeholder:text-ink-soft/70 outline-none transition-colors focus:border-ink focus:ring-2 focus:ring-brand/40";
