import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { formatMonthYear, formatNumber } from "@/components/ui/format";
import { ArrowRightIcon } from "@/components/ui/icons";
import { getProfileInPrivateCache, requireAdmin } from "@/composition/auth";
import { getOrderService } from "@/composition/orders";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { ROUTES } from "@/config/routes";
import { isAdmin } from "@/domain/account/profile";
import { ORDER_STATUSES } from "@/domain/order/order-status";
import { AdminPageHeader } from "./admin-ui";
import {
  OverviewMetrics,
  OverviewProductionPanel,
  OverviewQueue,
  OverviewStatusPanel,
} from "./overview-sections";

export const metadata: Metadata = { title: "Ringkasan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

const QUEUE_SIZE = 8;
const QUEUE_STATUSES = ["awaiting_verification", "paid"] as const;

export default function AdminHomePage() {
  return <Overview />;
}

/**
 * Cached per session ("use cache: private") so the sidebar link can load it before the
 * click; at most 30 seconds old, and cleared by any save. Null when the session is not an
 * admin's (the page then redirects).
 */
async function loadOverview() {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const admin = await getProfileInPrivateCache();
  if (!admin || !isAdmin(admin)) return null;
  const service = await getOrderService("prefetch");
  const [overview, queuePage] = await Promise.all([
    service.overview(admin),
    service.listOrders(admin, { statuses: QUEUE_STATUSES, page: 1 }),
  ]);
  // "This month" is read here, inside the cache: outside it, the prefetch would see a
  // changing clock and could not prepare the page ahead of the click.
  return { overview, queuePage, month: formatMonthYear(new Date()) };
}

async function Overview() {
  const data = await loadOverview();
  if (!data) {
    await requireAdmin();
    return null;
  }
  const { overview, queuePage, month } = data;
  const counts = overview.orderCounts;
  const work = overview.productionCounts;
  const queue = [...queuePage.orders]
    .sort((a, b) => {
      const rank = (status: string) =>
        status === "awaiting_verification" ? 0 : 1;
      return (
        rank(a.status) - rank(b.status) ||
        b.createdAt.localeCompare(a.createdAt)
      );
    })
    .slice(0, QUEUE_SIZE);
  const totalOrders = ORDER_STATUSES.reduce((sum, s) => sum + counts[s], 0);
  const verifyHref = `${ROUTES.adminOrders}?status=awaiting_verification`;

  return (
    <>
      <AdminPageHeader
        title="Ringkasan"
        description={`Kondisi usaha ${month}`}
        actions={
          counts.awaiting_verification > 0 ? (
            <Link href={verifyHref} className={BUTTON_CLASSES.primary}>
              Verifikasi {formatNumber(counts.awaiting_verification)} bukti
              transfer
              <ArrowRightIcon />
            </Link>
          ) : null
        }
      />

      <OverviewMetrics overview={overview} counts={counts} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
        <OverviewQueue
          queue={queue}
          pendingTotal={queuePage.total}
          verifyHref={verifyHref}
        />
        <div className="space-y-5">
          <OverviewStatusPanel counts={counts} totalOrders={totalOrders} />
          <OverviewProductionPanel work={work} />
        </div>
      </div>
    </>
  );
}
