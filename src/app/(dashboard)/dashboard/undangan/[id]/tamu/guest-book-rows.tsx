"use client";

import type { ReactNode } from "react";
import {
  type GuestView,
  guestStatusOf,
} from "@/application/guest/guest-repository";
import {
  STATUS_CLASSES,
  STATUS_LABELS,
} from "@/components/sending/guest-status";
import { buttonClass } from "@/components/ui/button-styles";
import { CopyButton } from "@/components/ui/copy-button";
import { formatDateTime, formatPhoneNumber } from "@/components/ui/format";
import { GUEST_CATEGORY_LABELS } from "@/domain/guest/guest-rules";
import type { RowProps } from "./guest-book-types";

function CategoryMark({ guest }: { readonly guest: GuestView }) {
  if (guest.category === "regular") return null;
  return (
    <span
      title={GUEST_CATEGORY_LABELS[guest.category]}
      className="ml-1.5 rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-[#7a5200]"
    >
      {GUEST_CATEGORY_LABELS[guest.category]}
    </span>
  );
}

function StatusBadge({ guest }: { readonly guest: GuestView }) {
  const status = guestStatusOf(guest);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-medium whitespace-nowrap ${STATUS_CLASSES[status]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {STATUS_LABELS[status]}
    </span>
  );
}

function Tick({
  guest,
  checked,
  onCheck,
}: Omit<RowProps, "message" | "link" | "onOpen">) {
  return (
    <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onCheck(event.target.checked)}
        className="size-5 shrink-0 accent-ink"
      />
      <span className="sr-only">Pilih {guest.name}</span>
    </label>
  );
}

function NameButton({ guest, onOpen }: Pick<RowProps, "guest" | "onOpen">) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="inline-flex min-h-11 items-center text-left font-semibold text-ink hover:underline hover:underline-offset-4"
    >
      {guest.name}
    </button>
  );
}

/** "Salin link": the link this guest receives (personal, or the shared one with the name). */
function CopyLink({ guest, link }: Pick<RowProps, "guest" | "link">) {
  if (!link) return <span className="text-ink-soft">—</span>;
  return (
    <CopyButton
      value={link}
      label="Salin link"
      copiedLabel={`Link untuk ${guest.name} disalin`}
      className={`${buttonClass("secondary", "sm")} min-w-24`}
    />
  );
}

function attendance(guest: GuestView): string {
  if (guest.rsvp?.status !== "attending") return "";
  const pax = `${guest.rsvp.pax ?? 1} orang`;
  return guest.rsvp.events.length
    ? `${pax} · ${guest.rsvp.events.join(", ")}`
    : pax;
}

/** Phones: one card per guest. */
function GuestCard(props: RowProps) {
  const { guest } = props;
  const details = [
    guest.sortCode ? `No. ${guest.sortCode}` : null,
    guest.groupName,
    guest.phoneNumber ? formatPhoneNumber(guest.phoneNumber) : null,
    attendance(guest),
  ].filter(Boolean);
  return (
    <li className="flex items-start gap-2 px-3 py-3">
      <Tick {...props} />
      <div className="min-w-0 flex-1 space-y-1">
        <p>
          <NameButton guest={guest} onOpen={props.onOpen} />
          <CategoryMark guest={guest} />
        </p>
        {details.length > 0 ? (
          <p className="text-sm text-ink-soft">{details.join(" · ")}</p>
        ) : null}
        <StatusBadge guest={guest} />
      </div>
      <CopyLink guest={guest} link={props.link} />
    </li>
  );
}

const CELL = "px-3 py-3";
const MUTED = "text-ink-soft";

/** Larger screens: one table row per guest. */
function GuestRow(props: RowProps) {
  const { guest } = props;
  return (
    <tr className="border-t border-line align-middle hover:bg-paper/70">
      <td className="py-1.5 pr-1 pl-3">
        <Tick {...props} />
      </td>
      <td className={CELL}>
        <NameButton guest={guest} onOpen={props.onOpen} />
      </td>
      <td className={`${CELL} ${MUTED}`}>{guest.sortCode ?? "—"}</td>
      <td className={guest.groupName ? CELL : `${CELL} ${MUTED}`}>
        {guest.groupName ?? "—"}
      </td>
      <td
        className={`${CELL} whitespace-nowrap ${guest.phoneNumber ? "" : MUTED}`}
      >
        {guest.phoneNumber ? formatPhoneNumber(guest.phoneNumber) : "—"}
      </td>
      <td className={CELL}>
        <StatusBadge guest={guest} />
      </td>
      <td className={`${CELL} whitespace-nowrap`}>
        {GUEST_CATEGORY_LABELS[guest.category]}
      </td>
      <td className={guest.rsvp?.events.length ? CELL : `${CELL} ${MUTED}`}>
        {guest.rsvp?.events.length ? guest.rsvp.events.join(", ") : "—"}
      </td>
      <td className={`${CELL} whitespace-nowrap ${MUTED}`}>
        {formatDateTime(guest.createdAt)}
      </td>
      <td className="py-2 pr-4 pl-3 text-right">
        <CopyLink guest={guest} link={props.link} />
      </td>
    </tr>
  );
}

const COLUMNS = [
  "Nama",
  "No. undangan",
  "Grup",
  "WhatsApp",
  "Status",
  "Kategori",
  "Acara",
  "Ditambahkan",
];

type RowsProps = {
  readonly guests: readonly GuestView[];
  readonly allChosen: boolean;
  readonly onSelectAll: (checked: boolean) => void;
  readonly rowProps: (guest: GuestView) => RowProps;
  readonly footer?: ReactNode;
};

function Footer({ children }: { readonly children?: ReactNode }) {
  return children ? (
    <div className="border-t border-line px-5 py-4 text-sm text-ink-soft">
      {children}
    </div>
  ) : null;
}

function GuestTable({
  guests,
  allChosen,
  onSelectAll,
  rowProps,
  footer,
}: RowsProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-left text-[15px] text-ink">
          <caption className="sr-only">Daftar tamu</caption>
          <thead className="bg-paper/60 text-xs tracking-wider text-ink-soft uppercase">
            <tr>
              <th scope="col" className="py-1.5 pr-1 pl-3">
                <label className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center">
                  <input
                    type="checkbox"
                    checked={allChosen}
                    onChange={(event) => onSelectAll(event.target.checked)}
                    aria-label="Pilih semua tamu di halaman ini"
                    className="size-5 accent-ink"
                  />
                </label>
              </th>
              {COLUMNS.map((label) => (
                <th
                  key={label}
                  scope="col"
                  className="px-3 py-3 font-semibold whitespace-nowrap"
                >
                  {label}
                </th>
              ))}
              <th
                scope="col"
                className="py-3 pr-4 pl-3 text-right font-semibold"
              >
                Aksi
              </th>
            </tr>
          </thead>
          <tbody>
            {guests.map((guest) => (
              <GuestRow key={guest.id} {...rowProps(guest)} />
            ))}
          </tbody>
        </table>
      </div>
      <Footer>{footer}</Footer>
    </div>
  );
}

function GuestCards({
  guests,
  allChosen,
  onSelectAll,
  rowProps,
  footer,
}: RowsProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <label className="flex min-h-11 items-center gap-2 border-b border-line px-4 text-sm text-ink">
        <input
          type="checkbox"
          checked={allChosen}
          onChange={(event) => onSelectAll(event.target.checked)}
          className="size-5 accent-ink"
        />
        Pilih semua
      </label>
      <ul className="divide-y divide-line">
        {guests.map((guest) => (
          <GuestCard key={guest.id} {...rowProps(guest)} />
        ))}
      </ul>
      <Footer>{footer}</Footer>
    </div>
  );
}

/** Cards on phones, the table from md up. */
export function GuestRows(rows: RowsProps) {
  return (
    <>
      <div className="md:hidden">
        <GuestCards {...rows} />
      </div>
      <div className="hidden md:block">
        <GuestTable {...rows} />
      </div>
    </>
  );
}
