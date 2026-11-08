"use server";

import { requireCustomer } from "@/composition/auth";
import { getCustomerOrderService } from "@/composition/customer-orders";

export interface ProofState {
  readonly ok?: boolean;
  readonly message?: string;
}

export async function uploadProofAction(
  orderId: string,
  _previous: ProofState,
  formData: FormData,
): Promise<ProofState> {
  const customer = await requireCustomer();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Pilih file bukti transfer terlebih dahulu." };
  }
  const service = await getCustomerOrderService("mutation");
  const outcome = await service.uploadProof(customer, orderId, {
    bytes: new Uint8Array(await file.arrayBuffer()),
    contentType: file.type,
    size: file.size,
  });
  if (outcome.kind === "submitted") {
    return {
      ok: true,
      message: "Bukti terkirim. Admin akan memverifikasi pembayaranmu.",
    };
  }
  return { ok: false, message: outcome.message };
}
