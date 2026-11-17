import type { PackageEntitlementSource } from "@/domain/editor/entitlements";
import type { LibraryComponentRecord } from "@/domain/editor/library";
import type { LinkMode } from "@/domain/invitation/invitation-link";
import type { ProductionStatus } from "@/domain/invitation/production";

export interface EditorInvitationRecord {
  readonly id: string;
  readonly slug: string;
  readonly linkMode: LinkMode;
  readonly ownerId: string;
  readonly status: ProductionStatus;
  readonly draftLayout: unknown;
  readonly publishedLayout: unknown;
  readonly publishedAt: string | null;
  /** The theme the draft started from; null for a custom layout. */
  readonly themeId: string | null;
  readonly package: PackageEntitlementSource;
}

export interface EditorThemeRecord {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly layoutTemplate: unknown;
}

export interface InvitationEditorRepository {
  findForEditor(id: string): Promise<EditorInvitationRecord | null>;
  saveDraft(id: string, layout: unknown): Promise<void>;
  applyTheme(id: string, themeId: string, layout: unknown): Promise<void>;
  publish(id: string, layout: unknown): Promise<void>;
  updateSlug(id: string, slug: string): Promise<"updated" | "taken">;
}

export interface EditorLibraryRepository {
  listComponents(): Promise<readonly LibraryComponentRecord[]>;
  listThemes(): Promise<readonly EditorThemeRecord[]>;
}

export interface ImageUpload {
  readonly bytes: Uint8Array;
  readonly contentType: string;
}

export interface AssetStorage {
  uploadInvitationImage(
    invitationId: string,
    image: ImageUpload,
  ): Promise<string>;
}
