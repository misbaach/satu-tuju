import "server-only";
import { updateTag } from "next/cache";
import { LibraryAdminService } from "@/application/library/library-admin-service";
import { SupabaseLibraryAdminRepository } from "@/infrastructure/supabase/supabase-library-admin-repository";
import { CATALOG_CACHE_TAG } from "./catalog";
import { type ClientContext, createUserClient } from "./user-client";

export async function getLibraryAdminService(
  context: ClientContext,
): Promise<LibraryAdminService> {
  return new LibraryAdminService(
    new SupabaseLibraryAdminRepository(await createUserClient(context)),
  );
}

/** The public gallery and package pages cache themes; show admin changes right away. */
export function expireCatalog(): void {
  updateTag(CATALOG_CACHE_TAG);
}
