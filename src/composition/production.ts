import "server-only";
import { InvitationProductionService } from "@/application/invitation/invitation-production-service";
import { SupabaseInvitationEditorRepository } from "@/infrastructure/supabase/supabase-editor-repositories";
import { SupabaseProductionRepository } from "@/infrastructure/supabase/supabase-production-repository";
import { type ClientContext, createUserClient } from "./user-client";

export async function getProductionService(
  context: ClientContext,
): Promise<InvitationProductionService> {
  const supabase = await createUserClient(context);
  return new InvitationProductionService(
    new SupabaseProductionRepository(supabase),
    new SupabaseInvitationEditorRepository(supabase),
  );
}
