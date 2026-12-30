import Link from "next/link";
import type { CSSProperties } from "react";
import type { PackageOffer } from "@/application/catalog/catalog-repository";
import {
  packagePriceText,
  variantLabel,
} from "@/components/catalog/package-features";
import { formatRupiah } from "@/components/ui/format";
import { ArrowRightIcon, CheckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { getOrderPackageChatUrl } from "@/composition/catalog";
import { customerNewOrderPath, ROUTES } from "@/config/routes";
import {
  groupPackagesByTier,
  type PackageTierGroup,
} from "@/domain/catalog/package-catalog";
import {
  LP_EYEBROW,
  LP_LEAD,
  LP_PRIMARY,
  LP_SECONDARY,
  LP_TITLE,
} from "./landing-styles";

const delay = (seconds: number) => ({ "--d": `${seconds}s` }) as CSSProperties;

/** Features shown on the card; the full list is on /paket. */
const FEATURE_COUNT = 7;

function OrderActions({
  group,
  featured,
}: {
  readonly group: PackageTierGroup<PackageOffer>;
  readonly featured: boolean;
}) {
  if (group.selfCheckout) {
    return group.packages.map((pkg, index) => (
      <Link
        key={pkg.code}
        href={customerNewOrderPath(pkg.code)}
        // Needs an account: for visitors a prefetch only follows redirects to /masuk.
        prefetch={false}
        className={`${featured || index === 0 ? LP_PRIMARY : LP_SECONDARY} w-full`}
      >
        Pesan {pkg.name}
      </Link>
    ));
  }
  const chatUrl = getOrderPackageChatUrl(group.title);
  if (!chatUrl) {
    return (
      <p className="text-center text-sm text-ink-soft">
        Hubungi admin untuk memesan paket ini.
      </p>
    );
  }
  return (
    <a
      href={chatUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`${featured ? LP_PRIMARY : LP_SECONDARY} w-full`}
    >
      <WhatsAppIcon />
      Konsultasi via WhatsApp
      <span className="sr-only"> tentang paket {group.title} (tab baru)</span>
    </a>
  );
}

function TierCard({
  group,
  featured,
  index,
}: {
  readonly group: PackageTierGroup<PackageOffer>;
  readonly featured: boolean;
  readonly index: number;
}) {
  const hidden = group.features.length - FEATURE_COUNT;
  return (
    <li
      data-reveal
      style={delay(index * 0.1)}
      className={`lp-card lp-card-hover relative flex flex-col p-6 sm:p-7 ${
        featured
          ? "border-brand bg-linear-to-b from-accent-soft to-surface shadow-[0_24px_48px_-28px_rgb(125_35_64/0.6)]"
          : ""
      }`}
    >
      {featured ? (
        <span className="absolute -top-3 left-6 rounded-full bg-brand px-3 py-1 text-xs font-semibold text-ink">
          Paling lengkap
        </span>
      ) : null}
      <h3 className="font-display text-2xl text-ink">{group.title}</h3>
      <p className="mt-2 text-sm text-ink-soft">Mulai</p>
      <p className="font-display text-4xl text-accent tabular-nums">
        {formatRupiah(group.lowestPriceIdr)}
      </p>
      {group.selfCheckout ? (
        <p className="mt-1 text-xs text-ink-soft">Bisa dipesan online</p>
      ) : (
        <p className="mt-1 text-xs text-ink-soft italic">
          Harga simulasi, belum final
        </p>
      )}

      <dl className="mt-5 divide-y divide-line rounded-2xl border border-line bg-surface/70 px-4">
        {group.packages.map((pkg) => (
          <div
            key={pkg.code}
            className="flex flex-wrap items-baseline justify-between gap-x-3 py-2.5"
          >
            <dt className="text-sm text-ink">
              {variantLabel(pkg.name, group.title)}
            </dt>
            <dd className="text-sm font-semibold text-ink tabular-nums">
              {packagePriceText(pkg)}
            </dd>
          </div>
        ))}
      </dl>

      <ul className="my-6 flex-1 space-y-2 text-sm text-ink">
        {group.features.slice(0, FEATURE_COUNT).map((label) => (
          <li key={label} className="flex gap-2.5">
            <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-soft text-ink">
              <CheckIcon size={10} />
            </span>
            {label}
          </li>
        ))}
        {hidden > 0 ? (
          <li className="pl-6.5 text-ink-soft">+{hidden} fitur lainnya</li>
        ) : null}
      </ul>

      <div className="space-y-2">
        <OrderActions group={group} featured={featured} />
      </div>
    </li>
  );
}

export function LandingPricing({
  offers,
}: {
  readonly offers: readonly PackageOffer[];
}) {
  const groups = groupPackagesByTier(offers);
  if (groups.length === 0) return null;
  // The most complete tier: the one with the highest starting price.
  const featuredKey = groups.toSorted(
    (a, b) => b.lowestPriceIdr - a.lowestPriceIdr,
  )[0]?.key;
  return (
    <section
      id="harga"
      aria-labelledby="harga-heading"
      className="bg-muted/60 py-20 sm:py-28"
    >
      <div className="page-shell space-y-14">
        <div data-reveal className="mx-auto max-w-2xl space-y-4 text-center">
          <p className={LP_EYEBROW}>Paket & harga</p>
          <h2 id="harga-heading" className={LP_TITLE}>
            Harga jelas, pilih sesuai kebutuhan
          </h2>
          <p className={LP_LEAD}>
            Basic bisa langsung dipesan online. Medium dan Pro dipesan lewat
            konsultasi karena tim ikut mengelola dan mengirim undangan ke
            tamumu.
          </p>
        </div>
        <ul className="grid items-stretch gap-6 lg:grid-cols-3">
          {groups.map((group, index) => (
            <TierCard
              key={group.key}
              group={group}
              featured={group.key === featuredKey}
              index={index}
            />
          ))}
        </ul>
        <p data-reveal className="text-center">
          <Link
            href={ROUTES.packages}
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-accent underline-offset-4 hover:underline"
          >
            Bandingkan semua fitur paket
            <ArrowRightIcon />
          </Link>
        </p>
      </div>
    </section>
  );
}
