import type { NextRequest } from "next/server";
import { requireAdmin } from "@/composition/auth";
import { getOrderProofService } from "@/composition/order-proof";
import { getOrderService } from "@/composition/orders";

/**
 * The order's transfer proof: signs a short-lived link to the private bucket only when
 * the image is asked for, so the order page itself never waits on it.
 */
export async function GET(
  _request: NextRequest,
  context: RouteContext<"/admin/pesanan/[id]/bukti">,
): Promise<Response> {
  const admin = await requireAdmin();
  const { id } = await context.params;
  const [orders, proofs] = await Promise.all([
    getOrderService("render"),
    getOrderProofService("render"),
  ]);
  const order = await orders.getOrder(admin, id);
  const url = order ? await proofs.proofViewUrl(admin, order) : null;
  if (!url) {
    return new Response("Bukti transfer tidak ditemukan.", { status: 404 });
  }
  // The signed link expires; never let a browser or proxy keep the redirect.
  return new Response(null, {
    status: 302,
    headers: { location: url, "cache-control": "private, no-store" },
  });
}
