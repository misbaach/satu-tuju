"use client";

import {
  type GuestView,
  guestStatusOf,
} from "@/application/guest/guest-repository";
import {
  STATUS_CLASSES,
  STATUS_LABELS,
} from "@/components/sending/guest-status";
import { CopyIconButton } from "@/components/ui/copy-text-button";
import { formatDateTime, formatPhoneNumber } from "@/components/ui/format";
import { GUEST_CATEGORY_LABELS } from "@/domain/guest/guest-rules";
import type { RowProps } from "./guest-book-types";

function CategoryMark({ guest }: { readonly guest: GuestView }) {
  if (guest.category === "regular") return null;
  return (
    <span
      title={GUEST_CATEGORY_LABELS[guest.category]}
      className="ml-1.5 rounded-full border border-ink bg-gold-soft px-1.5 py-0.5 text-[11px] font-bold text-ink"
    >
      {GUEST_CATEGORY_LABELS[guest.category]}
    </span>
  );
}

function StatusBadge({ guest }: { readonly guest: GuestView }) {
  const status = guestStatusOf(guest);
  return (
    <span
      className={`inline-block rounded-full border border-ink px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${STATUS_CLASSES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

function Tick({
  guest,
  checked,
  onCheck,
}: Omit<RowProps, "message" | "onOpen">) {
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
      className="inline-flex min-h-11 items-center text-left font-semibold text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
    >
      {guest.name}
    </button>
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
  const { guest, message } = props;
  const details = [
    guest.sortCode ? `No. ${guest.sortCode}` : null,
    guest.groupName,
    guest.phoneNumber ? formatPhoneNumber(guest.phoneNumber) : null,
    attendance(guest),
  ].filter(Boolean);
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <span className="pt-0.5">
        <Tick {...props} />
      </span>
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
      <CopyIconButton
        text={message}
        label={`Salin teks undangan untuk ${guest.name}`}
      />
    </li>
  );
}

/** Larger screens: one table row per guest. */
function GuestRow(props: RowProps) {
  const { guest, message } = props;
  return (
    <tr className="border-t border-ink/15 align-top hover:bg-paper/70">
      <td className="px-3 py-2.5">
        <Tick {...props} />
      </td>
      <td className="px-3 py-2">
        <CopyIconButton
          text={message}
          label={`Salin teks undangan untuk ${guest.name}`}
        />
      </td>
      <td className="px-3 py-2.5 text-ink-soft">{guest.sortCode ?? "-"}</td>
      <td className="px-3 py-2.5">
        <NameButton guest={guest} onOpen={props.onOpen} />
      </td>
      <td className="px-3 py-2.5">{guest.groupName ?? "-"}</td>
      <td className="px-3 py-2.5 whitespace-nowrap">
        {guest.phoneNumber ? formatPhoneNumber(guest.phoneNumber) : "-"}
      </td>
      <td className="px-3 py-2.5">
        <StatusBadge guest={guest} />
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap">
        {GUEST_CATEGORY_LABELS[guest.category]}
      </td>
      <td className="px-3 py-2.5">
        {guest.rsvp?.events.length ? guest.rsvp.events.join(", ") : "-"}
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap text-ink-soft">
        {formatDateTime(guest.createdAt)}
      </td>
    </tr>
  );
}

const COLUMNS = [
  "Akses",
  "No. Undangan",
  "Nama",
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
};

function GuestTable({ guests, allChosen, onSelectAll, rowProps }: RowsProps) {
  return (
    <div className="nb-card overflow-x-auto">
      <table className="w-full min-w-[960px] text-left text-sm text-ink">
        <caption className="sr-only">Daftar tamu</caption>
        <thead className="bg-paper">
          <tr>
            <th scope="col" className="px-3 py-2.5">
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
                className="px-3 py-2.5 font-semibold whitespace-nowrap"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {guests.map((guest) => (
            <GuestRow key={guest.id} {...rowProps(guest)} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GuestCards({ guests, allChosen, onSelectAll, rowProps }: RowsProps) {
  return (
    <div className="space-y-2">
      <label className="flex min-h-11 items-center justify-end gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={allChosen}
          onChange={(event) => onSelectAll(event.target.checked)}
          className="size-5 accent-ink"
        />
        Pilih semua
      </label>
      <ul className="nb-card divide-y divide-ink/15">
        {guests.map((guest) => (
          <GuestCard key={guest.id} {...rowProps(guest)} />
        ))}
      </ul>
    </div>
  );
}

/** Cards or the table, following the chosen view; null follows the screen. */
export function GuestRows({
  view,
  ...rows
}: RowsProps & { readonly view: "table" | "cards" | null }) {
  if (view === null) {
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
  return view === "table" ? <GuestTable {...rows} /> : <GuestCards {...rows} />;
}
