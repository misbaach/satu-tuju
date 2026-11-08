import "server-only";
import { OrderService } from "@/application/order/order-service";
import {
  SupabaseOrderablePackageRepository,
  SupabaseOrderRepository,
} from "@/infrastructure/supabase/supabase-order-repository";
import { SupabaseProfileRepository } from "@/infrastructure/supabase/supabase-profile-repository";
import { createUserClient } from "./user-client";

export async function getOrderService(
  context: "render" | "mutation",
): Promise<OrderService> {
  const supabase = await createUserClient(context);
  return new OrderService(
    new SupabaseOrderRepository(supabase),
    new SupabaseOrderablePackageRepository(supabase),
    new SupabaseProfileRepository(supabase),
  );
}
