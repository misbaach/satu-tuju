import "server-only";
import { OrderProofService } from "@/application/order/order-proof-service";
import { SupabasePaymentProofStorage } from "@/infrastructure/supabase/supabase-payment-proof-storage";
import { createUserClient } from "./user-client";

export async function getOrderProofService(
  context: "render" | "mutation",
): Promise<OrderProofService> {
  const supabase = await createUserClient(context);
  return new OrderProofService(new SupabasePaymentProofStorage(supabase));
}
