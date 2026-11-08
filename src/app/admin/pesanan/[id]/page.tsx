import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { OrderView } from "@/application/order/order-repository";
import { Avatar } from "@/components/app/avatar";
import { OrderProgress } from "@/components/order/order-progress";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { OrderSummary } from "@/components/order/order-summary";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { formatDateTime, formatRupiah } from "@/components/ui/format";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ExternalIcon,
  FileIcon,
} from "@/components/ui/icons";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import { requireAdmin } from "@/composition/auth";
import { getOrderProofService } from "@/composition/order-proof";
import { getOrderService } from "@/composition/orders";
import {
  adminOrderPath,
  editorPath,
  guestListPath,
  ROUTES,
} from "@/config/routes";
import {
  nextOrderStatuses,
  type OrderStatus,
} from "@/domain/order/order-status";
import { amountDueIdr, isPdfProof } from "@/domain/order/payment";
import { AdminPageHeader, Fact, Panel } from "../../admin-ui";
import { changeOrderStatusAction } from "../actions";
import { MusicForm } from "./music-form";

export const metadata: Metadata = { title: "Detail Pesanan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

/** What each button does, phrased as the admin's action. */
const ACTION_LABELS: Readonly<
  Record<OrderStatus, { label: string; variant: "primary" | "secondary" }>
> = {
  awaiting_payment: {
    label: "Tolak bukti, minta unggah ulang",
    variant: "secondary",
  },
  awaiting_verification: {
    label: "Tandai bukti sudah diterima",
    variant: "secondary",
  },
  paid: { label: "Verifikasi pembayaran (lunas)", variant: "primary" },
  in_progress: { label: "Mulai proses undangan", variant: "primary" },
  completed: { label: "Tandai selesai", variant: "primary" },
};

/** The confirmation shown before an irreversible status change. */
const ACTION_CONFIRM: Readonly<
  Record<
    OrderStatus,
    { title: string; description: string; confirmLabel: string }
  >
> = {
  awaiting_payment: {
    title: "Tolak bukti transfer?",
    description:
      "Customer akan diminta mengunggah bukti baru. Pastikan nominal dan rekening memang tidak cocok.",
    confirmLabel: "Tolak bukti",
  },
  awaiting_verification: {
    title: "Tandai bukti sudah diterima?",
    description:
      "Status dilanjutkan ke pemeriksaan admin. Pastikan bukti sudah dibaca sebelum melanjutkan.",
    confirmLabel: "Tandai diterima",
  },
  paid: {
    title: "Verifikasi pembayaran sebagai lunas?",
    description:
      "Undangan akan dibuat dan link tamu bisa dipakai. Tindakan ini tidak bisa dibatalkan dari halaman ini.",
    confirmLabel: "Verifikasi lunas",
  },
  in_progress: {
    title: "Mulai proses undangan?",
    description:
      "Status berubah menjadi diproses. Tim akan menyusun undangan dari data customer.",
    confirmLabel: "Mulai proses",
  },
  completed: {
    title: "Tandai pesanan selesai?",
    description:
      "Pesanan ditutup. Pastikan undangan sudah tayang dan tamu sudah dikirim.",
    confirmLabel: "Tandai selesai",
  },
};

/** What the admin is expected to do while the order is in this status. */
const NEXT_STEP_HINTS: Readonly<Record<OrderStatus, string>> = {
  awaiting_payment:
    "Menunggu pembayaran. Cocokkan bukti yang masuk lewat WhatsApp dengan nominal, lalu verifikasi.",
  awaiting_verification:
    "Cocokkan nominal (termasuk kode unik) di mutasi rekening dengan bukti. Sesuai → verifikasi, undangan otomatis dibuat.",
  paid: "Undangan sudah dibuat. Lanjut ke Kelola daftar tamu untuk mengatur tamu dan mengirim undangan.",
  in_progress:
    "Tandai selesai setelah undangan dipublikasikan dan tamu dikirim.",
  completed: "Pesanan selesai. Tidak ada tindakan lagi.",
};

function ProofPreview({
  order,
  proofUrl,
}: {
  readonly order: OrderView;
  readonly proofUrl: string | null;
}) {
  if (!order.payment || !proofUrl) {
    return (
      <div className="flex min-h-56 items-center justify-center rounded-lg border-2 border-dashed border-ink-soft bg-paper p-4 text-center text-sm text-ink-soft">
        {order.uniqueCode
          ? "Belum ada bukti transfer."
          : "Pesanan ini dicatat admin; bukti transfer diterima di luar aplikasi."}
      </div>
    );
  }
  if (isPdfProof(order.payment.proofPath)) {
    return (
      <a
        href={proofUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-56 flex-col items-center justify-center gap-2 rounded-lg border-2 border-ink bg-paper text-sm font-semibold text-ink hover:bg-gold-soft"
      >
        <FileIcon />
        Buka bukti transfer (PDF)
      </a>
    );
  }
  return (
    <a
      href={proofUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative block overflow-hidden rounded-lg border-2 border-ink bg-muted"
    >
      {/* Signed, short-lived URL from a private bucket: not for next/image. */}
      {/* biome-ignore lint/performance/noImgElement: see above */}
      <img
        src={proofUrl}
        alt="Bukti transfer"
        className="h-80 w-full object-contain"
      />
      <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md border-2 border-ink bg-surface px-2 py-1 text-xs font-semibold text-ink">
        Buka ukuran penuh
        <ExternalIcon />
      </span>
    </a>
  );
}

/** Proof and what was owed, side by side: everything needed to decide on one screen. */
function PaymentPanel({
  order,
  proofUrl,
}: {
  readonly order: OrderView;
  readonly proofUrl: string | null;
}) {
  return (
    <Panel title="Verifikasi pembayaran">
      <div className="grid gap-4 md:grid-cols-2">
        <ProofPreview order={order} proofUrl={proofUrl} />
        <div className="space-y-3">
          <div className="rounded-lg border-2 border-ink bg-gold-soft px-4 py-3">
            <p className="text-sm text-ink-soft">Nominal yang harus masuk</p>
            <p className="text-3xl font-bold text-ink tabular-nums">
              {formatRupiah(
                amountDueIdr(order.totalPriceIdr, order.uniqueCode),
              )}
            </p>
            {order.uniqueCode ? (
              <p className="text-sm text-ink">
                3 digit terakhir (kode unik):{" "}
                <strong className="font-mono">
                  {String(order.uniqueCode).padStart(3, "0")}
                </strong>
              </p>
            ) : null}
          </div>
          <OrderSummary order={order} />
        </div>
      </div>
    </Panel>
  );
}

function ActionPanel({
  order,
  nextInQueue,
}: {
  readonly order: OrderView;
  readonly nextInQueue: OrderView | undefined;
}) {
  const actions = nextOrderStatuses(order.status);
  return (
    <Panel title="Tindakan">
      <div className="space-y-3">
        <p className="text-sm text-ink-soft">{NEXT_STEP_HINTS[order.status]}</p>
        {actions.length > 0 ? (
          <div className="space-y-2">
            {actions.map((status) => (
              <form key={status} action={changeOrderStatusAction}>
                <input type="hidden" name="orderId" value={order.id} />
                <input type="hidden" name="status" value={status} />
                <ConfirmSubmitButton
                  variant={ACTION_LABELS[status].variant}
                  title={ACTION_CONFIRM[status].title}
                  description={ACTION_CONFIRM[status].description}
                  confirmLabel={ACTION_CONFIRM[status].confirmLabel}
                >
                  {ACTION_LABELS[status].label}
                </ConfirmSubmitButton>
              </form>
            ))}
          </div>
        ) : null}
        {nextInQueue ? (
          <Link
            href={adminOrderPath(nextInQueue.id)}
            className="flex items-center justify-between gap-2 rounded-lg border-2 border-dashed border-ink px-3 py-2 text-sm hover:bg-gold-soft"
          >
            <span className="min-w-0">
              <span className="block text-xs text-ink-soft">
                Berikutnya perlu dicek
              </span>
              <span className="block truncate font-semibold text-ink">
                {nextInQueue.customer.fullName || nextInQueue.customer.email} ·{" "}
                {formatRupiah(
                  amountDueIdr(
                    nextInQueue.totalPriceIdr,
                    nextInQueue.uniqueCode,
                  ),
                )}
              </span>
            </span>
            <ArrowRightIcon />
          </Link>
        ) : null}
      </div>
    </Panel>
  );
}

function CustomerPanel({ order }: { readonly order: OrderView }) {
  const name = order.customer.fullName || order.customer.email;
  const events = [
    { label: "Dicatat", at: order.createdAt },
    { label: "Bukti dikirim", at: order.payment?.submittedAt ?? null },
    { label: "Diverifikasi", at: order.verifiedAt },
  ];
  return (
    <Panel title="Pelanggan & riwayat">
      <div className="flex items-center gap-3">
        <Avatar name={name} size="lg" />
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{name}</p>
          <a
            href={`mailto:${order.customer.email}`}
            className="block truncate text-sm text-ink-soft underline-offset-4 hover:underline"
          >
            {order.customer.email}
          </a>
        </div>
      </div>
      <ol className="mt-4 space-y-2 border-t border-line pt-3">
        {events.map((event) => (
          <li key={event.label} className="flex items-center gap-3 text-sm">
            <span
              aria-hidden="true"
              className={`size-2.5 shrink-0 rounded-full border-2 border-ink ${event.at ? "bg-ink" : "bg-surface"}`}
            />
            <span className="flex-1 text-ink-soft">{event.label}</span>
            <span className="text-right font-medium text-ink">
              {event.at ? formatDateTime(event.at) : "—"}
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

export default function AdminOrderPage({
  params,
}: PageProps<"/admin/pesanan/[id]">) {
  return <OrderDetail params={params} />;
}

async function OrderDetail({
  params,
}: Pick<PageProps<"/admin/pesanan/[id]">, "params">) {
  const [admin, { id }] = await Promise.all([requireAdmin(), params]);
  const [service, proofs] = await Promise.all([
    getOrderService("render"),
    getOrderProofService("render"),
  ]);
  const [order, queue] = await Promise.all([
    service.getOrder(admin, id),
    service.listOrders(admin, { status: "awaiting_verification", page: 1 }),
  ]);
  if (!order) {
    notFound();
  }
  const proofUrl = await proofs.proofViewUrl(admin, order);
  const nextInQueue = queue.orders.find((other) => other.id !== order.id);

  return (
    <>
      <AdminPageHeader
        eyebrow={`Pesanan #${order.id.slice(0, 8)} · dicatat ${formatDateTime(order.createdAt)}`}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {order.customer.fullName || order.customer.email}
            <OrderStatusBadge status={order.status} />
          </span>
        }
        description={`Paket ${order.package.name}${order.themeCode ? ` · Tema ${order.themeCode}` : ""} · ${order.customer.email}`}
        actions={
          <Link href={ROUTES.adminOrders} className={BUTTON_CLASSES.secondary}>
            <ArrowLeftIcon />
            Semua pesanan
          </Link>
        }
      />

      <div className="mb-5">
        <OrderProgress status={order.status} />
      </div>

      {/* Phones: proof → actions → the rest. Large screens: actions stay on the right. */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
        <div className="min-w-0 xl:col-start-1 xl:row-start-1">
          <PaymentPanel order={order} proofUrl={proofUrl} />
        </div>

        <aside className="space-y-5 xl:sticky xl:top-6 xl:col-start-2 xl:row-span-2 xl:row-start-1">
          <ActionPanel order={order} nextInQueue={nextInQueue} />
          <CustomerPanel order={order} />
        </aside>

        <div className="min-w-0 xl:col-start-1 xl:row-start-2">
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="Undangan">
              {order.invitation ? (
                <div className="space-y-3">
                  <dl>
                    <Fact label="Link">
                      <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                        /u/{order.invitation.slug}
                      </code>
                    </Fact>
                  </dl>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={guestListPath(order.invitation.id)}
                      className={BUTTON_CLASSES.primary}
                    >
                      Kelola daftar tamu
                    </Link>
                    <Link
                      href={editorPath(order.invitation.id)}
                      className={BUTTON_CLASSES.quiet}
                    >
                      Buka editor
                    </Link>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-ink-soft">
                  Undangan dibuat otomatis setelah pembayaran diverifikasi.
                </p>
              )}
            </Panel>

            <Panel title="Lagu undangan">
              {order.invitation ? (
                <MusicForm
                  invitationId={order.invitation.id}
                  musicUrl={
                    order.invitation.musicPath
                      ? `${PUBLIC_ASSET_BASE_URL}${order.invitation.musicPath}`
                      : null
                  }
                />
              ) : (
                <p className="text-sm text-ink-soft">
                  Lagu bisa dipasang setelah undangan dibuat.
                </p>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}
