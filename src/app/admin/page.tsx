import type { Metadata } from "next";
import Link from "next/link";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { formatMonthYear, formatNumber } from "@/components/ui/format";
import { ArrowRightIcon } from "@/components/ui/icons";
import { requireAdmin } from "@/composition/auth";
import { getOrderService } from "@/composition/orders";
import { ROUTES } from "@/config/routes";
import { ORDER_STATUSES } from "@/domain/order/order-status";
import { AdminPageHeader } from "./admin-ui";
import {
  OverviewMetrics,
  OverviewProductionPanel,
  OverviewQueues,
  OverviewShortcuts,
  OverviewStatusPanel,
} from "./overview-sections";

export const metadata: Metadata = { title: "Ringkasan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

const QUEUE_SIZE = 6;
const QUEUE_STATUSES = ["awaiting_verification", "paid"] as const;

export default function AdminHomePage() {
  return <Overview />;
}

async function Overview() {
  const admin = await requireAdmin();
  const service = await getOrderService("render");
  const [overview, queuePage, recent] = await Promise.all([
    service.overview(admin),
    service.listOrders(admin, { statuses: QUEUE_STATUSES, page: 1 }),
    service.listOrders(admin, { page: 1 }),
  ]);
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
        description={`Kondisi usaha bulan ${formatMonthYear(new Date())}.`}
        actions={
          counts.awaiting_verification > 0 ? (
            <Link href={verifyHref} className={BUTTON_CLASSES.primary}>
              Cek {formatNumber(counts.awaiting_verification)} bukti transfer
              <ArrowRightIcon />
            </Link>
          ) : null
        }
      />

      <OverviewMetrics overview={overview} counts={counts} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <OverviewQueues
          queue={queue}
          pendingTotal={queuePage.total}
          recentOrders={recent.orders}
          verifyHref={verifyHref}
        />
        <div className="space-y-5">
          <OverviewStatusPanel counts={counts} totalOrders={totalOrders} />
          <OverviewProductionPanel work={work} />
          <OverviewShortcuts />
        </div>
      </div>
    </>
  );
}
