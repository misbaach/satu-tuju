import type { Metadata } from "next";
import Link from "next/link";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { requireAdmin } from "@/composition/auth";
import { getOrderService } from "@/composition/orders";
import { ROUTES } from "@/config/routes";
import { AdminPageHeader, Panel } from "../../admin-ui";
import { OrderForm } from "./order-form";

export const metadata: Metadata = { title: "Catat Pesanan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

/** Fallback for orders agreed over WhatsApp; customers normally order themselves. */
export default function NewOrderPage() {
  return (
    <>
      <AdminPageHeader
        title="Catat pesanan manual"
        description="Catat pesanan yang disepakati lewat WhatsApp, lalu verifikasi pembayarannya."
        actions={
          <Link href={ROUTES.adminOrders} className={BUTTON_CLASSES.secondary}>
            <ArrowLeftIcon />
            Semua pesanan
          </Link>
        }
      />
      <div className="max-w-2xl">
        <Panel>
          <NewOrderForm />
        </Panel>
      </div>
    </>
  );
}

async function NewOrderForm() {
  const admin = await requireAdmin();
  const service = await getOrderService("render");
  const packages = await service.listOrderablePackages(admin);
  return <OrderForm packages={packages} />;
}
