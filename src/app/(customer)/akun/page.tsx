import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { OwnOrderSummary } from "@/application/order/order-repository";
import {
  PRIMARY_BUTTON,
  SOFT_BUTTON,
  SOFT_CARD,
} from "@/components/customer/soft-ui";
import { PlusIcon } from "@/components/ui/icons";
import { getCustomerInPrivateCache, requireCustomer } from "@/composition/auth";
import { getDuplicateOrderChatUrl } from "@/composition/catalog";
import { getGuestService } from "@/composition/guests";
import { getOrderService } from "@/composition/orders";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { getProductionService } from "@/composition/production";
import { customerPackagesPath, ROUTES } from "@/config/routes";
import {
  InvitationCard,
  isPaid,
  PaymentHistory,
  PendingOrderCard,
} from "./_home/cards";
import { DuplicateWarning } from "./_home/duplicate-warning";
import { coupleTitle, loadOverview } from "./undangan/[slug]/overview";

export const metadata: Metadata = { title: "Undangan saya" };

/** Blocking render: this page waits for its data (prefetched from the menu). */
export const instant = false;

/**
 * Cached per session ("use cache: private") so the menu link can load it before the
 * click; at most 30 seconds old, and cleared by any save. Null when the session is not a
 * customer's (the page then redirects).
 */
async function loadHome() {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const customer = await getCustomerInPrivateCache();
  if (!customer) return null;
  const [orders, production, guests] = await Promise.all([
    getOrderService("prefetch").then((service) =>
      service.listOwnOrderSummaries(customer, 100),
    ),
    getProductionService("prefetch"),
    getGuestService("prefetch"),
  ]);
  const overviews = await Promise.all(
    orders.orders.flatMap((order) =>
      order.invitation
        ? [
            loadOverview(customer, order.invitation.slug, {
              production,
              guests,
            }),
          ]
        : [],
    ),
  );
  return {
    orders: orders.orders,
    overviews: overviews.filter((item) => item !== null),
  };
}

/** Waiting orders of one package, two or more: probably ordered twice by mistake. */
function duplicatesOf(pending: readonly OwnOrderSummary[]) {
  const byPackage = Map.groupBy(pending, (order) => order.packageName);
  return [...byPackage]
    .filter(([, orders]) => orders.length > 1)
    .map(([packageName, orders]) => ({
      packageName,
      orderIds: orders.map((order) => order.id),
    }));
}

export default async function CustomerHomePage() {
  const loaded = await loadHome();
  if (!loaded) {
    // Not a customer's session: requireCustomer() redirects (sign-in or the admin console).
    await requireCustomer();
    notFound();
  }
  const { orders, overviews } = loaded;
  const pending = orders.filter(
    (order) => !order.invitation && !isPaid(order.status),
  );
  const coupleByInvitation = new Map(
    overviews.map((overview) => [
      overview.invitation.id,
      overview.invitation.brief ? coupleTitle(overview.invitation) : null,
    ]),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl leading-tight text-ink">
          Undangan saya
        </h1>
        <Link href={customerPackagesPath} prefetch className={PRIMARY_BUTTON}>
          <PlusIcon />
          Pesan undangan baru
        </Link>
      </div>

      {duplicatesOf(pending).map((group) => (
        <DuplicateWarning
          key={group.packageName}
          packageName={group.packageName}
          orderIds={group.orderIds}
          chatUrl={getDuplicateOrderChatUrl(group.packageName, group.orderIds)}
        />
      ))}

      {overviews.map((overview) => (
        <InvitationCard key={overview.invitation.id} overview={overview} />
      ))}

      {pending.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2">
          {pending.map((order) => (
            <PendingOrderCard key={order.id} order={order} />
          ))}
        </div>
      ) : null}

      {orders.length === 0 ? (
        <section className={`${SOFT_CARD} space-y-3 p-6 text-center`}>
          <h2 className="text-lg font-bold text-ink">Belum ada undangan</h2>
          <p className="mx-auto max-w-md text-sm text-ink-soft">
            Pilih paket dan selesaikan pembayaran. Setelah diverifikasi, tim
            kami yang menyusun undanganmu.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link
              href={customerPackagesPath}
              prefetch
              className={PRIMARY_BUTTON}
            >
              Lihat paket
            </Link>
            <Link href={ROUTES.gallery} className={SOFT_BUTTON}>
              Lihat contoh undangan
            </Link>
          </div>
        </section>
      ) : (
        <PaymentHistory
          orders={orders}
          coupleOf={(order) =>
            order.invitation
              ? (coupleByInvitation.get(order.invitation.id) ?? null)
              : null
          }
        />
      )}
    </div>
  );
}
