import type { ProofStorage } from "@/application/order/customer-order-service";
import type { PaymentProofStorage } from "@/application/order/order-proof-service";
import { PAYMENT_PROOF_BUCKET, PROOF_EXTENSIONS } from "@/domain/order/payment";
import { failure } from "./failure";
import type { AppSupabaseClient } from "./server-client";

/** Proof links only need to live while the page is open. */
const VIEW_URL_SECONDS = 10 * 60;

export class SupabasePaymentProofStorage
  implements PaymentProofStorage, ProofStorage
{
  constructor(private readonly supabase: AppSupabaseClient) {}

  async uploadProof(
    orderId: string,
    file: { readonly bytes: Uint8Array; readonly contentType: string },
  ): Promise<string> {
    const extension = PROOF_EXTENSIONS[file.contentType] ?? "bin";
    const path = `${orderId}/${crypto.randomUUID()}.${extension}`;
    const { error } = await this.supabase.storage
      .from(PAYMENT_PROOF_BUCKET)
      .upload(path, file.bytes, {
        contentType: file.contentType,
        upsert: false,
      });
    if (error) {
      throw failure("mengunggah bukti bayar", error.message, error);
    }
    return path;
  }

  async createViewUrl(path: string): Promise<string | null> {
    const { data, error } = await this.supabase.storage
      .from(PAYMENT_PROOF_BUCKET)
      .createSignedUrl(path, VIEW_URL_SECONDS);
    return error ? null : data.signedUrl;
  }
}
