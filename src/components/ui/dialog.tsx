"use client";

import { type ReactNode, useEffect, useId, useRef } from "react";
import { CloseIcon } from "./icons";

const WIDTH = {
  sm: "w-[min(520px,calc(100vw-1.5rem))]",
  md: "w-[min(720px,calc(100vw-2rem))]",
  lg: "w-[min(960px,calc(100vw-1.5rem))]",
} as const;

/**
 * The shared modal: a native `<dialog>` (focus trap and Escape for free), the same
 * hard-outline frame as the rest of the app, and a close button with a 44px target.
 */
export function Dialog({
  title,
  onClose,
  footer,
  children,
  width = "md",
}: {
  readonly title: string;
  readonly onClose: () => void;
  readonly footer?: ReactNode;
  readonly children: ReactNode;
  readonly width?: keyof typeof WIDTH;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Opened once when mounted. No close() on cleanup: it would fire "close", and with
  // React running effects twice in development that shut the dialog right away.
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className={`m-auto max-h-[92dvh] overflow-hidden rounded-2xl border-2 border-ink bg-surface p-0 text-ink shadow-hard-lg backdrop:bg-ink/40 ${WIDTH[width]}`}
    >
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b-2 border-ink px-5 py-3">
          <h2 id={titleId} className="text-xl font-bold">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Tutup"
            className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-muted"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {children}
        </div>
        {footer ? (
          <div className="border-t-2 border-ink px-5 py-3">{footer}</div>
        ) : null}
      </div>
    </dialog>
  );
}
