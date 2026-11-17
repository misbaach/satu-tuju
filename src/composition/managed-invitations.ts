import "server-only";
import { cache } from "react";
import type {
  ManagedInvitation,
  ManagedInvitationRepository,
} from "@/application/guest/guest-repository";
import { SupabaseManagedInvitationRepository } from "@/infrastructure/supabase/supabase-guest-repository";
import { type ClientContext, createUserClient } from "./user-client";

/**
 * Pages build several services (guests, wishes, messaging) that each check the same
 * invitation first. Within one render they share this repository, so the invitation is
 * read once instead of three or four times. Server Actions get a fresh one: they write.
 */
class OncePerRequest implements ManagedInvitationRepository {
  private readonly loaded = new Map<
    string,
    Promise<ManagedInvitation | null>
  >();

  constructor(private readonly inner: ManagedInvitationRepository) {}

  findById(id: string): Promise<ManagedInvitation | null> {
    let invitation = this.loaded.get(id);
    if (!invitation) {
      invitation = this.inner.findById(id);
      this.loaded.set(id, invitation);
    }
    return invitation;
  }

  async updateShareMessage(id: string, message: string): Promise<void> {
    this.loaded.delete(id);
    await this.inner.updateShareMessage(id, message);
  }
}

const sharedForRender = cache(
  async (): Promise<ManagedInvitationRepository> =>
    new OncePerRequest(
      new SupabaseManagedInvitationRepository(await createUserClient("render")),
    ),
);

export async function getManagedInvitationRepository(
  context: ClientContext,
): Promise<ManagedInvitationRepository> {
  // Prefetch loaders are cached per session already; they get their own instance.
  if (context === "render") return sharedForRender();
  return new SupabaseManagedInvitationRepository(
    await createUserClient(context),
  );
}
