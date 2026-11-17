"use client";

import { useEffect, useId, useState } from "react";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { CloseIcon, PencilIcon } from "@/components/ui/icons";
import { GuestNameForm } from "./guest-name-form";

/**
 * "Coba nama" on phones: a small sheet above the bottom bar, so the bar itself stays one
 * row and covers little of the invitation. It closes once the page shows the name that was
 * sent (the preview starts again from the opening screen, addressed to it) or with Escape.
 */
export function TryNameSheet({
  themeCode,
  currentName,
  fullMotion,
}: {
  readonly themeCode: string;
  readonly currentName: string;
  readonly fullMotion: boolean;
}) {
  const [open, setOpen] = useState(false);
  const sheetId = useId();

  // Once the page shows the name that was sent, the sheet has done its job. (Closing on
  // submit itself would remove the form before it navigates.)
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the name changes
  useEffect(() => {
    setOpen(false);
  }, [currentName]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={sheetId}
        onClick={() => setOpen((value) => !value)}
        className={`${BUTTON_CLASSES.secondary} shrink-0 whitespace-nowrap`}
      >
        <PencilIcon />
        Coba nama
      </button>
      {open ? (
        <section
          id={sheetId}
          aria-label="Coba nama tamu"
          className="fixed inset-x-0 bottom-[calc(4.5rem+max(0.75rem,env(safe-area-inset-bottom)))] z-20 border-y-2 border-ink bg-surface px-4 py-3"
        >
          <div className="mx-auto max-w-md space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink">
                Coba dengan nama tamu
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup"
                className="inline-flex size-11 items-center justify-center rounded-full text-ink hover:bg-muted"
              >
                <CloseIcon />
              </button>
            </div>
            <GuestNameForm
              themeCode={themeCode}
              currentName={currentName}
              fullMotion={fullMotion}
              inputId="preview-guest-name-sheet"
              autoFocus
            />
          </div>
        </section>
      ) : null}
    </>
  );
}
