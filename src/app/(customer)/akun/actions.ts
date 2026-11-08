"use server";

import { redirect } from "next/navigation";
import { readFormText } from "@/app/_shared/form-data";
import { requireCustomer } from "@/composition/auth";
import { getCustomerOrderService } from "@/composition/customer-orders";
import { customerOrderPath } from "@/config/routes";

/** Confirmed from the review page; a failure returns to it with a message. */
export async function confirmOrderAction(formData: FormData): Promise<void> {
  const actor = await requireCustomer();
  const service = await getCustomerOrderService("mutation");
  const outcome = await service.placeOrder(
    actor,
    readFormText(formData, "packageId"),
  );
  if (outcome.kind === "created") {
    redirect(customerOrderPath(outcome.orderId));
  }
  const params = new URLSearchParams({
    paket: readFormText(formData, "packageCode"),
    error: outcome.code,
  });
  redirect(`/akun/pesanan/baru?${params.toString()}`);
}
