import "server-only";
import { MessagingService } from "@/application/messaging/messaging-service";
import {
  SupabaseGuestRepository,
  SupabaseManagedInvitationRepository,
} from "@/infrastructure/supabase/supabase-guest-repository";
import { SupabaseMessagingRepository } from "@/infrastructure/supabase/supabase-messaging-repository";
import { createUserClient } from "./user-client";

export async function getMessagingService(
  context: "render" | "mutation",
): Promise<MessagingService> {
  const supabase = await createUserClient(context);
  return new MessagingService(
    new SupabaseManagedInvitationRepository(supabase),
    new SupabaseGuestRepository(supabase),
    new SupabaseMessagingRepository(supabase),
  );
}
