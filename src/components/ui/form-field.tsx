"use client";

import { type ComponentProps, useId } from "react";

export const INPUT =
  "block w-full rounded-lg border-2 border-ink bg-surface px-3 py-2.5 text-base text-ink outline-none placeholder:text-ink-soft/70 focus:ring-2 focus:ring-ink/15 aria-invalid:border-danger";

type FieldProps = Omit<ComponentProps<"input">, "id"> & {
  readonly label: string;
  readonly error?: string | undefined;
  readonly multiline?: boolean;
  readonly rows?: number;
  /** Visual marker for fields the server requires; no native required attr. */
  readonly required?: boolean;
};

/** Label, input (or textarea) and its error message, with the ids wired up. */
export function Field({
  label,
  error,
  multiline = false,
  rows,
  required = false,
  ...props
}: FieldProps) {
  const id = useId();
  const shared = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-required": required || undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
    className: INPUT,
  };
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
        {required ? (
          <>
            <span aria-hidden="true" className="text-danger">
              {" "}
              *
            </span>
            <span className="sr-only"> (wajib)</span>
          </>
        ) : null}
      </label>
      {multiline ? (
        <textarea
          {...shared}
          rows={rows}
          {...(props as unknown as ComponentProps<"textarea">)}
        />
      ) : (
        <input {...shared} {...props} />
      )}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
