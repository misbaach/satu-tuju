import type { ThemeSummary } from "@/application/catalog/theme-catalog-service";
import { formatRupiah } from "@/components/ui/format";

const FEATURE_LABELS = {
  photos: "Foto",
  countdown: "Countdown",
  guestResponses: "RSVP & ucapan",
  video: "Video",
} as const satisfies Record<keyof ThemeSummary["features"], string>;

export function FeatureBadges({
  features,
  minimumPackage,
}: Pick<ThemeSummary, "features" | "minimumPackage">) {
  const enabled = (
    Object.keys(FEATURE_LABELS) as (keyof typeof FEATURE_LABELS)[]
  ).filter((feature) => features[feature]);

  return (
    <ul className="flex flex-wrap gap-1.5 text-xs">
      {minimumPackage ? (
        <li
          className="rounded-full border-2 border-ink bg-brand px-2.5 py-0.5 font-semibold text-ink"
          aria-label={`Mulai ${formatRupiah(minimumPackage.priceIdr)} untuk paket ${minimumPackage.name}`}
        >
          Mulai {formatRupiah(minimumPackage.priceIdr)}
        </li>
      ) : null}
      {enabled.map((feature) => (
        <li
          key={feature}
          className="rounded-full border-2 border-ink bg-surface px-2.5 py-0.5 text-ink"
        >
          {FEATURE_LABELS[feature]}
        </li>
      ))}
    </ul>
  );
}
