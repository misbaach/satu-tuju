import "server-only";
import { WishService } from "@/application/guest/wish-service";
import { SupabaseManagedInvitationRepository } from "@/infrastructure/supabase/supabase-guest-repository";
import { SupabaseWishRepository } from "@/infrastructure/supabase/supabase-wish-repository";
import { createUserClient } from "./user-client";

export async function getWishService(
  context: "render" | "mutation",
): Promise<WishService> {
  const supabase = await createUserClient(context);
  return new WishService(
    new SupabaseManagedInvitationRepository(supabase),
    new SupabaseWishRepository(supabase),
  );
}
