import "server-only";
import { CustomerOrderService } from "@/application/order/customer-order-service";
import type { BankAccount } from "@/domain/order/payment";
import { env } from "@/infrastructure/env";
import { SupabaseCustomerOrderRepository } from "@/infrastructure/supabase/supabase-customer-order-repository";
import {
  SupabaseOrderablePackageRepository,
  SupabaseOrderRepository,
} from "@/infrastructure/supabase/supabase-order-repository";
import { SupabasePaymentProofStorage } from "@/infrastructure/supabase/supabase-payment-proof-storage";
import { type ClientContext, createUserClient } from "./user-client";

export async function getCustomerOrderService(
  context: ClientContext,
): Promise<CustomerOrderService> {
  const supabase = await createUserClient(context);
  return new CustomerOrderService(
    new SupabaseCustomerOrderRepository(supabase),
    new SupabasePaymentProofStorage(supabase),
    new SupabaseOrderablePackageRepository(supabase),
    new SupabaseOrderRepository(supabase),
  );
}

/** Transfer destinations for the payment page. */
export function getPaymentAccounts(): readonly BankAccount[] {
  return env.paymentAccounts;
}
