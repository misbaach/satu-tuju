import "server-only";
import { GuestService } from "@/application/guest/guest-service";
import { SupabaseGuestRepository } from "@/infrastructure/supabase/supabase-guest-repository";
import { getManagedInvitationRepository } from "./managed-invitations";
import { type ClientContext, createUserClient } from "./user-client";

export async function getGuestService(
  context: ClientContext,
): Promise<GuestService> {
  const supabase = await createUserClient(context);
  return new GuestService(
    await getManagedInvitationRepository(context),
    new SupabaseGuestRepository(supabase),
  );
}
