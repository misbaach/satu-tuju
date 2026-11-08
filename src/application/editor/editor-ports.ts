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
  readonly package: PackageEntitlementSource;
}

export interface EditorThemeRecord {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly layoutTemplate: unknown;
}

export interface InvitationEditorRepository {
  /** Null when missing or hidden by RLS. */
  findForEditor(id: string): Promise<EditorInvitationRecord | null>;
  saveDraft(id: string, layout: unknown): Promise<void>;
  applyTheme(id: string, themeId: string, layout: unknown): Promise<void>;
  /** Stores the layout as both draft and what guests see, and marks the invitation active. */
  publish(id: string, layout: unknown): Promise<void>;
  /** "taken" when another invitation already uses the slug. */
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
  /** Stores an image for the invitation; returns its public path ("<bucket>/<object>"). */
  uploadInvitationImage(
    invitationId: string,
    image: ImageUpload,
  ): Promise<string>;
}
