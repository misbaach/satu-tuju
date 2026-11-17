import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import type { PackageOffer } from "@/application/catalog/catalog-repository";
import type { OrderablePackageOption } from "@/application/order/order-repository";
import { formatRupiah } from "@/components/ui/format";
import { getProfileInPrivateCache, requireAdmin } from "@/composition/auth";
import { listPackageOffers } from "@/composition/catalog";
import { getOrderService } from "@/composition/orders";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { ROUTES } from "@/config/routes";
import { isAdmin } from "@/domain/account/profile";
import { PACKAGE_TIER_LABELS } from "@/domain/catalog/package-catalog";
import { AdminPageHeader } from "../../admin-ui";
import { OrderForm, type OrderPackageChoice } from "./order-form";

export const metadata: Metadata = { title: "Catat Pesanan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

function activePeriod(months: number | null): string {
  if (months === null) return "aktif tanpa batas";
  return months % 12 === 0
    ? `aktif ${months / 12} tahun`
    : `aktif ${months} bulan`;
}

function priceText(offer: PackageOffer | undefined, fallback: number): string {
  if (!offer) return formatRupiah(fallback);
  if (offer.priceMaxIdr !== null && offer.priceMaxIdr > offer.priceIdr) {
    return `${formatRupiah(offer.priceIdr)}–${formatRupiah(offer.priceMaxIdr).replace("Rp", "").trim()}`;
  }
  return offer.priceFrom
    ? `Mulai ${formatRupiah(offer.priceIdr)}`
    : formatRupiah(offer.priceIdr);
}

/** "WA Blast 100 · galeri 15 foto · aktif 6 bulan": what sets the package apart. */
function detailOf(offer: PackageOffer | undefined): string {
  if (!offer) return "";
  const has = (key: string) => offer.featureKeys.includes(key);
  return [
    offer.code.includes("full_motion") && offer.tier === "basic"
      ? "Motion lebih kompleks"
      : null,
    offer.blastQuota > 0 ? `WA Blast ${offer.blastQuota}` : null,
    has("smart_reminder") ? "Smart Reminder" : null,
    !has("smart_reminder") && offer.maxPhotos !== null
      ? `galeri ${offer.tier === "basic" ? "maks. " : ""}${offer.maxPhotos} foto`
      : null,
    activePeriod(offer.activeMonths),
  ]
    .filter(Boolean)
    .join(" · ")
    .replace(/^./, (first) => first.toUpperCase());
}

function groupOf(
  offer: PackageOffer | undefined,
  option: OrderablePackageOption,
) {
  if (!offer?.tier) return "Lainnya";
  const tier = PACKAGE_TIER_LABELS[offer.tier];
  return option.selfCheckout ? tier : `${tier} · harga sesuai kesepakatan`;
}

/** Fallback for orders agreed over WhatsApp; customers normally order themselves. */
export default function NewOrderPage() {
  return (
    <>
      <Link
        href={ROUTES.adminOrders}
        className="mb-2 inline-flex min-h-9 items-center text-sm text-ink-soft underline underline-offset-4 hover:text-ink"
      >
        ← Semua pesanan
      </Link>
      <AdminPageHeader
        title="Catat pesanan manual"
        description="Catat pesanan yang disepakati lewat WhatsApp, lalu verifikasi pembayarannya."
      />
      <NewOrderForm />
    </>
  );
}

/** Cached per session ("use cache: private"), so "Tambah pesanan" opens at once. */
async function loadPackages() {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const admin = await getProfileInPrivateCache();
  if (!admin || !isAdmin(admin)) return null;
  const service = await getOrderService("prefetch");
  return service.listOrderablePackages(admin);
}

async function NewOrderForm() {
  const [packages, offers] = await Promise.all([
    loadPackages(),
    listPackageOffers(),
  ]);
  if (!packages) {
    await requireAdmin();
    return null;
  }
  const choices: OrderPackageChoice[] = packages.map((option) => {
    const offer = offers.find((item) => item.code === option.code);
    return {
      id: option.id,
      name: option.name,
      linkMode: option.linkMode,
      blastQuota: option.blastQuota,
      priceIdr: option.priceIdr,
      selfCheckout: option.selfCheckout,
      group: groupOf(offer, option),
      priceText: priceText(offer, option.priceIdr),
      detail: detailOf(offer),
    };
  });
  return <OrderForm packages={choices} />;
}
