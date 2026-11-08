"use server";

import { notFound, redirect } from "next/navigation";
import { readFormText } from "@/app/_shared/form-data";
import { requireAdmin } from "@/composition/auth";
import { getEditorService } from "@/composition/editor";
import { getOrderService } from "@/composition/orders";
import { adminOrderPath, guestListPath } from "@/config/routes";
import type { Profile } from "@/domain/account/profile";
import { isOrderStatus } from "@/domain/order/order-status";
import {
  type CreateOrderFormState,
  readCreateOrderForm,
} from "./baru/form-state";

export async function createOrderAction(
  _previous: CreateOrderFormState,
  formData: FormData,
): Promise<CreateOrderFormState> {
  const admin = await requireAdmin();
  const values = readCreateOrderForm(formData);
  const service = await getOrderService("mutation");
  const outcome = await service.createOrder(admin, values);
  if (outcome.kind === "created") {
    return redirect(adminOrderPath(outcome.orderId));
  }
  return { values, fieldErrors: outcome.fieldErrors };
}

/**
 * Verified payment: the new invitation starts from the theme the customer chose.
 * Returns the invitation id, the next screen after verification.
 */
async function startFromOrderedTheme(
  admin: Profile,
  orderId: string,
): Promise<string | null> {
  const order = await (await getOrderService("mutation")).getOrder(
    admin,
    orderId,
  );
  if (!order?.invitation) {
    return null;
  }
  if (order.themeCode) {
    const editor = await getEditorService("mutation");
    await editor.startFromOrderedTheme(
      admin,
      order.invitation.id,
      order.themeCode,
    );
  }
  return order.invitation.id;
}

export async function changeOrderStatusAction(
  formData: FormData,
): Promise<never> {
  const admin = await requireAdmin();
  const orderId = readFormText(formData, "orderId");
  const status = readFormText(formData, "status");
  if (!isOrderStatus(status)) {
    throw new Error(`Status pesanan tidak dikenal: "${status}".`);
  }

  const service = await getOrderService("mutation");
  const outcome = await service.changeStatus(admin, orderId, status);
  switch (outcome.kind) {
    case "not_found":
      return notFound();
    case "invalid_transition":
      // Only reachable when two admins act on the same order at once.
      throw new Error(outcome.message);
    case "changed": {
      const invitationId =
        status === "paid" ? await startFromOrderedTheme(admin, orderId) : null;
      return redirect(
        invitationId ? guestListPath(invitationId) : adminOrderPath(orderId),
      );
    }
  }
}
