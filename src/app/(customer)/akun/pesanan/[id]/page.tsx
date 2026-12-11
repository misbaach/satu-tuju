import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { OrderView } from "@/application/order/order-repository";
import { CustomerHelpLink } from "@/components/customer/customer-help-link";
import { OrderProgress } from "@/components/order/order-progress";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { OrderSummary } from "@/components/order/order-summary";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { CopyButton } from "@/components/ui/copy-button";
import {
  formatDateTime,
  formatNumber,
  formatRupiah,
} from "@/components/ui/format";
import { getCustomerInPrivateCache, requireCustomer } from "@/composition/auth";
import { getOrderHelpChatUrl } from "@/composition/catalog";
import { getPaymentAccounts } from "@/composition/customer-orders";
import { getOrderService } from "@/composition/orders";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import {
  customerInvitationPath,
  customerReceiptPath,
  ROUTES,
} from "@/config/routes";
import { amountDueIdr, type BankAccount } from "@/domain/order/payment";
import { ProofUpload } from "./proof-upload";

export const metadata: Metadata = { title: "Pembayaran" };

/** Blocking render: the loading shell carries the navigation; this page waits for its data. */
export const instant = false;

type Props = PageProps<"/akun/pesanan/[id]">;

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

export default async function CustomerOrderPage({ params }: Props) {
  const { id } = await params;
  const loaded = await loadOwnOrder(id);
  if (!loaded) {
    await requireCustomer();
    notFound();
  }
  const { order } = loaded;
  if (!order) {
    notFound();
  }
  const accounts = getPaymentAccounts();
  const amount = amountDueIdr(order.totalPriceIdr, order.uniqueCode);
  const canUploadProof = order.status === "awaiting_payment";
  const helpUrl = getOrderHelpChatUrl(order.id);

  return (
    <div className="space-y-5">
      <Link
        href={ROUTES.customer}
        className="inline-flex min-h-11 items-center text-sm text-ink-soft hover:text-ink"
      >
        ← Undangan saya
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-ink">
            Pesanan {order.package.name}
          </h1>
          <p className="text-sm text-ink-soft">
            #{order.id.slice(0, 8)} · {formatDateTime(order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          {order.verifiedAt ? (
            <Link
              href={customerReceiptPath(order.id)}
              className={BUTTON_CLASSES.secondary}
            >
              Kuitansi
            </Link>
          ) : null}
        </div>
      </div>

      <OrderProgress status={order.status} compactOnMobile />

      <NextStep order={order} amount={amount} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
        <PaymentSection
          order={order}
          accounts={accounts}
          amount={amount}
          helpUrl={helpUrl}
          canUploadProof={canUploadProof}
        />
        <SummarySection order={order} amount={amount} />
      </div>
    </div>
  );
}

function SummarySection({
  order,
  amount,
}: {
  readonly order: OrderView;
  readonly amount: number;
}) {
  const paid =
    order.status === "paid" ||
    order.status === "in_progress" ||
    order.status === "completed";
  return (
    <section className="nb-card space-y-4 p-5">
      <h2 className="font-semibold text-ink">Rincian pesanan</h2>
      <OrderSummary order={order} showTotal={false} />
      <div className="space-y-1.5 border-t border-line pt-3 text-sm">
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
        <div className="flex items-center justify-between gap-4 border-t border-line pt-2 font-semibold text-ink">
          <span>{paid ? "Total dibayar" : "Nominal transfer"}</span>
          <span className="text-lg tabular-nums">{formatRupiah(amount)}</span>
        </div>
      </div>
      {order.uniqueCode && !paid ? (
        <p className="text-xs text-ink-soft">
          Transfer tepat sampai 3 digit terakhir agar mudah dicocokkan admin.
        </p>
      ) : null}
      {!order.invitation ? (
        <p className="border-t border-line pt-3 text-xs text-ink-soft">
          Undangan muncul di halaman ini setelah pembayaran diverifikasi.
        </p>
      ) : null}
    </section>
  );
}

function PaymentSection({
  order,
  accounts,
  amount,
  helpUrl,
  canUploadProof,
}: {
  readonly order: OrderView;
  readonly accounts: readonly BankAccount[];
  readonly amount: number;
  readonly helpUrl: string | null;
  readonly canUploadProof: boolean;
}) {
  return (
    <section className="nb-card space-y-5 p-5">
      <div className="space-y-1">
        <h2 className="font-semibold text-ink">Pembayaran</h2>
        <p className="text-sm text-ink-soft">
          Transfer manual, lalu unggah buktinya untuk dicek admin.
        </p>
      </div>

      {order.status === "awaiting_payment" ? (
        <>
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 font-semibold text-ink">
              <StepNumber number={1} />
              Transfer nominal
            </h3>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-ink bg-brand-soft p-4">
              <div>
                <p className="text-sm text-ink-soft">Nominal transfer</p>
                <p className="text-2xl font-bold text-ink tabular-nums">
                  {formatRupiah(amount)}
                </p>
              </div>
              <CopyButton value={String(amount)} label="Salin nominal" />
            </div>
            <TransferInstructions accounts={accounts} />
          </div>

          {canUploadProof ? (
            <div className="space-y-3 border-t border-line pt-5">
              <h3 className="flex items-center gap-2 font-semibold text-ink">
                <StepNumber number={2} />
                Unggah bukti
              </h3>
              <ProofUpload
                orderId={order.id}
                submittedAt={order.payment?.submittedAt ?? null}
              />
            </div>
          ) : null}
        </>
      ) : (
        <PaymentStatus order={order} />
      )}

      {helpUrl ? (
        <CustomerHelpLink href={helpUrl} label="Butuh bantuan? Chat admin" />
      ) : null}
    </section>
  );
}

function StepNumber({ number }: { readonly number: number }) {
  return (
    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-ink font-bold text-xs">
      {number}
    </span>
  );
}

function TransferInstructions({
  accounts,
}: {
  readonly accounts: readonly BankAccount[];
}) {
  if (accounts.length === 0) {
    return (
      <p className="text-sm text-ink-soft">
        Hubungi admin untuk nomor rekening tujuan transfer.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <p className="text-sm text-ink">Pilih salah satu rekening:</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {accounts.map((account) => (
          <li
            key={`${account.bank}-${account.number}`}
            className="space-y-1 rounded-lg border-2 border-line bg-paper px-3 py-2.5 text-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-ink">{account.bank}</p>
              <CopyButton value={account.number} label="Salin" />
            </div>
            <p className="font-mono text-base text-ink">{account.number}</p>
            <p className="text-ink-soft">a.n. {account.holder}</p>
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink-soft">
        Transfer hanya ke rekening di halaman ini.
      </p>
    </div>
  );
}

function PaymentStatus({ order }: { readonly order: OrderView }) {
  if (order.status === "awaiting_verification") {
    return (
      <div className="space-y-1 rounded-lg border-2 border-line bg-paper p-4 text-sm">
        <p className="font-semibold text-ink">
          Bukti pembayaran sudah kami terima.
        </p>
        {order.payment ? (
          <p className="text-ink-soft">
            Dikirim {formatDateTime(order.payment.submittedAt)}. Admin
            memverifikasi biasanya dalam 1×24 jam; tidak perlu transfer lagi.
          </p>
        ) : null}
      </div>
    );
  }
  return <p className="text-sm text-ink">{verifiedMessage(order.status)}</p>;
}

function verifiedMessage(status: OrderView["status"]): string {
  if (status === "completed") return "Undangan selesai dan sudah tayang.";
  if (status === "in_progress") return "Tim sedang menyusun undanganmu.";
  return "Pembayaran sudah diverifikasi. Kirim data undangan ke admin; daftarnya ada di halaman status.";
}

/** One clear instruction at the top: what the customer should do next. */
function NextStep({
  order,
  amount,
}: {
  readonly order: OrderView;
  readonly amount: number;
}) {
  if (order.status === "awaiting_payment") {
    return (
      <section className="nb-card border-brand bg-brand-soft p-4">
        <h2 className="text-lg font-semibold text-ink">
          Transfer {formatRupiah(amount)}, lalu unggah bukti
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          Pembayaran diverifikasi manual oleh admin.
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          Setelah bukti diunggah, admin memverifikasi pembayaran. Undangan
          muncul di akunmu, lalu tim menyusun tampilannya sampai tayang.
        </p>
      </section>
    );
  }
  if (order.status === "awaiting_verification") {
    return (
      <section className="nb-card p-4">
        <h2 className="text-lg font-semibold text-ink">
          Tunggu verifikasi admin
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          Bukti transfer sudah diterima. Undangan akan muncul setelah lunas.
        </p>
      </section>
    );
  }
  const copy = paidStepCopy(order);
  return (
    <section className="nb-card p-4">
      <h2 className="text-lg font-semibold text-ink">{copy.title}</h2>
      <p className="mt-1 text-sm text-ink-soft">{copy.body}</p>
      {order.invitation ? (
        <Link
          href={customerInvitationPath(order.invitation.slug)}
          prefetch
          className={`${BUTTON_CLASSES.primary} mt-3`}
        >
          Lihat status undangan
        </Link>
      ) : null}
    </section>
  );
}

function paidStepCopy(order: OrderView): {
  title: string;
  body: string;
} {
  if (order.status === "completed") {
    return {
      title: "Undangan sudah tayang",
      body: "Buka halaman status untuk melihat link undangan dan jawaban tamu.",
    };
  }
  if (order.status === "in_progress") {
    return {
      title: "Tim sedang menyusun undangan",
      body: "Pantau progresnya dari halaman status undangan.",
    };
  }
  if (order.invitation) {
    return {
      title: "Kirim data undangan ke admin",
      body: "Kirim data mempelai dan acara lewat WhatsApp. Tim kami yang mengisi dan menyusun undanganmu.",
    };
  }
  return {
    title: "Pembayaran terverifikasi",
    body: "Undangan akan segera dibuat oleh tim kami.",
  };
}
