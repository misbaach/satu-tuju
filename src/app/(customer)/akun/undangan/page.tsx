import type { Metadata } from "next";
import Link from "next/link";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { formatDateTime } from "@/components/ui/format";
import { ProductionStatusBadge } from "@/components/workspace/production-status-badge";
import { requireCustomer } from "@/composition/auth";
import { getOrderService } from "@/composition/orders";
import {
  customerInvitationPath,
  customerOrderPath,
  customerPackagesPath,
  ROUTES,
} from "@/config/routes";

export const metadata: Metadata = { title: "Undangan Saya" };

/** Blocking render: the loading shell carries the navigation; this page waits for its data. */
export const instant = false;

export default async function MyInvitationsPage() {
  const customer = await requireCustomer();
  const service = await getOrderService("render");
  const orders = await service.listOwnOrderSummaries(customer, 100);
  const invitations = orders.orders.flatMap((order) =>
    order.invitation ? [{ order, invitation: order.invitation }] : [],
  );
  const liveCount = invitations.filter(
    ({ invitation }) => invitation.publishedAt !== null,
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="max-w-2xl space-y-1">
          <h1 className="text-2xl font-bold text-ink">Undangan saya</h1>
          <p className="text-sm text-ink-soft">
            Semua undangan milik akun ini, lengkap dengan status pengerjaan dan
            langkah berikutnya.
          </p>
        </div>
        {invitations.length > 0 ? (
          <p className="text-sm text-ink-soft">
            {liveCount} tayang dari {invitations.length} undangan
          </p>
        ) : null}
      </div>

      {invitations.length === 0 ? (
        <section className="nb-card space-y-4 p-6 text-center sm:p-8">
          <div className="mx-auto max-w-md space-y-1">
            <h2 className="text-lg font-semibold text-ink">
              Belum ada undangan
            </h2>
            <p className="text-sm text-ink-soft">
              Undangan muncul di sini setelah pembayaran diverifikasi admin.
              Kamu bisa memilih paket atau melihat contoh terlebih dahulu.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Link
              href={customerPackagesPath}
              prefetch
              className={BUTTON_CLASSES.primary}
            >
              Lihat paket & pesan
            </Link>
            <Link href={ROUTES.gallery} className={BUTTON_CLASSES.secondary}>
              Lihat contoh undangan
            </Link>
          </div>
        </section>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {invitations.map(({ order, invitation }) => (
            <li key={invitation.id} className="nb-card overflow-hidden">
              <div className="flex items-start justify-between gap-3 border-b-2 border-ink bg-teal-soft px-4 py-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
                    Paket {order.packageName}
                  </p>
                  <h2 className="truncate text-lg font-semibold text-ink">
                    {invitation.coverTitle ?? "Undangan baru"}
                  </h2>
                </div>
                <ProductionStatusBadge
                  status={invitation.productionStatus}
                  audience="customer"
                />
              </div>
              <div className="space-y-3 p-4">
                <p className="text-sm text-ink-soft">
                  Dibuat {formatDateTime(order.createdAt)}
                  {invitation.publishedAt
                    ? ` · Tayang ${formatDateTime(invitation.publishedAt)}`
                    : ""}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={customerInvitationPath(invitation.id)}
                    prefetch
                    className={BUTTON_CLASSES.primary}
                  >
                    Lihat status
                  </Link>
                  <Link
                    href={customerOrderPath(order.id)}
                    className={BUTTON_CLASSES.quiet}
                  >
                    Lihat pesanan
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
