import { guestStatusOf } from "@/application/guest/guest-repository";
import { STATUS_LABELS } from "@/components/sending/guest-status";
import { formatDateTime } from "@/components/ui/format";
import { requireProfile } from "@/composition/auth";
import { getGuestService } from "@/composition/guests";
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

/**
 * "Ekspor": every guest (or one group's, `?grup=`) as a CSV that opens in Excel, with the
 * same columns as the import plus where each guest stands.
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/dashboard/undangan/[id]/tamu/ekspor">,
) {
  const [actor, { id }] = await Promise.all([requireProfile(), params]);
  const service = await getGuestService("render");
  const guests = await service.exportGuests(actor, id);
  if (!guests) {
    return new Response("Undangan tidak ditemukan.", { status: 404 });
  }
  const group = new URL(request.url).searchParams.get("grup");
  const rows = guests
    .filter((guest) => !group || guest.groupName === group)
    .map((guest) => [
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
    ]);
  const csv = [HEADER, ...rows]
    .map((row) => row.map(cell).join(","))
    .join("\r\n");
  const name = group ? `tamu-${group}` : "tamu";
  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name.replace(/[^\w-]+/g, "-")}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
