"use client";

import { useEffect, useRef, useState } from "react";
import type { ImageAsset } from "@/domain/invitation/block-schemas";
import { StorageImage } from "./storage-image";

/**
 * Full-screen photo viewer with previous / next; `active` is the open photo's index.
 * Shared by the plain gallery grid and Safir's thrown-in photos.
 */
export function PhotoViewer({
  photos,
  assetBaseUrl,
  active,
  onChange,
}: {
  readonly photos: readonly ImageAsset[];
  readonly assetBaseUrl: string;
  readonly active: number | null;
  readonly onChange: (index: number | null) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active !== null && !dialog.open) {
      dialog.showModal();
    } else if (active === null && dialog.open) {
      dialog.close();
    }
  }, [active]);

  const close = () => onChange(null);
  const step = (delta: number) => {
    if (active === null) return;
    onChange((active + delta + photos.length) % photos.length);
  };
  const current = active === null ? null : photos[active];

  return (
    <dialog
      ref={dialogRef}
      onClose={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
      className="m-auto max-h-[92dvh] max-w-[92vw] rounded-2xl border-2 border-(--inv-primary) bg-(--inv-background) p-0 text-(--inv-text) backdrop:bg-black/70"
    >
      {current ? (
        <div className="relative flex max-h-[92dvh] items-center justify-center p-3">
          <StorageImage
            image={current}
            assetBaseUrl={assetBaseUrl}
            priority
            className="max-h-[82dvh] max-w-[86vw] rounded-lg object-contain"
          />
          <button
            type="button"
            onClick={close}
            aria-label="Tutup foto"
            className="absolute top-2 right-2 flex size-11 items-center justify-center rounded-full bg-(--inv-button) text-xl text-(--inv-button-text)"
          >
            ×
          </button>
          {photos.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Foto sebelumnya"
                className="absolute left-2 flex size-11 items-center justify-center rounded-full bg-(--inv-button) text-2xl text-(--inv-button-text)"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Foto berikutnya"
                className="absolute right-2 flex size-11 items-center justify-center rounded-full bg-(--inv-button) text-2xl text-(--inv-button-text)"
              >
                ›
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}

/** Gallery grid with a familiar full-screen viewer (tap a photo to enlarge). */
export function GalleryLightbox({
  photos,
  assetBaseUrl,
}: {
  readonly photos: readonly ImageAsset[];
  readonly assetBaseUrl: string;
}) {
  const [active, setActive] = useState<number | null>(null);

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {photos.map((photo, index) => (
          <button
            key={photo.path}
            type="button"
            onClick={() => setActive(index)}
            aria-label={`Perbesar foto ${index + 1}`}
            className="overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <StorageImage
              image={photo}
              assetBaseUrl={assetBaseUrl}
              className="aspect-square w-full object-cover"
            />
          </button>
        ))}
      </div>

      <PhotoViewer
        photos={photos}
        assetBaseUrl={assetBaseUrl}
        active={active}
        onChange={setActive}
      />
    </>
  );
}
