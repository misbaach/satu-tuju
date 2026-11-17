import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { firstSearchParam } from "@/app/_shared/search-params";
import {
  PRIMARY_BUTTON_SM,
  SOFT_BUTTON,
  SOFT_BUTTON_SM,
  SOFT_CARD,
} from "@/components/customer/soft-ui";
import { ChatIcon, EyeIcon, InfoIcon } from "@/components/ui/icons";
import { getCustomerInPrivateCache, requireCustomer } from "@/composition/auth";
import {
  getConsultationChatUrl,
  getOrderPackageChatUrl,
  getUpgradeChatUrl,
  listPackageOffers,
} from "@/composition/catalog";
import { getOrderService } from "@/composition/orders";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import {
  customerNewOrderPath,
  customerPackagesPath,
  ROUTES,
} from "@/config/routes";
import { PACKAGE_TIERS } from "@/domain/catalog/package-catalog";
import {
  CompareTable,
  MOTION_LABELS,
  type Motion,
  motionOf,
  type Plan,
  PlanCard,
  pickVariant,
} from "./plans";

export const metadata: Metadata = { title: "Paket" };

/** Blocking render: this page waits for its data. */
export const instant = false;

const PAID = new Set(["paid", "in_progress", "completed"]);

/**
 * The customer's orders for "Paket aktifmu", cached per session ("use cache: private")
 * so the menu link can prepare the page before the click.
 */
async function loadOwnOrders() {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const customer = await getCustomerInPrivateCache();
  if (!customer) return null;
  const service = await getOrderService("prefetch");
  return { orders: await service.listOwnOrderSummaries(customer, 20) };
}

export default async function CustomerPackagesPage({
  searchParams,
}: PageProps<"/akun/paket">) {
  const [offers, loaded, query] = await Promise.all([
    listPackageOffers(),
    loadOwnOrders(),
    searchParams,
  ]);
  if (!loaded) {
    await requireCustomer();
    notFound();
  }
  const { orders } = loaded;
  // The newest paid order is "Paket aktifmu".
  const activeName = orders.orders.find((order) =>
    PAID.has(order.status),
  )?.packageName;
  const active = offers.find((pkg) => pkg.name === activeName);
  const asked = firstSearchParam(query.motion);
  const motion: Motion =
    asked === "full" || asked === "standard"
      ? asked
      : active
        ? motionOf(active)
        : "standard";

  const plans = PACKAGE_TIERS.flatMap((tier): Plan[] => {
    const pkg = pickVariant(
      offers.filter((offer) => offer.tier === tier),
      motion,
    );
    if (!pkg) return [];
    return [
      pkg.selfCheckout
        ? { tier, pkg, href: customerNewOrderPath(pkg.code), external: false }
        : { tier, pkg, href: getOrderPackageChatUrl(pkg.name), external: true },
    ];
  });
  const helpUrl = getConsultationChatUrl();
  const upgradeUrl = active ? getUpgradeChatUrl(active.name) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl leading-tight text-ink">
            Pilih paket undanganmu
          </h1>
          <p className="text-sm text-ink-soft">
            Basic langsung dipesan dan dibayar. Medium dan Pro lewat konsultasi
            WhatsApp.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <nav
            aria-label="Jenis animasi"
            className="flex rounded-xl bg-muted p-1"
          >
            {(["standard", "full"] as const).map((item) => (
              <Link
                key={item}
                href={`${customerPackagesPath}?motion=${item}`}
                prefetch
                scroll={false}
                aria-current={motion === item ? "page" : undefined}
                className="inline-flex min-h-9 items-center rounded-lg px-3 text-sm font-medium text-ink-soft aria-[current=page]:bg-surface aria-[current=page]:font-semibold aria-[current=page]:text-ink aria-[current=page]:shadow-sm"
              >
                {MOTION_LABELS[item]}
              </Link>
            ))}
          </nav>
          <Link href={ROUTES.gallery} className={SOFT_BUTTON_SM}>
            <EyeIcon size={14} />
            Lihat contoh
          </Link>
        </div>
      </div>

      {active ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-surface px-4 py-2.5">
          <span className="text-info">
            <InfoIcon size={18} />
          </span>
          <p className="min-w-0 flex-[1_1_15rem] text-sm text-ink">
            Paket aktifmu:{" "}
            <strong className="font-semibold">{active.name}</strong>. Mau fitur
            lebih? Upgrade bisa dibicarakan dengan admin.
          </p>
          {upgradeUrl ? (
            <a
              href={upgradeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={SOFT_BUTTON_SM}
            >
              Tanya soal upgrade
              <span className="sr-only"> (WhatsApp, tab baru)</span>
            </a>
          ) : null}
        </div>
      ) : null}

      {plans.length === 0 ? (
        <section className={`${SOFT_CARD} space-y-2 p-6 text-center`}>
          <h2 className="text-lg font-bold text-ink">Paket belum tersedia</h2>
          <p className="text-sm text-ink-soft">
            Hubungi admin atau kembali lagi nanti.
          </p>
        </section>
      ) : (
        <>
          <ul className="grid gap-3 md:grid-cols-3">
            {plans.map((plan) => (
              <PlanCard
                key={plan.tier}
                plan={plan}
                featured={plan.tier === "medium"}
                current={active?.tier === plan.tier}
              />
            ))}
          </ul>
          <CompareTable plans={plans} />
        </>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        <section className={`${SOFT_CARD} space-y-1.5 px-4 py-3`}>
          <h2 className="text-[15px] font-bold text-ink">
            Kenapa Medium dan Pro lewat konsultasi?
          </h2>
          <p className="text-sm text-ink-soft">
            Tim yang mengisi daftar tamu dan mengirim undangannya, jadi harga
            disesuaikan jumlah tamu dan kebutuhanmu. Add-on WhatsApp (+50
            penerima) dan kustomisasi tampilan juga dipesan lewat admin.
          </p>
        </section>
        <section
          className={`${SOFT_CARD} flex flex-wrap items-center gap-3 px-4 py-3`}
        >
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-bold text-ink">
              Masih ragu? Tanya admin
            </h2>
            <p className="text-sm text-ink-soft">
              Ceritakan jumlah tamu dan tanggal acaramu, kami bantu pilihkan.
            </p>
          </div>
          {helpUrl ? (
            <a
              href={helpUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={PRIMARY_BUTTON_SM}
            >
              <ChatIcon size={14} />
              Chat admin
              <span className="sr-only"> (WhatsApp, tab baru)</span>
            </a>
          ) : (
            <Link href={ROUTES.gallery} className={SOFT_BUTTON}>
              Lihat contoh
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}
