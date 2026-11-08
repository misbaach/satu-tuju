import Link from "next/link";
import type { ProductionView } from "@/application/invitation/invitation-production-service";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { formatDateTime, formatNumber } from "@/components/ui/format";
import { ProductionStatusBadge } from "@/components/workspace/production-status-badge";
import {
  editorPath,
  guestGroupsPath,
  guestListPath,
  messageSchedulePath,
  messageTemplatesPath,
  sharePath,
} from "@/config/routes";
import { Panel } from "../../admin-ui";
import { TeamActionButton } from "./team-actions";

export function GuestListPanel({
  invitation,
  guestCount,
}: {
  readonly invitation: ProductionView;
  readonly guestCount: number;
}) {
  const lines =
    invitation.brief?.guestList.split("\n").filter((line) => line.trim())
      .length ?? 0;
  return (
    <Panel
      title="Daftar tamu"
      actions={
        <Link
          href={guestListPath(invitation.id)}
          className="text-sm text-ink underline underline-offset-4"
        >
          Rapikan data tamu
        </Link>
      }
    >
      {guestCount > 0 ? (
        <div className="space-y-2">
          <p className="text-sm text-ink">
            <strong>{formatNumber(guestCount)} tamu</strong> sudah masuk. Cek
            nama, nomor WhatsApp, dan grupnya sebelum dikirimi undangan.
          </p>
          <Link
            href={guestListPath(invitation.id)}
            className={BUTTON_CLASSES.secondary}
          >
            Buka daftar tamu
          </Link>
        </div>
      ) : lines > 0 ? (
        <div className="space-y-3">
          <textarea
            readOnly
            aria-label="Daftar tamu dari customer"
            value={invitation.brief?.guestList}
            rows={Math.min(lines, 8)}
            className="block w-full rounded-lg border-2 border-line bg-paper px-3 py-2 font-mono text-sm text-ink"
          />
          <Link
            href={guestListPath(invitation.id)}
            className={BUTTON_CLASSES.secondary}
          >
            Masukkan {formatNumber(lines)} baris lewat daftar tamu
          </Link>
        </div>
      ) : (
        <p className="text-sm text-ink-soft">
          Belum ada tamu. Tambahkan dari halaman Kelola daftar tamu.
        </p>
      )}
    </Panel>
  );
}

/** The team's guest and sending pages for this invitation, one click away. */
export function ShortcutsPanel({
  invitationId,
  guestCount,
  groupCount,
}: {
  readonly invitationId: string;
  readonly guestCount: number;
  readonly groupCount: number;
}) {
  const links = [
    {
      href: guestListPath(invitationId),
      label: "Daftar tamu",
      detail: `${formatNumber(guestCount)} tamu`,
    },
    {
      href: guestGroupsPath(invitationId),
      label: "Grup tamu",
      detail: `${formatNumber(groupCount)} grup`,
    },
    {
      href: sharePath(invitationId),
      label: "Kirim undangan",
      detail: "WhatsApp per tamu",
    },
    {
      href: messageSchedulePath(invitationId),
      label: "Reminder & terima kasih",
      detail: "Jadwal pesan",
    },
    {
      href: messageTemplatesPath(invitationId),
      label: "Template pesan",
      detail: "Undangan, reminder, terima kasih",
    },
  ];
  return (
    <Panel title="Tamu & pengiriman">
      <ul className="-my-1 divide-y divide-line">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="flex min-h-12 items-center justify-between gap-3 py-1 text-sm hover:underline"
            >
              <span className="font-semibold text-ink">{link.label}</span>
              <span className="text-right text-ink-soft">{link.detail}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function WorkPanel({
  invitation,
}: {
  readonly invitation: ProductionView;
}) {
  const { status } = invitation;
  if (status === "approved") {
    return (
      <Panel title="Pengerjaan">
        <div className="space-y-3">
          <ProductionStatusBadge status={status} />
          <p className="text-sm text-ink-soft">
            Dipublikasikan{" "}
            {invitation.publishedAt
              ? formatDateTime(invitation.publishedAt)
              : invitation.approvedAt
                ? formatDateTime(invitation.approvedAt)
                : ""}
            . Perubahan berikutnya langsung tayang dari editor.
          </p>
          {invitation.activeUntil ? (
            <p className="text-sm text-ink-soft">
              Masa aktif sampai{" "}
              <strong className="text-ink">
                {formatDateTime(invitation.activeUntil)}
              </strong>
              .
            </p>
          ) : null}
          <Link
            href={guestListPath(invitation.id)}
            className={`${BUTTON_CLASSES.primary} w-full`}
          >
            Kelola daftar tamu
          </Link>
        </div>
      </Panel>
    );
  }
  return (
    <Panel title="Pengerjaan">
      <div className="space-y-4">
        <ProductionStatusBadge status={status} />
        <ol className="space-y-3">
          <li>
            <TeamActionButton
              action="applyBrief"
              invitationId={invitation.id}
              label="1. Isi otomatis dari data"
              pendingLabel="Mengisi…"
              hint="Mengisi sampul, mempelai, acara, hitung mundur, cerita, hadiah, dan galeri di draf."
            />
          </li>
          <li>
            <Link
              href={editorPath(invitation.id)}
              className={`${BUTTON_CLASSES.secondary} w-full`}
            >
              2. Rapikan & publikasikan di editor
            </Link>
          </li>
          <li>
            <Link
              href={guestListPath(invitation.id)}
              className={`${BUTTON_CLASSES.primary} w-full`}
            >
              3. Kelola daftar tamu
            </Link>
          </li>
        </ol>
      </div>
    </Panel>
  );
}
