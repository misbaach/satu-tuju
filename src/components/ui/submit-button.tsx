"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { type ButtonVariant, buttonClass } from "./button-styles";

export function SubmitButton({
  children,
  pendingLabel = "Memproses…",
  variant = "primary",
  disabled = false,
  className = "",
}: {
  readonly children: ReactNode;
  readonly pendingLabel?: string;
  readonly variant?: Extract<ButtonVariant, "primary" | "secondary" | "danger">;
  readonly disabled?: boolean;
  /** Added to the full-width form button, e.g. "sm:w-auto" in a row. */
  readonly className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={`${buttonClass(variant, "form")} ${className}`}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
