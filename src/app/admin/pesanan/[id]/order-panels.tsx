import Link from "next/link";
import type { OrderView } from "@/application/order/order-repository";
import { Avatar } from "@/components/app/avatar";
import { ORDER_STATUS_LABELS } from "@/components/order/order-status-badge";
import { packagePriceOf } from "@/components/order/order-summary";
import { buttonClass } from "@/components/ui/button-styles";
import { CopyButton } from "@/components/ui/copy-button";
import {
  formatDateTime,
  formatNumber,
  formatRupiah,
} from "@/components/ui/format";
import {
  CheckIcon,
  ExternalIcon,
  FileIcon,
  ImageIcon,
} from "@/components/ui/icons";
import { editorPath, guestListPath } from "@/config/routes";
import type { OrderAddon } from "@/domain/order/order-draft";
import {
  nextOrderStatuses,
  ORDER_STATUSES,
  type OrderStatus,
} from "@/domain/order/order-status";
import { amountDueIdr, isPdfProof } from "@/domain/order/payment";
import { Panel } from "../../admin-ui";

type StepState = "done" | "current" | "todo";

function StepCircle({
  state,
  number,
}: {
  readonly state: StepState;
  readonly number: number;
}) {
  const tone = {
    done: "bg-ink text-white",
    current: "border border-brand bg-brand text-ink",
    todo: "border border-dashed border-ink-soft text-ink-soft",
  }[state];
  return (
    <span
      aria-hidden="true"
      className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold ${tone}`}
    >
      {state === "done" ? <CheckIcon size={15} /> : number}
    </span>
  );
}

/** Menunggu pembayaran → … → Selesai, joined by lines (see the admin mockups). */
export function OrderSteps({ status }: { readonly status: OrderStatus }) {
  const current = ORDER_STATUSES.indexOf(status);
  const finished = nextOrderStatuses(status).length === 0;
  const stateOf = (index: number): StepState => {
    if (index < current || finished) return "done";
    return index === current ? "current" : "todo";
  };
  return (
    <>
      <div className="mb-5 space-y-2 rounded-2xl border border-line bg-surface px-4 py-3 sm:hidden">
        <p className="flex items-baseline justify-between gap-2 text-sm">
          <span className="font-semibold text-ink">
            {finished
              ? "Semua langkah selesai"
              : `Langkah ${current + 1} dari ${ORDER_STATUSES.length}`}
          </span>
          <span className="text-ink-soft">{ORDER_STATUS_LABELS[status]}</span>
        </p>
        <div aria-hidden="true" className="flex gap-1">
          {ORDER_STATUSES.map((step, index) => (
            <span
              key={step}
              className={`h-1.5 flex-1 rounded-full ${stateOf(index) === "done" ? "bg-ink" : stateOf(index) === "current" ? "bg-brand" : "bg-muted"}`}
            />
          ))}
        </div>
      </div>
      <ol
        aria-label="Alur pesanan"
        className="no-scrollbar mb-5 hidden items-center gap-3 overflow-x-auto rounded-2xl border border-line bg-surface px-5 py-4 sm:flex"
      >
        {ORDER_STATUSES.map((step, index) => {
          const state = stateOf(index);
          return (
            <li
              key={step}
              aria-current={index === current ? "step" : undefined}
              className={`flex shrink-0 items-center gap-3 ${index < ORDER_STATUSES.length - 1 ? "flex-1" : ""}`}
            >
              <StepCircle state={state} number={index + 1} />
              <span
                className={`text-[15px] whitespace-nowrap ${state === "todo" ? "text-ink-soft" : "font-medium text-ink"}`}
              >
                {state === "done" ? (
                  <span className="sr-only">Selesai: </span>
                ) : null}
                {ORDER_STATUS_LABELS[step]}
              </span>
              {index < ORDER_STATUSES.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={`h-0.5 min-w-8 flex-1 rounded-full ${state === "done" ? "bg-ink" : "bg-line"}`}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </>
  );
}

function addonLabel(addon: OrderAddon): string {
  return addon.type === "blast_quota"
    ? `Tambah ${formatNumber(addon.blastAmount)} penerima WhatsApp`
    : "Kustomisasi undangan";
}

function quotaText(order: OrderView): string {
  return order.totalBlastQuota > 0
    ? `${formatNumber(order.totalBlastQuota)} tamu`
    : "Sebar manual (1 link umum)";
}

function ProofBox({
  order,
  proofUrl,
}: {
  readonly order: OrderView;
  readonly proofUrl: string | null;
}) {
  if (!order.payment || !proofUrl) {
    return (
      <div className="grid min-h-64 place-items-center rounded-2xl border border-dashed border-line bg-paper p-6 text-center text-sm text-ink-soft">
        {order.uniqueCode
          ? "Customer belum mengunggah bukti transfer."
          : "Pesanan ini dicatat admin; bukti transfer diterima di luar aplikasi."}
      </div>
    );
  }
  const pdf = isPdfProof(order.payment.proofPath);
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line bg-paper p-5 text-center">
      {pdf ? (
        <span className="text-ink">
          <FileIcon />
        </span>
      ) : (
        <a href={proofUrl} target="_blank" rel="noopener noreferrer">
          {/* Signed, short-lived URL from a private bucket: not for next/image. */}
          {/* biome-ignore lint/performance/noImgElement: see above */}
          <img
            src={proofUrl}
            alt="Bukti transfer"
            className="max-h-56 rounded-lg object-contain"
          />
        </a>
      )}
      <div>
        <p className="inline-flex items-center gap-1.5 font-semibold text-ink">
          {pdf ? null : <ImageIcon size={18} />}
          Bukti transfer{pdf ? " (PDF)" : ""}
        </p>
        <p className="text-sm text-ink-soft">
          Dikirim {formatDateTime(order.payment.submittedAt)}
        </p>
      </div>
      <a
        href={proofUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass("secondary", "sm")}
      >
        Buka ukuran penuh
        <ExternalIcon />
      </a>
    </div>
  );
}

/** Proof and what was owed, side by side: everything needed to decide on one screen. */
export function VerifyPanel({
  order,
  proofUrl,
}: {
  readonly order: OrderView;
  readonly proofUrl: string | null;
}) {
  const amount = amountDueIdr(order.totalPriceIdr, order.uniqueCode);
  return (
    <Panel title="Verifikasi pembayaran">
      <div className="grid gap-5 md:grid-cols-2">
        <ProofBox order={order} proofUrl={proofUrl} />
        <div className="space-y-4">
          <div className="rounded-2xl border border-brand/70 bg-brand-soft px-5 py-4">
            <p className="text-sm text-ink-soft">Nominal yang harus masuk</p>
            <p className="text-3xl font-bold tracking-tight text-ink tabular-nums">
              {formatRupiah(amount)}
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
          <dl className="space-y-2.5 text-[15px]">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Paket {order.package.name}</dt>
              <dd className="text-ink tabular-nums">
                {formatRupiah(packagePriceOf(order))}
              </dd>
            </div>
            {order.addons.map((addon) => (
              <div
                key={addonLabel(addon)}
                className="flex justify-between gap-4"
              >
                <dt className="min-w-0 text-ink-soft">
                  {addonLabel(addon)}
                  {/* What was agreed with the customer, so the team builds it. */}
                  {addon.type === "customization" && addon.notes ? (
                    <span className="block text-sm whitespace-pre-line text-ink">
                      {addon.notes}
                    </span>
                  ) : null}
                </dt>
                <dd className="text-ink tabular-nums">
                  {formatRupiah(addon.priceIdr)}
                </dd>
              </div>
            ))}
            {order.uniqueCode ? (
              <div className="flex justify-between gap-4">
                <dt className="text-ink-soft">Kode unik</dt>
                <dd className="text-ink tabular-nums">
                  {formatRupiah(order.uniqueCode)}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4 border-t border-line pt-2.5 font-bold text-ink">
              <dt>Total transfer</dt>
              <dd className="tabular-nums">{formatRupiah(amount)}</dd>
            </div>
            <div className="flex justify-between gap-4 pt-1">
              <dt className="shrink-0 text-ink-soft">Kuota kirim WhatsApp</dt>
              <dd className="text-right text-ink">{quotaText(order)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </Panel>
  );
}

const AFTER_PAID = [
  { title: "Isi data undangan", detail: "Mempelai, acara, RSVP, hadiah" },
  { title: "Kustomisasi", detail: "Template, susunan, warna, lagu" },
  { title: "Daftar tamu", detail: "Tamu dan grup tamu" },
  { title: "Kirim & pengingat", detail: "WhatsApp ke tamu" },
] as const;

/** Before payment: what happens once it is verified. */
export function AfterPaidPanel() {
  return (
    <Panel
      title="Setelah lunas"
      description="Undangan dibuat otomatis begitu pembayaran diverifikasi."
    >
      <ol className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {AFTER_PAID.map((step, index) => (
          <li key={step.title} className="rounded-2xl border border-line p-4">
            <span
              aria-hidden="true"
              className="grid size-8 place-items-center rounded-full border border-dashed border-ink-soft text-sm text-ink-soft"
            >
              {index + 1}
            </span>
            <p className="mt-3 font-semibold text-ink">{step.title}</p>
            <p className="text-sm text-ink-soft">{step.detail}</p>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

export interface InvitationWork {
  readonly id: string;
  readonly slug: string;
  readonly publishedAt: string | null;
  readonly guestCount: number;
  readonly sentCount: number;
}

/** What is still open before the order can be closed. */
export function remainingSteps(work: InvitationWork): string[] {
  return [
    ...(work.publishedAt ? [] : ["publikasi"]),
    ...(work.guestCount > 0 && work.sentCount >= work.guestCount
      ? []
      : ["kirim ke tamu"]),
  ];
}

function WorkItem({
  done,
  title,
  detail,
}: {
  readonly done: boolean;
  readonly title: string;
  readonly detail: string;
}) {
  return (
    <li className="flex items-center gap-3 border-t border-line py-3">
      <span
        className={`grid size-8 shrink-0 place-items-center rounded-full ${done ? "bg-ink text-white" : "border border-dashed border-ink-soft text-ink-soft"}`}
      >
        {done ? (
          <CheckIcon size={15} />
        ) : (
          <span
            aria-hidden="true"
            className="size-2 rounded-full border border-current"
          />
        )}
        <span className="sr-only">{done ? "Selesai: " : "Belum: "}</span>
      </span>
      <div>
        <p className="font-semibold text-ink">{title}</p>
        <p className="text-sm text-ink-soft">{detail}</p>
      </div>
    </li>
  );
}

/** After payment: the team's tools and how far the invitation is. */
export function WorkPanel({ work }: { readonly work: InvitationWork }) {
  const path = `/u/${work.slug}`;
  return (
    <Panel
      title="Pengerjaan undangan"
      actions={
        <div className="flex items-center gap-2">
          <code className="rounded-lg border border-line bg-paper px-2.5 py-1.5 font-mono text-sm text-ink">
            {path}
          </code>
          <CopyButton
            value={path}
            label="Salin"
            copiedLabel="Link disalin"
            className={buttonClass("secondary", "sm")}
          />
        </div>
      }
    >
      <div className="flex flex-wrap gap-2 pb-4">
        <Link
          href={guestListPath(work.id)}
          prefetch
          className={buttonClass("primary")}
        >
          Kelola daftar tamu
        </Link>
        <Link href={editorPath(work.id)} className={buttonClass("secondary")}>
          Buka editor
        </Link>
      </div>
      <ul>
        <WorkItem
          done={work.publishedAt !== null}
          title="Undangan dipublikasikan"
          detail={
            work.publishedAt
              ? `Tayang sejak ${formatDateTime(work.publishedAt)}`
              : "Masih draft"
          }
        />
        <WorkItem
          done={work.guestCount > 0}
          title="Daftar tamu terisi"
          detail={
            work.guestCount > 0
              ? `${formatNumber(work.guestCount)} tamu`
              : "Belum ada tamu"
          }
        />
        <WorkItem
          done={work.guestCount > 0 && work.sentCount >= work.guestCount}
          title="Tamu dikirimi undangan"
          detail={`${formatNumber(work.sentCount)} dari ${formatNumber(work.guestCount)} terkirim`}
        />
      </ul>
    </Panel>
  );
}

/** After payment, one line: paid amount, when, the quota, and the proof. */
export function PaidRow({
  order,
  proofUrl,
}: {
  readonly order: OrderView;
  readonly proofUrl: string | null;
}) {
  const amount = amountDueIdr(order.totalPriceIdr, order.uniqueCode);
  return (
    <section className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-line bg-surface px-5 py-4">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-status-ok-pale px-2.5 py-0.5 text-sm font-medium text-success">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
        Lunas
      </span>
      <div className="min-w-0 flex-1 text-[15px]">
        <p className="text-ink">
          <strong className="font-bold tabular-nums">
            {formatRupiah(amount)}
          </strong>
          <span className="text-ink-soft">
            {" "}
            · {formatRupiah(order.totalPriceIdr)}
            {order.uniqueCode ? ` + kode unik ${order.uniqueCode}` : ""}
            {order.addons.length > 0
              ? ` · ${order.addons.map(addonLabel).join(", ")}`
              : ""}
          </span>
        </p>
        <p className="text-sm text-ink-soft">
          {order.verifiedAt
            ? `Diverifikasi ${formatDateTime(order.verifiedAt)} · `
            : ""}
          WhatsApp: {quotaText(order).toLowerCase()}
        </p>
      </div>
      {proofUrl ? (
        <a
          href={proofUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass("secondary")}
        >
          Lihat bukti
        </a>
      ) : null}
    </section>
  );
}

export function CustomerPanel({ order }: { readonly order: OrderView }) {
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
          <p className="font-semibold text-ink">{name}</p>
          <a
            href={`mailto:${order.customer.email}`}
            className="block truncate text-sm text-ink-soft underline-offset-4 hover:underline"
          >
            {order.customer.email}
          </a>
        </div>
      </div>
      <ol className="mt-4 space-y-2.5 border-t border-line pt-4">
        {events.map((event) => (
          <li key={event.label} className="flex items-center gap-3 text-[15px]">
            <span
              aria-hidden="true"
              className={`size-2.5 shrink-0 rounded-full border border-ink ${event.at ? "bg-ink" : "bg-surface"}`}
            />
            <span className="flex-1 text-ink">{event.label}</span>
            <span className="text-right text-ink-soft">
              {event.at ? formatDateTime(event.at) : "Belum"}
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
