import {
  type GuestView,
  guestStatusOf,
} from "@/application/guest/guest-repository";
import { STATUS_LABELS } from "@/components/sending/guest-status";
import { formatDateTime } from "@/components/ui/format";
import { GUEST_CATEGORY_LABELS } from "@/domain/guest/guest-rules";

const HEADER = [
  "Nomor urut",
  "Nama",
  "Deskripsi",
  "Kategori",
  "Email",
  "Whatsapp Number",
  "Grup",
  "Status",
  "Jumlah",
  "Acara",
  "Ditambahkan",
];

/** Quoted when needed; a leading =, +, - or @ is defused so Excel never runs it as a formula. */
function cell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return /[",;\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

function rowOf(guest: GuestView): string[] {
  return [
    guest.sortCode ?? "",
    guest.name,
    guest.description ?? "",
    GUEST_CATEGORY_LABELS[guest.category],
    guest.email ?? "",
    guest.phoneNumber ?? "",
    guest.groupName ?? "",
    STATUS_LABELS[guestStatusOf(guest)],
    guest.rsvp?.status === "attending" ? String(guest.rsvp.pax ?? 1) : "",
    guest.rsvp?.events.join(", ") ?? "",
    formatDateTime(guest.createdAt),
  ];
}

/**
 * The guest list as CSV: the import's columns plus where each guest stands. With `group`,
 * only that group's guests.
 */
export function guestsCsv(
  guests: readonly GuestView[],
  group: string | null,
): string {
  const rows = guests
    .filter((guest) => !group || guest.groupName === group)
    .map(rowOf);
  return [HEADER, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
}
