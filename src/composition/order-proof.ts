import "server-only";
import { OrderProofService } from "@/application/order/order-proof-service";
import { SupabasePaymentProofStorage } from "@/infrastructure/supabase/supabase-payment-proof-storage";
import { type ClientContext, createUserClient } from "./user-client";

export async function getOrderProofService(
  context: ClientContext,
): Promise<OrderProofService> {
  const supabase = await createUserClient(context);
  return new OrderProofService(new SupabasePaymentProofStorage(supabase));
}
