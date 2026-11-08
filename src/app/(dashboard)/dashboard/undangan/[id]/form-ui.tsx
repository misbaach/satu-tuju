"use client";

export { Dialog as Modal } from "@/components/ui/dialog";

/** OFF | ON switch. */
export function OnOff({
  label,
  value,
  onChange,
  hint,
}: {
  readonly label: string;
  readonly value: boolean;
  readonly onChange: (value: boolean) => void;
  /** One line under the switch: what ON does. */
  readonly hint?: string;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <span aria-hidden="true" className="text-sm text-ink">
          {label}
        </span>
        <fieldset className="inline-flex overflow-hidden rounded-md border-2 border-ink text-xs font-bold">
          <legend className="sr-only">{label}</legend>
          {[false, true].map((option) => (
            <button
              key={String(option)}
              type="button"
              aria-pressed={value === option}
              onClick={() => onChange(option)}
              className="min-h-8 w-14 bg-surface text-ink-soft aria-pressed:bg-ink aria-pressed:text-white"
            >
              {option ? "ON" : "OFF"}
            </button>
          ))}
        </fieldset>
      </div>
      {hint ? <p className="mt-1 text-xs text-ink-soft">{hint}</p> : null}
    </div>
  );
}
