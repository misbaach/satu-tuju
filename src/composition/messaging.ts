import "server-only";
import { MessagingService } from "@/application/messaging/messaging-service";
import { SupabaseGuestRepository } from "@/infrastructure/supabase/supabase-guest-repository";
import { SupabaseMessagingRepository } from "@/infrastructure/supabase/supabase-messaging-repository";
import { getManagedInvitationRepository } from "./managed-invitations";
import { type ClientContext, createUserClient } from "./user-client";

export async function getMessagingService(
  context: ClientContext,
): Promise<MessagingService> {
  const supabase = await createUserClient(context);
  return new MessagingService(
    await getManagedInvitationRepository(context),
    new SupabaseGuestRepository(supabase),
    new SupabaseMessagingRepository(supabase),
  );
}
