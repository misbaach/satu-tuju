"use client";

import { useId, useState } from "react";
import { INPUT } from "./form-field";

/** Password input with the familiar show/hide control. */
export function PasswordField({
  name,
  label,
  error,
  autoComplete,
}: {
  readonly name: string;
  readonly label: string;
  readonly error?: string | undefined;
  readonly autoComplete?: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${INPUT} pr-24`}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-pressed={visible}
          aria-label={visible ? "Sembunyikan isian" : "Tampilkan isian"}
          className="absolute inset-y-0 right-1 my-auto inline-flex h-11 items-center rounded-md px-2 text-xs font-semibold text-ink-soft hover:bg-muted hover:text-ink"
        >
          {visible ? "Sembunyikan" : "Lihat"}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
