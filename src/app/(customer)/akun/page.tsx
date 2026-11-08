import type { Metadata } from "next";
import Link from "next/link";
import { CustomerHelpLink } from "@/components/customer/customer-help-link";
import { OrderRow } from "@/components/customer/order-row";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { requireCustomer } from "@/composition/auth";
import { getConsultationChatUrl } from "@/composition/catalog";
import { getOrderService } from "@/composition/orders";
import {
  customerInvitationPath,
  customerInvitationsPath,
  customerOrderPath,
  customerOrdersPath,
  customerPackagesPath,
  ROUTES,
} from "@/config/routes";

export const metadata: Metadata = { title: "Pesanan Saya" };

/** Blocking render: the loading shell carries the navigation; this page waits for its data. */
export const instant = false;

const RECENT_ORDER_COUNT = 3;

export default async function CustomerHomePage() {
  const customer = await requireCustomer();
  const service = await getOrderService("render");
  const orders = await service.listOwnOrderSummaries(customer);
  const helpUrl = getConsultationChatUrl();
  const recent = orders.orders.slice(0, RECENT_ORDER_COUNT);

  const unpaid = orders.orders.find(
    (order) => order.status === "awaiting_payment",
  );
  const verifying = orders.orders.find(
    (order) => order.status === "awaiting_verification",
  );
  const paidInvitation = orders.orders.find(
    (order) => order.status === "paid" && order.invitationId,
  )?.invitationId;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl space-y-1">
          <h1 className="text-2xl font-bold text-ink">Pesanan saya</h1>
          <p className="text-sm text-ink-soft">
            Bayar, isi data undangan, lalu pantau progresnya di satu tempat.
          </p>
        </div>
        <Link
          href={customerInvitationsPath}
          prefetch
          className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline underline-offset-4"
        >
          Undangan saya
        </Link>
      </div>

      {unpaid ? (
        <section className="nb-card flex flex-col gap-3 border-gold bg-gold-soft p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-ink">
                Selesaikan pembayaran paket {unpaid.packageName}
              </h2>
              <OrderStatusBadge status={unpaid.status} />
            </div>
            <p className="text-sm text-ink-soft">
              Transfer sesuai nominal, lalu unggah bukti pembayaran.
            </p>
          </div>
          <Link
            href={customerOrderPath(unpaid.id)}
            prefetch
            className={`${BUTTON_CLASSES.primary} shrink-0`}
          >
            Lihat nominal & bayar
          </Link>
        </section>
      ) : verifying ? (
        <section className="nb-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-ink">
                Bukti pembayaran sedang dicek admin
              </h2>
              <OrderStatusBadge status={verifying.status} />
            </div>
            <p className="text-sm text-ink-soft">
              Kamu tidak perlu membayar lagi. Undangan muncul setelah
              diverifikasi.
            </p>
          </div>
          <Link
            href={customerOrderPath(verifying.id)}
            prefetch
            className={`${BUTTON_CLASSES.secondary} shrink-0`}
          >
            Cek status pembayaran
          </Link>
        </section>
      ) : paidInvitation ? (
        <section className="nb-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0 space-y-0.5">
            <h2 className="font-semibold text-ink">
              Isi data undangan & daftar tamu
            </h2>
            <p className="text-sm text-ink-soft">
              Semakin lengkap datanya, semakin cepat tim menyusun undanganmu.
            </p>
          </div>
          <Link
            href={customerInvitationPath(paidInvitation)}
            prefetch
            className={`${BUTTON_CLASSES.primary} shrink-0`}
          >
            Lengkapi undangan
          </Link>
        </section>
      ) : null}

      {recent.length > 0 ? (
        <section aria-labelledby="riwayat-pesanan" className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="riwayat-pesanan" className="text-lg font-semibold text-ink">
              Riwayat pesanan
            </h2>
            {orders.total > RECENT_ORDER_COUNT ? (
              <Link
                href={customerOrdersPath}
                className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline underline-offset-4"
              >
                Semua pesanan ({orders.total})
              </Link>
            ) : null}
          </div>
          <ul className="nb-card divide-y divide-line overflow-hidden">
            {recent.map((order) => (
              <OrderRow key={order.id} order={order} />
            ))}
          </ul>
        </section>
      ) : (
        <section className="nb-card space-y-4 p-5">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-ink">
              Belum ada pesanan
            </h2>
            <p className="text-sm text-ink-soft">
              Mulai dengan melihat contoh undangan, lalu pilih paket yang
              sesuai.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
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
      )}

      <section className="flex flex-col gap-3 rounded-xl border-2 border-dashed border-ink bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="space-y-0.5">
          <h2 className="font-semibold text-ink">
            Butuh undangan untuk acara lain?
          </h2>
          <p className="text-sm text-ink-soft">
            Bandingkan paket, lalu buat pesanan baru dari akun ini.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={customerPackagesPath}
            prefetch
            className={BUTTON_CLASSES.secondary}
          >
            Bandingkan paket
          </Link>
          {helpUrl ? (
            <CustomerHelpLink href={helpUrl} label="Tanya admin" />
          ) : null}
        </div>
      </section>
    </div>
  );
}
