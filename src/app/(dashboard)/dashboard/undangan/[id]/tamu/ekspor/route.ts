import { requireProfile } from "@/composition/auth";
import { getGuestService } from "@/composition/guests";
import { guestsCsv } from "./guest-csv";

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
  const csv = guestsCsv(guests, group);
  const name = group ? `tamu-${group}` : "tamu";
  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name.replace(/[^\w-]+/g, "-")}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
