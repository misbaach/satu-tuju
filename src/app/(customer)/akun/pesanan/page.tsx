import type { Metadata } from "next";
import Link from "next/link";
import {
  firstSearchParam,
  pageFromSearchParam,
} from "@/app/_shared/search-params";
import { ORDERS_PAGE_SIZE } from "@/application/order/order-service";
import { OrderRow } from "@/components/customer/order-row";
import {
  ORDER_STATUS_DOT,
  ORDER_STATUS_LABELS,
} from "@/components/order/order-status-badge";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { formatNumber } from "@/components/ui/format";
import { Pagination, pageCountFor } from "@/components/ui/pagination";
import { requireCustomer } from "@/composition/auth";
import { getOrderService } from "@/composition/orders";
import {
  customerOrdersPath,
  customerPackagesPath,
  ROUTES,
} from "@/config/routes";
import {
  isOrderStatus,
  ORDER_STATUSES,
  type OrderStatus,
} from "@/domain/order/order-status";

export const metadata: Metadata = { title: "Semua pesanan" };

/** Blocking render: the loading shell carries the navigation; this page waits for its data. */
export const instant = false;

function ordersHref(status?: OrderStatus, page = 1): string {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (page > 1) params.set("halaman", String(page));
  const query = params.toString();
  return query ? `${customerOrdersPath}?${query}` : customerOrdersPath;
}

export default async function CustomerOrdersPage({
  searchParams,
}: PageProps<"/akun/pesanan">) {
  const customer = await requireCustomer();
  const query = await searchParams;
  const page = pageFromSearchParam(query.halaman);
  const rawStatus = firstSearchParam(query.status);
  const status = rawStatus && isOrderStatus(rawStatus) ? rawStatus : undefined;
  const service = await getOrderService("render");
  const [orders, counts] = await Promise.all([
    service.listOwnOrders(customer, page, status),
    service.countOwnOrdersByStatus(customer),
  ]);
  const totalAll = ORDER_STATUSES.reduce((sum, key) => sum + counts[key], 0);
  const tabs: readonly (OrderStatus | undefined)[] = [
    undefined,
    ...ORDER_STATUSES,
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link
        href={ROUTES.customer}
        className="inline-flex min-h-11 items-center text-sm text-ink-soft hover:text-ink"
      >
        ← Pesanan saya
      </Link>

      <div className="max-w-xl space-y-1">
        <h1 className="text-2xl font-bold text-ink">Semua pesanan</h1>
        <p className="text-sm text-ink-soft">
          Buka pesanan untuk melihat pembayaran, undangan, dan progresnya.
        </p>
      </div>

      <nav
        aria-label="Filter status pesanan"
        className="flex flex-wrap gap-1.5"
      >
        {tabs.map((tab) => {
          const count = tab ? counts[tab] : totalAll;
          return (
            <Link
              key={tab ?? "all"}
              href={ordersHref(tab)}
              aria-current={tab === status ? "page" : undefined}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-transparent px-3 text-sm font-medium text-ink-soft transition-colors duration-150 hover:border-ink hover:bg-surface hover:text-ink aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-white"
            >
              {tab ? (
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${ORDER_STATUS_DOT[tab]}`}
                />
              ) : null}
              {tab ? ORDER_STATUS_LABELS[tab] : "Semua"}
              <span className="rounded-full bg-surface/80 px-1.5 text-xs font-semibold text-ink tabular-nums ring-1 ring-ink/20">
                {formatNumber(count)}
              </span>
            </Link>
          );
        })}
      </nav>

      {orders.orders.length > 0 ? (
        <ul className="nb-card divide-y divide-line overflow-hidden">
          {orders.orders.map((order) => (
            <OrderRow
              key={order.id}
              order={{
                id: order.id,
                status: order.status,
                createdAt: order.createdAt,
                totalPriceIdr: order.totalPriceIdr,
                packageName: order.package.name,
                invitationId: order.invitation?.id ?? null,
              }}
            />
          ))}
        </ul>
      ) : (
        <section className="nb-card space-y-3 p-6 text-center">
          <p className="font-semibold text-ink">
            {status
              ? `Tidak ada pesanan dengan status ${ORDER_STATUS_LABELS[status]}.`
              : "Belum ada pesanan."}
          </p>
          <p className="text-sm text-ink-soft">
            {status
              ? "Coba lihat semua pesanan atau pilih tab lain."
              : "Pilih paket untuk mulai membuat undangan digital."}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {status ? (
              <Link
                href={customerOrdersPath}
                className={BUTTON_CLASSES.secondary}
              >
                Lihat semua pesanan
              </Link>
            ) : (
              <Link
                href={customerPackagesPath}
                className={BUTTON_CLASSES.primary}
              >
                Lihat paket
              </Link>
            )}
          </div>
        </section>
      )}

      <Pagination
        page={page}
        pageCount={pageCountFor(orders.total, ORDERS_PAGE_SIZE)}
        hrefForPage={(target) => ordersHref(status, target)}
      />
    </div>
  );
}
