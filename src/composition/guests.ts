import "server-only";
import { GuestService } from "@/application/guest/guest-service";
import {
  SupabaseGuestRepository,
  SupabaseManagedInvitationRepository,
} from "@/infrastructure/supabase/supabase-guest-repository";
import { createUserClient } from "./user-client";

export async function getGuestService(
  context: "render" | "mutation",
): Promise<GuestService> {
  const supabase = await createUserClient(context);
  return new GuestService(
    new SupabaseManagedInvitationRepository(supabase),
    new SupabaseGuestRepository(supabase),
  );
}
