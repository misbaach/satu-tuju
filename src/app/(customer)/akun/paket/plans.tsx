import Link from "next/link";
import type { ReactNode } from "react";
import { packagePriceText } from "@/components/catalog/package-features";
import {
  PRIMARY_BUTTON,
  SOFT_BUTTON,
  SOFT_CARD,
} from "@/components/customer/soft-ui";
import { formatRupiah } from "@/components/ui/format";
import { CheckIcon } from "@/components/ui/icons";
import {
  type CatalogPackage,
  PACKAGE_TIER_LABELS,
  type PackageTier,
} from "@/domain/catalog/package-catalog";

export type Motion = "standard" | "full";

export const MOTION_LABELS: Readonly<Record<Motion, string>> = {
  standard: "Standard Motion",
  full: "Full Motion",
};

/** "Basic Full Motion" and "medium_full_motion" are the Full Motion variants. */
export function motionOf(pkg: Pick<CatalogPackage, "code">): Motion {
  return pkg.code.includes("full_motion") ? "full" : "standard";
}

/** The tier's package for this motion; a tier with one package keeps it. */
export function pickVariant<P extends CatalogPackage>(
  packages: readonly P[],
  motion: Motion,
): P | undefined {
  return packages.find((pkg) => motionOf(pkg) === motion) ?? packages[0];
}

function activePeriod(months: number | null): string {
  if (months === null) return "Tanpa batas";
  return months % 12 === 0 ? `${months / 12} tahun` : `${months} bulan`;
}

function has(pkg: CatalogPackage, ...keys: string[]) {
  return keys.some((key) => pkg.featureKeys.includes(key));
}

/** What sets the tiers apart, in the order the cards list it. */
function highlights(pkg: CatalogPackage): string[] {
  return [
    `Aktif ${activePeriod(pkg.activeMonths)}`,
    pkg.maxPhotos === null ? "Galeri foto" : `Galeri ${pkg.maxPhotos} foto`,
    has(pkg, "wa_blast")
      ? `Dikirim tim ke ${pkg.blastQuota} tamu lewat WhatsApp`
      : "Kirim sendiri ke tamu lewat WhatsApp",
    has(pkg, "rsvp_monitoring_full")
      ? "RSVP monitoring penuh (jumlah orang)"
      : has(pkg, "rsvp_monitoring")
        ? "RSVP monitoring"
        : "RSVP & ucapan tamu",
    ...(has(pkg, "love_story") ? ["Love story & galeri video"] : []),
    ...(has(pkg, "smart_reminder") ? ["Smart reminder & video wishes"] : []),
  ];
}

const TAGLINE: Readonly<Record<PackageTier, string>> = {
  basic: "Untuk kamu yang ingin kirim sendiri",
  medium: "Untuk 100+ tamu",
  pro: "Untuk 150+ tamu, diurus penuh tim",
};

function priceText(pkg: CatalogPackage): string {
  // A range reads "Mulai" on the card; the table shows the full range.
  return pkg.priceMaxIdr !== null || pkg.priceFrom
    ? `Mulai ${formatRupiah(pkg.priceIdr)}`
    : formatRupiah(pkg.priceIdr);
}

export interface Plan {
  readonly tier: PackageTier;
  readonly pkg: CatalogPackage;
  /** Basic: "Pesan"; Medium and Pro: WhatsApp consultation. */
  readonly href: string | null;
  readonly external: boolean;
}

export function PlanCard({
  plan,
  featured,
  current,
}: {
  readonly plan: Plan;
  readonly featured: boolean;
  /** The customer already has this tier ("Paket kamu"). */
  readonly current: boolean;
}) {
  const { tier, pkg, href, external } = plan;
  const label = pkg.selfCheckout
    ? `Pesan ${pkg.name}`
    : `Konsultasi ${PACKAGE_TIER_LABELS[tier]}`;
  const button = featured ? PRIMARY_BUTTON : SOFT_BUTTON;
  return (
    <li
      className={`${SOFT_CARD} relative flex flex-col p-4 ${featured ? "border-2 border-ink" : ""}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl text-ink">
          {PACKAGE_TIER_LABELS[tier]}
        </h2>
        {current ? (
          <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold text-white">
            Paket kamu
          </span>
        ) : featured ? (
          <span className="rounded-full border-2 border-ink bg-brand px-2.5 py-0.5 text-xs font-bold text-ink">
            Rekomendasi
          </span>
        ) : null}
      </div>
      <p className="text-sm text-ink-soft">{TAGLINE[tier]}</p>
      <p className="mt-3 text-2xl font-bold text-ink tabular-nums">
        {priceText(pkg)}
      </p>
      <p className="text-xs text-ink-soft">
        {pkg.selfCheckout
          ? "Bayar langsung, sekali bayar"
          : "Harga final setelah konsultasi"}
      </p>
      <ul className="my-4 flex-1 space-y-1.5 text-sm text-ink">
        {highlights(pkg).map((item) => (
          <li key={item} className="flex gap-2">
            <span className="mt-0.5 shrink-0 text-success">
              <CheckIcon size={14} />
            </span>
            {item}
          </li>
        ))}
      </ul>
      {href ? (
        external ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={`${button} w-full`}
          >
            {label}
            <span className="sr-only"> (WhatsApp, tab baru)</span>
          </a>
        ) : (
          <Link href={href} prefetch className={`${button} w-full`}>
            {label}
          </Link>
        )
      ) : (
        <p className="text-center text-sm text-ink-soft">
          Hubungi admin untuk memesan.
        </p>
      )}
    </li>
  );
}

type Row = {
  readonly label: string;
  readonly value: (pkg: CatalogPackage) => ReactNode;
};

function Yes({ on }: { readonly on: boolean }) {
  return on ? (
    <span className="inline-flex text-success">
      <CheckIcon size={16} />
      <span className="sr-only">Termasuk</span>
    </span>
  ) : (
    <span className="text-ink-soft/60">
      —<span className="sr-only">Tidak termasuk</span>
    </span>
  );
}

const ROWS: readonly Row[] = [
  { label: "Harga", value: (pkg) => packagePriceText(pkg) },
  { label: "Masa aktif", value: (pkg) => activePeriod(pkg.activeMonths) },
  {
    label: "Galeri foto",
    value: (pkg) => (pkg.maxPhotos === null ? "Ya" : `${pkg.maxPhotos} foto`),
  },
  {
    label: "Pengiriman ke tamu",
    value: (pkg) =>
      has(pkg, "wa_blast")
        ? `Oleh tim, ${pkg.blastQuota} tamu`
        : "Kirim sendiri",
  },
  {
    label: "Sapa tamu dengan nama",
    value: (pkg) => <Yes on={has(pkg, "greet_guest")} />,
  },
  {
    label: "RSVP & ucapan",
    value: (pkg) => (
      <Yes on={has(pkg, "rsvp", "rsvp_monitoring", "rsvp_monitoring_full")} />
    ),
  },
  {
    label: "RSVP monitoring",
    value: (pkg) =>
      has(pkg, "rsvp_monitoring_full") ? (
        "Penuh"
      ) : (
        <Yes on={has(pkg, "rsvp_monitoring")} />
      ),
  },
  { label: "Amplop digital", value: (pkg) => <Yes on={has(pkg, "gift")} /> },
  { label: "Love story", value: (pkg) => <Yes on={has(pkg, "love_story")} /> },
  {
    label: "Galeri video",
    value: (pkg) => <Yes on={has(pkg, "video_gallery")} />,
  },
  {
    label: "Daftar tamu diisi tim",
    value: (pkg) => <Yes on={has(pkg, "guest_entry")} />,
  },
  {
    label: "Smart reminder",
    value: (pkg) => <Yes on={has(pkg, "smart_reminder")} />,
  },
  {
    label: "Video wishes",
    value: (pkg) => <Yes on={has(pkg, "video_wishes")} />,
  },
];

/** "Bandingkan detail": every feature side by side, for the chosen motion. */
export function CompareTable({ plans }: { readonly plans: readonly Plan[] }) {
  return (
    // Chrome on phones sizes the page from a <details>'s content even when it is clipped:
    // without paint containment the wide table made the whole page 45px wider than the screen.
    <details
      className={`group ${SOFT_CARD} overflow-hidden [contain:paint]`}
      open
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-base font-bold text-ink sm:px-5 [&::-webkit-details-marker]:hidden">
        Bandingkan detail
        <span className="text-sm font-semibold text-ink-soft group-open:hidden">
          Tampilkan
        </span>
        <span className="hidden text-sm font-semibold text-ink-soft group-open:inline">
          Sembunyikan
        </span>
      </summary>
      <div className="overflow-x-auto border-t border-line">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-paper text-left">
            <tr>
              <th
                scope="col"
                className="px-4 py-2 font-semibold text-ink-soft sm:px-5"
              >
                Fitur
              </th>
              {plans.map((plan) => (
                <th
                  key={plan.tier}
                  scope="col"
                  className="px-3 py-2 font-bold text-ink"
                >
                  {PACKAGE_TIER_LABELS[plan.tier]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.label} className="border-t border-line">
                <th
                  scope="row"
                  className="px-4 py-2 text-left font-normal text-ink sm:px-5"
                >
                  {row.label}
                </th>
                {plans.map((plan) => (
                  <td
                    key={plan.tier}
                    className="px-3 py-2 text-ink tabular-nums"
                  >
                    {row.value(plan.pkg)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
