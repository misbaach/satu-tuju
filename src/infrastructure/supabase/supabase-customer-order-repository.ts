import type {
  CreateOwnOrderResult,
  CustomerOrderRepository,
} from "@/application/order/customer-order-service";
import { failure } from "./failure";
import type { AppSupabaseClient } from "./server-client";

export class SupabaseCustomerOrderRepository
  implements CustomerOrderRepository
{
  constructor(private readonly supabase: AppSupabaseClient) {}

  async createOwnOrder(packageId: string): Promise<CreateOwnOrderResult> {
    const { data, error } = await this.supabase.rpc("create_own_order", {
      p_package_id: packageId,
    });
    if (error?.code === "P0001") return { kind: "too_many_unpaid" };
    if (error?.code === "P0002") return { kind: "package_unavailable" };
    if (error) {
      throw failure("membuat pesanan", error.message, error);
    }
    return { kind: "created", orderId: data };
  }

  async submitPaymentProof(
    orderId: string,
    proofPath: string,
  ): Promise<boolean> {
    const { error } = await this.supabase.rpc("submit_my_payment_proof", {
      p_order_id: orderId,
      p_proof_path: proofPath,
    });
    if (error?.code === "P0001") return false;
    if (error) {
      throw failure("mengirim bukti bayar", error.message, error);
    }
    return true;
  }
}
