import { CheckIcon } from "./icons";

/** "suggested" is the pink ring for the step the user should do next. */
export type StepMarkerState = "done" | "current" | "suggested" | "todo";

const CIRCLE_CLASSES: Readonly<Record<StepMarkerState, string>> = {
  done: "border-2 border-ink bg-ink text-white",
  current: "border-2 border-ink bg-surface text-ink shadow-hard-sm",
  suggested: "border-2 border-ink bg-brand text-ink shadow-hard-sm",
  todo: "border-2 border-dashed border-ink-soft bg-surface text-ink-soft",
};

/**
 * A numbered circle of a horizontal progress line, plus the connector to the next step
 * (desktop only). Decorative: the step's text carries the meaning.
 */
export function StepMarker({
  state,
  number,
  isLast,
  orientation = "horizontal",
}: {
  readonly state: StepMarkerState;
  readonly number: number;
  readonly isLast: boolean;
  /** "vertical" drops the connector and the full-width sizing of a step row. */
  readonly orientation?: "horizontal" | "vertical";
}) {
  const horizontal = orientation === "horizontal";
  return (
    <span
      aria-hidden="true"
      className={
        horizontal ? "flex items-center sm:w-full" : "flex items-center"
      }
    >
      <span
        className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-150 ${CIRCLE_CLASSES[state]}`}
      >
        {state === "done" ? <CheckIcon size={14} /> : number}
      </span>
      {isLast || !horizontal ? null : (
        <span
          className={`mx-2 hidden h-0.5 flex-1 sm:block ${state === "done" ? "bg-ink" : "bg-line"}`}
        />
      )}
    </span>
  );
}
