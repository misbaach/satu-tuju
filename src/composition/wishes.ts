import "server-only";
import { WishService } from "@/application/guest/wish-service";
import { SupabaseWishRepository } from "@/infrastructure/supabase/supabase-wish-repository";
import { getManagedInvitationRepository } from "./managed-invitations";
import { type ClientContext, createUserClient } from "./user-client";

export async function getWishService(
  context: ClientContext,
): Promise<WishService> {
  const supabase = await createUserClient(context);
  return new WishService(
    await getManagedInvitationRepository(context),
    new SupabaseWishRepository(supabase),
  );
}
