import { cacheLife, cacheTag } from "next/cache";
import { formatNumber } from "@/components/ui/format";
import { getProfileInPrivateCache } from "@/composition/auth";
import { getOrderService } from "@/composition/orders";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { isAdmin } from "@/domain/account/profile";

/** Transfers waiting to be checked; cached per session like the admin pages. */
async function countWaiting(): Promise<number> {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const admin = await getProfileInPrivateCache();
  if (!admin || !isAdmin(admin)) return 0;
  const service = await getOrderService("prefetch");
  const counts = await service.countOrdersByStatus(admin);
  return counts.awaiting_verification;
}

/** The dark count next to "Pesanan": proofs the admin still has to check. */
export async function OrdersBadge() {
  const count = await countWaiting();
  if (count === 0) return null;
  return (
    <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-ink px-1.5 py-0.5 text-xs font-bold text-white tabular-nums">
      {formatNumber(count)}
      <span className="sr-only"> bukti transfer menunggu dicek</span>
    </span>
  );
}
