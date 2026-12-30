"use client";

import { type ReactNode, useState } from "react";
import type { ImageAsset } from "@/domain/invitation/block-schemas";
import { PhotoViewer } from "../gallery-lightbox";
import { StorageImage } from "../storage-image";
import { at, type Motion, sceneHeight } from "./safir-layout";

/** The four slots of one gallery page and how each photo is thrown in (reference video). */
const SLOTS: readonly {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly in: Motion;
}[] = [
  { x: 61, y: 134, w: 455, in: { t: 0.2, d: 0.75, dx: -540, dy: -40, r: -12 } },
  { x: 538, y: 134, w: 481, in: { t: 0.5, d: 0.9, dx: 560, dy: 30, r: 10 } },
  { x: 61, y: 978, w: 455, in: { t: 1.05, d: 0.85, dx: -540, dy: 60, r: 12 } },
  { x: 538, y: 978, w: 481, in: { t: 1.15, d: 1.8, dx: 560, dy: -20, r: -10 } },
];

const PER_PAGE = SLOTS.length;
const PHOTO_HEIGHT = 808;
const ROW = 844;
/** Margin above the first row and below the last. */
const TOP = 134;
/** Between rows; a page after the first carries straight on, so pages read as one grid. */
const GAP = ROW - PHOTO_HEIGHT;
/** Extra room above the first page's photos for the title ("Galeri Foto"), as in the design. */
const HEAD = 71;

/** Pages of four photos, two by two, the title over the first; tapping one opens the viewer. */
export function SafirGalleryGrid({
  title,
  photos,
  assetBaseUrl,
  ghost,
}: {
  readonly title: string;
  readonly photos: readonly ImageAsset[];
  readonly assetBaseUrl: string;
  /** The faded photo behind each page, rendered on the server. */
  readonly ghost: ReactNode;
}) {
  const [active, setActive] = useState<number | null>(null);
  const pages = Array.from(
    { length: Math.ceil(photos.length / PER_PAGE) },
    (_, page) => photos.slice(page * PER_PAGE, (page + 1) * PER_PAGE),
  );
  return (
    <>
      {pages.map((page, pageIndex) => {
        const rows = Math.ceil(page.length / 2);
        const first = pageIndex === 0;
        const head = first && title ? HEAD : 0;
        const top = first ? TOP + head : GAP;
        const bottom = pageIndex === pages.length - 1 ? TOP : 0;
        return (
          <section
            // biome-ignore lint/suspicious/noArrayIndexKey: pages follow the photo order
            key={pageIndex}
            className="sf-scene sf-fixed sf-gallery-page"
            style={sceneHeight(top + (rows - 1) * ROW + PHOTO_HEIGHT + bottom)}
            data-sf-scene="gallery"
          >
            {ghost}
            {head ? (
              <h2
                className="sf-l sf-a sf-gallery-title"
                style={at(40, 64, 1000, 110, { t: 0.1, d: 0.3, b: 10 })}
              >
                {title}
              </h2>
            ) : null}
            {page.map((photo, slotIndex) => {
              const index = pageIndex * PER_PAGE + slotIndex;
              const slot = SLOTS[slotIndex] ?? SLOTS[0];
              if (!slot) return null;
              // A last photo alone on its row sits in the middle.
              const alone =
                slotIndex === page.length - 1 && slotIndex % 2 === 0;
              const x = alone ? (1080 - slot.w) / 2 : slot.x;
              return (
                <button
                  // biome-ignore lint/suspicious/noArrayIndexKey: a photo may repeat on a page
                  key={slotIndex}
                  type="button"
                  onClick={() => setActive(index)}
                  aria-label={`Perbesar foto ${index + 1}`}
                  className="sf-l sf-a sf-gallery-photo"
                  style={at(x, slot.y - TOP + top, slot.w, PHOTO_HEIGHT, {
                    ...slot.in,
                    o0: 1,
                  })}
                >
                  <StorageImage image={photo} assetBaseUrl={assetBaseUrl} />
                </button>
              );
            })}
          </section>
        );
      })}
      <PhotoViewer
        photos={photos}
        assetBaseUrl={assetBaseUrl}
        active={active}
        onChange={setActive}
      />
    </>
  );
}
