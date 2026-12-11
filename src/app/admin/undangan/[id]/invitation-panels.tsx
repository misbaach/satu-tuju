import Link from "next/link";
import type { ProductionView } from "@/application/invitation/invitation-production-service";
import { formatNumber } from "@/components/ui/format";
import {
  adminOrderPath,
  guestListPath,
  messageSchedulePath,
  sharePath,
} from "@/config/routes";

const CARD = "rounded-2xl border border-line bg-surface p-5";

function Row({
  label,
  children,
}: {
  readonly label: string;
  readonly children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-[15px]">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium text-ink">
        {children}
      </dd>
    </div>
  );
}

export function CustomerPanel({
  invitation,
}: {
  readonly invitation: ProductionView;
}) {
  const { order } = invitation;
  return (
    <section className={CARD}>
      <h2 className="mb-2 text-lg font-bold text-ink">Pelanggan</h2>
      <dl>
        <Row label="Nama">{order.customer.fullName || "—"}</Row>
        <Row label="Email">{order.customer.email}</Row>
        <Row label="Pesanan">
          <Link
            href={adminOrderPath(order.id)}
            className="font-mono text-sm underline underline-offset-4"
          >
            #{order.id.slice(0, 8)}
          </Link>
        </Row>
      </dl>
    </section>
  );
}

/** Steps 3 and 4 at a glance, and the customer's raw list still to be entered. */
export function GuestsPanel({
  invitation,
  guestCount,
  groupCount,
  sendsPerGuest,
}: {
  readonly invitation: ProductionView;
  readonly guestCount: number;
  readonly groupCount: number;
  /** Medium and Pro: the team sends each guest a personal link. */
  readonly sendsPerGuest: boolean;
}) {
  const pending =
    guestCount === 0
      ? (invitation.brief?.guestList.split("\n").filter((line) => line.trim())
          .length ?? 0)
      : 0;
  return (
    <section className={CARD}>
      <h2 className="text-lg font-bold text-ink">Tamu & pengiriman</h2>
      <p className="mb-2 text-sm text-ink-soft">Diatur di langkah 3 dan 4</p>
      <dl>
        <Row label="Daftar tamu">
          <Link
            href={guestListPath(invitation.id)}
            className="hover:underline hover:underline-offset-4"
          >
            {formatNumber(guestCount)} tamu · {formatNumber(groupCount)} grup
          </Link>
        </Row>
        <Row label="Kirim undangan">
          <Link
            href={
              sendsPerGuest
                ? sharePath(invitation.id)
                : messageSchedulePath(invitation.id)
            }
            className="hover:underline hover:underline-offset-4"
          >
            {sendsPerGuest ? "WhatsApp per tamu" : "Dikirim customer"}
          </Link>
        </Row>
      </dl>
      {pending > 0 ? (
        <p className="mt-3 rounded-xl bg-brand-soft/70 px-3 py-2 text-sm text-brand-ink">
          Customer mengirim {formatNumber(pending)} baris nama tamu.{" "}
          <Link
            href={guestListPath(invitation.id)}
            className="font-semibold underline underline-offset-4"
          >
            Masukkan di daftar tamu
          </Link>
        </p>
      ) : null}
    </section>
  );
}
