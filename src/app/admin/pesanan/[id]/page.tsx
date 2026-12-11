import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { OrderView } from "@/application/order/order-repository";
import { IntentLink } from "@/components/app/intent-link";
import { OrderStatusBadge } from "@/components/order/order-status-badge";
import { BUTTON_CLASSES, buttonClass } from "@/components/ui/button-styles";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { formatDateTime, formatRupiah } from "@/components/ui/format";
import { ArrowRightIcon } from "@/components/ui/icons";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import { getProfileInPrivateCache, requireAdmin } from "@/composition/auth";
import { getGuestService } from "@/composition/guests";
import { getOrderService } from "@/composition/orders";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { getProductionService } from "@/composition/production";
import { adminOrderPath, adminOrderProofPath, ROUTES } from "@/config/routes";
import { isAdmin, type Profile } from "@/domain/account/profile";
import { amountDueIdr } from "@/domain/order/payment";
import { AdminPageHeader, Panel } from "../../admin-ui";
import { changeOrderStatusAction } from "../actions";
import { MusicForm } from "./music-form";
import {
  AfterPaidPanel,
  CustomerPanel,
  type InvitationWork,
  OrderSteps,
  PaidRow,
  remainingSteps,
  VerifyPanel,
  WorkPanel,
} from "./order-panels";
import { VerifyActions } from "./verify-actions";

export const metadata: Metadata = { title: "Detail Pesanan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

/** What the admin is expected to do while the order is in this status. */
const HINTS = {
  awaiting_payment:
    "Menunggu transfer. Kalau bukti dikirim lewat WhatsApp, cocokkan nominal dengan mutasi rekening lalu verifikasi.",
  awaiting_verification:
    "Cocokkan nominal (termasuk kode unik) di mutasi rekening dengan bukti. Setelah diverifikasi, undangan otomatis dibuat.",
  paid: "Undangan sudah dibuat. Mulai proses saat tim mulai mengerjakannya.",
  in_progress:
    "Tandai selesai setelah undangan dipublikasikan dan tamu dikirimi.",
  completed: "Pesanan selesai. Tidak ada tindakan lagi.",
} as const;

function StatusForm({
  orderId,
  status,
  children,
}: {
  readonly orderId: string;
  readonly status: string;
  readonly children: React.ReactNode;
}) {
  return (
    <form action={changeOrderStatusAction}>
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="status" value={status} />
      {children}
    </form>
  );
}

function ActionBody({
  order,
  work,
}: {
  readonly order: OrderView;
  readonly work: InvitationWork | null;
}) {
  switch (order.status) {
    case "awaiting_payment":
    case "awaiting_verification":
      return (
        <VerifyActions
          orderId={order.id}
          amountText={formatRupiah(
            amountDueIdr(order.totalPriceIdr, order.uniqueCode),
          )}
          canReject={order.status === "awaiting_verification"}
        />
      );
    case "paid":
      return (
        <StatusForm orderId={order.id} status="in_progress">
          <ConfirmSubmitButton
            title="Mulai proses undangan?"
            description="Status berubah menjadi diproses. Tim mengisi data undangan dari chat customer lalu menyusunnya."
            confirmLabel="Mulai proses"
          >
            Mulai proses undangan
          </ConfirmSubmitButton>
        </StatusForm>
      );
    case "in_progress": {
      const remaining = work ? remainingSteps(work) : [];
      return (
        <div className="space-y-2.5">
          <StatusForm orderId={order.id} status="completed">
            <ConfirmSubmitButton
              variant="secondary"
              // Not live yet: nothing to close. Sending is the customer's on Basic, so
              // it is a reminder, not a lock.
              disabled={work !== null && work.publishedAt === null}
              title="Tandai pesanan selesai?"
              description="Pesanan ditutup. Pastikan undangan sudah tayang dan tamu sudah dikirimi."
              confirmLabel="Tandai selesai"
              className={`${buttonClass("secondary", "form")} disabled:text-ink-soft`}
            >
              Tandai selesai
            </ConfirmSubmitButton>
          </StatusForm>
          {remaining.length > 0 ? (
            <p className="text-sm text-ink-soft">
              Tersisa {remaining.length} langkah: {remaining.join(" dan ")}.
            </p>
          ) : null}
        </div>
      );
    }
    case "completed":
      return null;
  }
}

function ActionPanel({
  order,
  work,
  nextInQueue,
}: {
  readonly order: OrderView;
  readonly work: InvitationWork | null;
  readonly nextInQueue: OrderView | undefined;
}) {
  return (
    <>
      <Panel title="Tindakan">
        <div className="space-y-4">
          <p className="text-[15px] text-ink-soft">{HINTS[order.status]}</p>
          <ActionBody order={order} work={work} />
        </div>
      </Panel>
      {nextInQueue ? (
        <IntentLink
          href={adminOrderPath(nextInQueue.id)}
          className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-4 transition-colors hover:bg-brand-soft"
        >
          <span className="min-w-0">
            <span className="block text-sm text-ink-soft">
              Berikutnya perlu dicek
            </span>
            <span className="block truncate font-semibold text-ink">
              {nextInQueue.customer.fullName || nextInQueue.customer.email} ·{" "}
              {formatRupiah(
                amountDueIdr(nextInQueue.totalPriceIdr, nextInQueue.uniqueCode),
              )}
            </span>
          </span>
          <ArrowRightIcon />
        </IntentLink>
      ) : null}
    </>
  );
}

export default function AdminOrderPage({
  params,
}: PageProps<"/admin/pesanan/[id]">) {
  return <OrderDetail params={params} />;
}

/** Published state and guest numbers of the order's invitation, for "Pengerjaan". */
async function loadWork(
  admin: Profile,
  order: OrderView,
): Promise<InvitationWork | null> {
  if (!order.invitation) return null;
  const [production, guests] = await Promise.all([
    getProductionService("prefetch"),
    getGuestService("prefetch"),
  ]);
  const id = order.invitation.id;
  const [found, sent] = await Promise.all([
    production.getWithGuestCount(admin, id),
    guests.countSent(admin, id),
  ]);
  return {
    id,
    slug: order.invitation.slug,
    publishedAt: found?.invitation.publishedAt ?? null,
    guestCount: found?.guestCount ?? 0,
    sentCount: sent ?? 0,
  };
}

/**
 * Cached per session ("use cache: private") so a row link can load the order before the
 * click (on hover or touch, see IntentLink); at most 30 seconds old, and cleared by any
 * save. Null when the session is not an admin's (the page then redirects).
 */
async function loadOrder(id: string) {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const admin = await getProfileInPrivateCache();
  if (!admin || !isAdmin(admin)) return null;
  const service = await getOrderService("prefetch");
  const [order, queue] = await Promise.all([
    service.getOrder(admin, id),
    service.listOrders(admin, { status: "awaiting_verification", page: 1 }),
  ]);
  const work = order ? await loadWork(admin, order) : null;
  // Signed only when the image is requested (see ./bukti/route.ts).
  const proofUrl = order?.payment ? adminOrderProofPath(order.id) : null;
  return { order, queue, proofUrl, work };
}

/** Once paid, under the work panel: the song and the payment line. */
function AfterPaidExtras({
  order,
  work,
  proofUrl,
}: {
  readonly order: OrderView;
  readonly work: InvitationWork | null;
  readonly proofUrl: string | null;
}) {
  const invitation = order.invitation;
  return (
    <>
      {invitation ? (
        <section className="rounded-2xl border border-line bg-surface px-5 py-4">
          <MusicForm
            invitationId={invitation.id}
            musicUrl={
              invitation.musicPath
                ? `${PUBLIC_ASSET_BASE_URL}${invitation.musicPath}`
                : null
            }
          />
        </section>
      ) : null}
      {work ? <PaidRow order={order} proofUrl={proofUrl} /> : null}
    </>
  );
}

async function OrderDetail({
  params,
}: Pick<PageProps<"/admin/pesanan/[id]">, "params">) {
  const { id } = await params;
  const loaded = await loadOrder(id);
  if (!loaded) {
    await requireAdmin();
    return null;
  }
  const { order, queue, proofUrl, work } = loaded;
  if (!order) {
    notFound();
  }
  const nextInQueue = queue.orders.find((other) => other.id !== order.id);
  const waitingForPayment =
    order.status === "awaiting_payment" ||
    order.status === "awaiting_verification";

  return (
    <>
      <AdminPageHeader
        eyebrow={`Pesanan #${order.id.slice(0, 8)} · dicatat ${formatDateTime(order.createdAt)}`}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {order.customer.fullName || order.customer.email}
            <OrderStatusBadge status={order.status} />
          </span>
        }
        description={`${order.package.name}${order.themeCode ? ` · Tema ${order.themeCode}` : ""} · ${order.customer.email}`}
        actions={
          <Link href={ROUTES.adminOrders} className={BUTTON_CLASSES.secondary}>
            ← Semua pesanan
          </Link>
        }
      />

      <OrderSteps status={order.status} />

      {/* Phones: the main card → actions → the rest. Wide screens: actions on the right. */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
        <div className="min-w-0 xl:col-start-1 xl:row-start-1">
          {waitingForPayment ? (
            <VerifyPanel order={order} proofUrl={proofUrl} />
          ) : work ? (
            <WorkPanel work={work} />
          ) : (
            <PaidRow order={order} proofUrl={proofUrl} />
          )}
        </div>

        <aside className="space-y-5 xl:sticky xl:top-6 xl:col-start-2 xl:row-span-2 xl:row-start-1">
          <ActionPanel order={order} work={work} nextInQueue={nextInQueue} />
          <CustomerPanel order={order} />
        </aside>

        <div className="min-w-0 space-y-5 xl:col-start-1 xl:row-start-2">
          {waitingForPayment ? (
            <AfterPaidPanel />
          ) : (
            <AfterPaidExtras order={order} work={work} proofUrl={proofUrl} />
          )}
        </div>
      </div>
    </>
  );
}
