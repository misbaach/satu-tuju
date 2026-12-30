import Link from "next/link";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import type {
  CatalogPackage,
  PackageTierGroup,
} from "@/domain/catalog/package-catalog";
import { packagePriceText, variantLabel } from "./package-features";

/**
 * One tier of the price list: its variants with prices, the shared features, the small
 * print, and how to order (online, or a WhatsApp consultation while prices are not final).
 */
export function PackageTierCard({
  group,
  featured,
  orderHref,
  consultUrl,
  headingLevel = "h2",
}: {
  readonly group: PackageTierGroup<CatalogPackage>;
  /** "Paling lengkap" badge. */
  readonly featured: boolean;
  readonly orderHref: (packageCode: string) => string;
  /** WhatsApp chat about this tier; null when no admin number is set. */
  readonly consultUrl: string | null;
  readonly headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  return (
    <li
      className={`relative flex flex-col nb-card p-5 sm:p-6 ${
        featured ? "ring-2 ring-brand" : ""
      }`}
    >
      {featured ? (
        <span className="absolute -top-3 left-5 rounded-full border-2 border-ink bg-brand px-3 py-0.5 text-xs font-semibold text-ink">
          Paling lengkap
        </span>
      ) : null}
      <Heading className="font-display text-2xl text-ink uppercase tracking-wide">
        {group.title}
      </Heading>
      {group.selfCheckout ? null : (
        <p className="text-xs text-ink-soft italic">
          Harga simulasi, belum final
        </p>
      )}

      <dl className="mt-4 divide-y divide-line border-y-2 border-ink">
        {group.packages.map((pkg) => (
          <div
            key={pkg.code}
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-2.5"
          >
            <dt className="text-sm font-medium text-ink">
              {variantLabel(pkg.name, group.title)}
            </dt>
            <dd className="font-semibold text-accent tabular-nums">
              {packagePriceText(pkg)}
            </dd>
          </div>
        ))}
      </dl>

      <ul className="my-5 flex-1 space-y-1.5 text-sm text-ink">
        {group.features.map((label) => (
          <li key={label} className="flex gap-2">
            <span aria-hidden="true" className="text-accent">
              ✓
            </span>
            {label}
          </li>
        ))}
      </ul>

      {group.note ? (
        <p className="mb-4 text-xs text-ink-soft italic">{group.note}</p>
      ) : null}

      <div className="space-y-2">
        {group.selfCheckout ? (
          group.packages.map((pkg, index) => (
            <Link
              key={pkg.code}
              href={orderHref(pkg.code)}
              // Needs an account: for visitors a prefetch only follows redirects to /masuk.
              prefetch={false}
              className={`${
                featured || index === 0
                  ? BUTTON_CLASSES.primary
                  : BUTTON_CLASSES.secondary
              } w-full`}
            >
              Pesan {pkg.name}
            </Link>
          ))
        ) : consultUrl ? (
          <a
            href={consultUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${BUTTON_CLASSES.primary} w-full`}
          >
            Konsultasi via WhatsApp
            <span className="sr-only">
              {" "}
              tentang paket {group.title} (tab baru)
            </span>
          </a>
        ) : (
          <p className="text-center text-sm text-ink-soft">
            Hubungi admin untuk memesan paket ini.
          </p>
        )}
        {group.selfCheckout && consultUrl ? (
          <a
            href={consultUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${BUTTON_CLASSES.quiet} w-full justify-center`}
          >
            Tanya admin dulu
            <span className="sr-only">
              {" "}
              tentang paket {group.title} (WhatsApp, tab baru)
            </span>
          </a>
        ) : null}
      </div>
    </li>
  );
}

/** "Layanan tambahan" under the price list. */
export function PackageAddonsNote({
  className = "",
}: {
  readonly className?: string;
}) {
  return (
    <section
      className={`space-y-1 rounded-xl border-2 border-dashed border-ink bg-muted p-4 text-sm text-ink-soft sm:p-5 ${className}`}
    >
      <h2 className="font-semibold text-ink">Layanan tambahan</h2>
      <p>
        <strong className="text-ink">Add-on WhatsApp</strong>: tambah 50
        penerima untuk paket Medium & Pro. Kirim awal Rp50.000; kirim awal + 2
        pengingat maksimal Rp150.000.
      </p>
      <p>
        <strong className="text-ink">Kustomisasi undangan</strong>: tim
        menyesuaikan tampilan di luar template.
      </p>
      <p>Layanan tambahan dipesan lewat admin.</p>
    </section>
  );
}
