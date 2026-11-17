"use client";

import { type ComponentProps, type ReactNode, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  type ButtonSize,
  type ButtonVariant,
  buttonClass,
} from "./button-styles";
import { Dialog } from "./dialog";

function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant,
  onCancel,
  onConfirm,
}: {
  readonly open: boolean;
  readonly title: string;
  readonly description: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly variant: Extract<ButtonVariant, "primary" | "secondary" | "danger">;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <Dialog
      title={title}
      onClose={onCancel}
      width="sm"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className={buttonClass("secondary", "md")}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={buttonClass(
              variant === "danger" ? "danger" : "primary",
              "md",
            )}
          >
            {confirmLabel}
          </button>
        </div>
      }
    >
      <p className="text-sm leading-relaxed text-ink">{description}</p>
    </Dialog>
  );
}

/**
 * A submit button that asks first. Use it for irreversible actions (verify payment,
 * publish, delete) so the browser never performs them on a single accidental click.
 */
export function ConfirmSubmitButton({
  children,
  title,
  description,
  confirmLabel = "Ya, lanjutkan",
  cancelLabel = "Batal",
  variant = "primary",
  formAction,
  className,
  disabled = false,
}: {
  readonly children: ReactNode;
  readonly title: string;
  readonly description: string;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly variant?: Extract<ButtonVariant, "primary" | "secondary" | "danger">;
  readonly formAction?: ComponentProps<"button">["formAction"];
  /** Replaces the variant's look (the dialog still follows `variant`). */
  readonly className?: string;
  readonly disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { pending } = useFormStatus();

  const confirm = () => {
    setOpen(false);
    const trigger = triggerRef.current;
    const form = trigger?.form;
    if (form) {
      form.requestSubmit(trigger ?? undefined);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="submit"
        formAction={formAction}
        disabled={pending || disabled}
        onClick={(event) => {
          if (open) return;
          event.preventDefault();
          setOpen(true);
        }}
        className={className ?? buttonClass(variant, "form")}
      >
        {pending ? "Memproses…" : children}
      </button>
      <ConfirmationDialog
        open={open}
        title={title}
        description={description}
        confirmLabel={confirmLabel}
        cancelLabel={cancelLabel}
        variant={variant}
        onCancel={() => setOpen(false)}
        onConfirm={confirm}
      />
    </>
  );
}

/** The same confirmation, for actions that call a callback instead of submitting a form. */
export function ConfirmActionButton({
  children,
  title,
  description,
  onConfirm,
  confirmLabel = "Ya, lanjutkan",
  cancelLabel = "Batal",
  variant = "primary",
  size = "form",
  disabled = false,
}: {
  readonly children: ReactNode;
  readonly title: string;
  readonly description: string;
  readonly onConfirm: () => void;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly variant?: Extract<ButtonVariant, "primary" | "secondary" | "danger">;
  /** "form": full width; "md": sits in a row of buttons. */
  readonly size?: Extract<ButtonSize, "form" | "md">;
  readonly disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className={buttonClass(variant, size)}
      >
        {children}
      </button>
      <ConfirmationDialog
        open={open}
        title={title}
        description={description}
        confirmLabel={confirmLabel}
        cancelLabel={cancelLabel}
        variant={variant}
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          setOpen(false);
          onConfirm();
        }}
      />
    </>
  );
}
