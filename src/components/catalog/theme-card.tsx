import Link from "next/link";
import type { ReactNode } from "react";
import type { ThemeSummary } from "@/application/catalog/theme-catalog-service";
import { formatRupiah } from "@/components/ui/format";
import { ArrowRightIcon } from "@/components/ui/icons";
import { themePreviewPath } from "@/config/routes";
import { FeatureBadges } from "./feature-badges";
import { MiniCover } from "./mini-cover";

/**
 * One theme in the gallery: its real cover in a phone frame (when the page renders one),
 * what it costs, and a clear way in. The preview is decoration; the link text says it all.
 */
export function ThemeCard({
  theme,
  preview,
}: {
  readonly theme: ThemeSummary;
  /** The cover in a phone frame, rendered on the server; falls back to a mini cover. */
  readonly preview?: ReactNode;
}) {
  return (
    <li className="h-full">
      <Link
        href={themePreviewPath(theme.code)}
        className="group nb-card nb-press flex h-full flex-col overflow-hidden"
      >
        {preview ? (
          <div
            aria-hidden="true"
            inert
            className="flex justify-center border-b-2 border-ink bg-[radial-gradient(circle_at_50%_30%,var(--color-surface),var(--color-muted))] px-4 py-5"
          >
            {preview}
          </div>
        ) : (
          <div className="border-b-2 border-ink">
            <MiniCover theme={theme.theme} title={theme.coverTitle} />
          </div>
        )}
        <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 className="font-display text-xl text-ink">{theme.name}</h2>
            {theme.minimumPackage ? (
              <p className="text-sm text-ink-soft">
                Mulai{" "}
                <span className="font-semibold text-ink">
                  {formatRupiah(theme.minimumPackage.priceIdr)}
                </span>
              </p>
            ) : null}
          </div>
          <FeatureBadges features={theme.features} minimumPackage={null} />
          <span className="mt-auto inline-flex min-h-11 items-center gap-2 pt-1 text-sm font-semibold text-ink">
            Lihat & coba dengan nama tamu
            <span className="transition-transform duration-150 group-hover:translate-x-1">
              <ArrowRightIcon />
            </span>
          </span>
        </div>
      </Link>
    </li>
  );
}
