import Link from "next/link";
import type { OwnOrderSummary } from "@/application/order/order-repository";
import { StatusPill } from "@/components/customer/invitation-header";
import {
  PRIMARY_BUTTON_SM,
  SOFT_BUTTON_SM,
  SOFT_CARD,
} from "@/components/customer/soft-ui";
import {
  formatNumber,
  formatRupiah,
  formatShortDate,
} from "@/components/ui/format";
import {
  ArrowRightIcon,
  CalendarIcon,
  DownloadIcon,
  MapPinIcon,
} from "@/components/ui/icons";
import {
  customerGuestBookPath,
  customerInvitationPath,
  customerOrderPath,
  customerReceiptPath,
} from "@/config/routes";
import { opensWithoutGuestToken } from "@/domain/invitation/invitation-link";
import type { OrderStatus } from "@/domain/order/order-status";
import {
  coupleMonogram,
  coupleTitle,
  eventFacts,
  type InvitationOverview,
} from "../undangan/[slug]/overview";

function Chip({
  value,
  label,
}: {
  readonly value: number;
  readonly label: string;
}) {
  return (
    <li className="rounded-full bg-paper px-2.5 py-0.5 text-xs text-ink-soft">
      <strong className="font-semibold text-ink tabular-nums">
        {formatNumber(value)}
      </strong>{" "}
      {label}
    </li>
  );
}

/** One invitation: monogram, couple, facts, numbers, and the next action. */
export function InvitationCard({
  overview,
}: {
  readonly overview: InvitationOverview;
}) {
  const { invitation, stats, sentCount, now } = overview;
  const event = eventFacts(invitation, now);
  const live = invitation.publishedAt !== null;
  const basic = opensWithoutGuestToken(invitation.linkMode);
  const monogram = coupleMonogram(invitation);
  return (
    <article
      className={`${SOFT_CARD} flex flex-wrap items-start gap-3 p-4 sm:flex-nowrap sm:items-center sm:gap-4`}
    >
      <div className="grid size-16 shrink-0 place-content-center rounded-xl bg-ink text-center text-white sm:size-20">
        <span className="font-display text-lg leading-none sm:text-xl">
          {monogram || "♡"}
        </span>
        <span className="mt-1 text-[9px] tracking-wide text-white/70 sm:mt-1.5 sm:text-[10px]">
          {event?.dotDate ?? "Segera"}
        </span>
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-xl leading-tight text-ink">
            <Link
              href={customerInvitationPath(invitation.slug)}
              prefetch
              className="hover:underline"
            >
              {coupleTitle(invitation)}
            </Link>
          </h2>
          <StatusPill status={invitation.status} live={live} />
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-ink-soft">
          {event ? (
            <li className="inline-flex items-center gap-1.5">
              <CalendarIcon />
              {event.shortDate}
              {event.daysLeft > 0 ? (
                <strong className="font-semibold text-ink">
                  · {formatNumber(event.daysLeft)} hari lagi
                </strong>
              ) : null}
            </li>
          ) : (
            <li>Data acara sedang diisi tim</li>
          )}
          {event?.venue ? (
            <li className="inline-flex items-center gap-1.5">
              <MapPinIcon />
              {event.venue}
            </li>
          ) : null}
          <li>
            {invitation.order.packageName}
            {invitation.activeUntil
              ? ` · aktif s/d ${formatShortDate(invitation.activeUntil)}`
              : ""}
          </li>
        </ul>
        <ul className="flex flex-wrap gap-1.5 pt-0.5">
          <Chip value={stats.total} label="tamu" />
          <Chip
            value={basic ? sentCount : stats.opened}
            label={basic ? "undangan terkirim" : "undangan dibuka"}
          />
          <Chip value={stats.attending} label="konfirmasi hadir" />
        </ul>
      </div>
      <div className="flex basis-full flex-wrap gap-2 sm:basis-auto sm:flex-col sm:items-stretch">
        {live && basic ? (
          <Link
            href={customerGuestBookPath(invitation.slug)}
            prefetch
            className={PRIMARY_BUTTON_SM}
          >
            Kirim ke tamu
            <ArrowRightIcon />
          </Link>
        ) : null}
        <Link
          href={customerInvitationPath(invitation.slug)}
          prefetch
          className={live && basic ? SOFT_BUTTON_SM : PRIMARY_BUTTON_SM}
        >
          {live ? "Kelola undangan" : "Lihat progres"}
        </Link>
      </div>
    </article>
  );
}

const PENDING_STEP: Partial<Record<OrderStatus, number>> = {
  awaiting_payment: 1,
  awaiting_verification: 2,
};

const STEPS = ["Pesan", "Bayar", "Verifikasi", "Undangan dibuat"] as const;

/** An order without an invitation yet: where it is, and the payment page. */
export function PendingOrderCard({
  order,
}: {
  readonly order: OwnOrderSummary;
}) {
  const step = PENDING_STEP[order.status] ?? 3;
  const verifying = order.status === "awaiting_verification";
  return (
    <article className={`${SOFT_CARD} space-y-3 p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl leading-tight text-ink">
              Undangan baru
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-semibold ${verifying ? "bg-status-info-soft text-info" : "bg-brand-soft text-brand-ink"}`}
            >
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-current"
              />
              {verifying ? "Verifikasi pembayaran" : "Menunggu pembayaran"}
            </span>
          </div>
          <p className="text-sm text-ink-soft">
            Pesanan #{order.id.slice(0, 8)} · {order.packageName} ·{" "}
            {formatShortDate(order.createdAt)}
          </p>
        </div>
        <Link
          href={customerOrderPath(order.id)}
          prefetch
          className={verifying ? SOFT_BUTTON_SM : PRIMARY_BUTTON_SM}
        >
          {verifying ? "Lihat pembayaran" : "Bayar sekarang"}
        </Link>
      </div>
      <p className="text-sm text-ink">
        {verifying
          ? "Admin sedang mengecek bukti transfermu, biasanya kurang dari 1×24 jam. Kamu tidak perlu membayar lagi."
          : "Transfer sesuai nominal, lalu unggah bukti pembayaran di halaman pesanan."}
      </p>
      <ol aria-label="Tahap pesanan" className="grid grid-cols-4 gap-1.5">
        {STEPS.map((label, index) => (
          <li key={label} aria-current={index === step ? "step" : undefined}>
            <span
              aria-hidden="true"
              className={`block h-1.5 rounded-full ${index < step ? "bg-ink" : index === step ? "bg-brand" : "bg-muted"}`}
            />
            <span
              className={`mt-1 block truncate text-xs ${index <= step ? "font-semibold text-ink" : "text-ink-soft"}`}
            >
              {label}
            </span>
          </li>
        ))}
      </ol>
    </article>
  );
}

const PAID: ReadonlySet<OrderStatus> = new Set([
  "paid",
  "in_progress",
  "completed",
]);

export function isPaid(status: OrderStatus): boolean {
  return PAID.has(status);
}

function PaymentStatus({ status }: { readonly status: OrderStatus }) {
  const paid = isPaid(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${paid ? "bg-status-ok-pale text-success" : "bg-status-info-soft text-info"}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {paid
        ? "Lunas"
        : status === "awaiting_payment"
          ? "Menunggu pembayaran"
          : "Menunggu verifikasi"}
    </span>
  );
}

function PaymentActions({ order }: { readonly order: OwnOrderSummary }) {
  const number = order.id.slice(0, 8);
  return (
    <div className="flex justify-end gap-1.5">
      <Link href={customerOrderPath(order.id)} className={SOFT_BUTTON_SM}>
        Detail
        <span className="sr-only"> pesanan #{number}</span>
      </Link>
      {isPaid(order.status) ? (
        <Link href={customerReceiptPath(order.id)} className={SOFT_BUTTON_SM}>
          <DownloadIcon />
          Kuitansi
          <span className="sr-only"> pesanan #{number}</span>
        </Link>
      ) : null}
    </div>
  );
}

const TH = "px-3 py-2 font-semibold";

/** "Riwayat pembayaran": every order, with its receipt once paid. A list on phones. */
export function PaymentHistory({
  orders,
  coupleOf,
}: {
  readonly orders: readonly OwnOrderSummary[];
  /** "Wili & Dinda" for orders whose invitation has its data. */
  readonly coupleOf: (order: OwnOrderSummary) => string | null;
}) {
  return (
    <section
      aria-labelledby="payments-title"
      className={`${SOFT_CARD} overflow-hidden`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-4 pt-4 pb-3 sm:px-5">
        <h2 id="payments-title" className="text-base font-bold text-ink">
          Riwayat pembayaran
        </h2>
        <p className="text-xs text-ink-soft">
          Kuitansi tersedia setelah pembayaran lunas
        </p>
      </div>
      <ul className="border-t border-line md:hidden">
        {orders.map((order) => {
          const couple = coupleOf(order);
          return (
            <li
              key={order.id}
              className="space-y-1.5 border-b border-line px-4 py-3 last:border-b-0"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink tabular-nums">
                  #{order.id.slice(0, 8)}
                  <span className="font-normal text-ink-soft">
                    {" "}
                    · {formatShortDate(order.createdAt)}
                  </span>
                </p>
                <PaymentStatus status={order.status} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="min-w-0 text-sm text-ink">
                  {order.packageName}
                  {couple ? (
                    <span className="text-ink-soft"> · {couple}</span>
                  ) : null}
                  <span className="block font-semibold tabular-nums">
                    {formatRupiah(order.totalPriceIdr)}
                  </span>
                </p>
                <PaymentActions order={order} />
              </div>
            </li>
          );
        })}
      </ul>
      <table className="hidden w-full text-left text-sm md:table">
        <thead className="border-y border-line bg-paper text-xs tracking-wider text-ink-soft uppercase">
          <tr>
            <th scope="col" className={`${TH} pl-5`}>
              Pesanan
            </th>
            <th scope="col" className={TH}>
              Tanggal
            </th>
            <th scope="col" className={TH}>
              Paket
            </th>
            <th scope="col" className={`${TH} text-right`}>
              Total
            </th>
            <th scope="col" className={TH}>
              Status
            </th>
            <th scope="col" className={`${TH} pr-5 text-right`}>
              Aksi
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const couple = coupleOf(order);
            return (
              <tr
                key={order.id}
                className="border-b border-line last:border-b-0"
              >
                <td className="py-2.5 pr-3 pl-5 font-medium text-ink tabular-nums">
                  #{order.id.slice(0, 8)}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap text-ink-soft">
                  {formatShortDate(order.createdAt)}
                </td>
                <td className="px-3 py-2.5 text-ink">
                  {order.packageName}
                  {couple ? (
                    <span className="text-ink-soft"> · {couple}</span>
                  ) : null}
                </td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap text-ink tabular-nums">
                  {formatRupiah(order.totalPriceIdr)}
                </td>
                <td className="px-3 py-2.5">
                  <PaymentStatus status={order.status} />
                </td>
                <td className="py-2.5 pr-5 pl-3">
                  <PaymentActions order={order} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
