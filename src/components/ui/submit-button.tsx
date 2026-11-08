"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { type ButtonVariant, buttonClass } from "./button-styles";

export function SubmitButton({
  children,
  pendingLabel = "Memproses…",
  variant = "primary",
  disabled = false,
}: {
  readonly children: ReactNode;
  readonly pendingLabel?: string;
  readonly variant?: Extract<ButtonVariant, "primary" | "secondary" | "danger">;
  readonly disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={buttonClass(variant, "form")}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
