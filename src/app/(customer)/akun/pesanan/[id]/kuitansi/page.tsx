import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/app/brand-logo";
import { SOFT_CARD } from "@/components/customer/soft-ui";
import { OrderSummary } from "@/components/order/order-summary";
import {
  formatDateTime,
  formatNumber,
  formatRupiah,
} from "@/components/ui/format";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { getCustomerInPrivateCache, requireCustomer } from "@/composition/auth";
import { getOrderService } from "@/composition/orders";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { ROUTES } from "@/config/routes";
import { amountDueIdr } from "@/domain/order/payment";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Kuitansi" };

export const instant = false;

type Props = PageProps<"/akun/pesanan/[id]/kuitansi">;

/**
 * Cached per session ("use cache: private"), so a link can prepare the page before the
 * click; at most 30 seconds old, and cleared by any save. Null: not a customer's session.
 */
async function loadOwnOrder(id: string) {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const customer = await getCustomerInPrivateCache();
  if (!customer) return null;
  const service = await getOrderService("prefetch");
  return { order: await service.getOrder(customer, id) };
}

/** "Kuitansi": proof of a paid order, to print or save as PDF. Only once paid. */
export default async function ReceiptPage({ params }: Props) {
  const { id } = await params;
  const loaded = await loadOwnOrder(id);
  if (!loaded) {
    await requireCustomer();
    notFound();
  }
  const { order } = loaded;
  if (!order || !order.verifiedAt) {
    notFound();
  }
  const amount = amountDueIdr(order.totalPriceIdr, order.uniqueCode);
  const number = order.id.slice(0, 8).toUpperCase();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={ROUTES.customer}
          className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-soft hover:text-ink"
        >
          <ArrowLeftIcon />
          Undangan saya
        </Link>
        <PrintButton />
      </div>

      <article
        className={`${SOFT_CARD} space-y-5 p-6 print:border-0 print:p-0`}
      >
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
          <div className="space-y-1">
            <BrandLogo className="h-12 w-auto" />
            <p className="text-xs text-ink-soft">Undangan pernikahan digital</p>
          </div>
          <div className="text-right">
            <h1 className="text-lg font-bold tracking-wide text-ink uppercase">
              Kuitansi
            </h1>
            <p className="text-sm text-ink-soft">No. {number}</p>
          </div>
        </header>

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-ink-soft">Diterima dari</dt>
            <dd className="font-semibold text-ink">
              {order.customer.fullName || order.customer.email}
            </dd>
            <dd className="text-ink-soft">{order.customer.email}</dd>
          </div>
          <div className="sm:text-right">
            <dt className="text-xs text-ink-soft">Tanggal pesanan</dt>
            <dd className="text-ink">{formatDateTime(order.createdAt)}</dd>
            <dt className="mt-1 text-xs text-ink-soft">Lunas</dt>
            <dd className="text-ink">{formatDateTime(order.verifiedAt)}</dd>
          </div>
        </dl>

        <div className="space-y-2 rounded-xl bg-paper p-4">
          <OrderSummary order={order} showTotal={false} />
          <div className="space-y-1 border-t border-line pt-2 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-ink-soft">Total pesanan</span>
              <span className="text-ink tabular-nums">
                {formatRupiah(order.totalPriceIdr)}
              </span>
            </div>
            {order.uniqueCode ? (
              <div className="flex justify-between gap-4">
                <span className="text-ink-soft">Kode unik</span>
                <span className="text-ink tabular-nums">
                  {formatNumber(order.uniqueCode)}
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-4 border-t border-line pt-2 font-bold text-ink">
              <span>Total dibayar</span>
              <span className="text-lg tabular-nums">
                {formatRupiah(amount)}
              </span>
            </div>
          </div>
        </div>

        <p className="flex items-center gap-2 text-sm text-success">
          <span className="rounded-full bg-status-ok-pale px-2.5 py-0.5 text-xs font-bold">
            LUNAS
          </span>
          Pembayaran sudah diverifikasi admin.
        </p>
        <p className="text-xs text-ink-soft">
          Kuitansi ini dibuat otomatis dan sah tanpa tanda tangan.
        </p>
      </article>
    </div>
  );
}
