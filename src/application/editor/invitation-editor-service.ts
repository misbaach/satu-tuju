import { isAdmin, type Profile } from "@/domain/account/profile";
import {
  adaptLayoutToEntitlements,
  excludedComponentTypes,
  startWithFullMotion,
} from "@/domain/editor/adapt-layout";
import {
  customerEntitlements,
  type EditorEntitlements,
  findPublishViolations,
  type PublishViolation,
} from "@/domain/editor/entitlements";
import {
  buildComponentLibrary,
  type LibraryComponent,
  type LibraryIssue,
} from "@/domain/editor/library";
import { normalizeVariantTypes } from "@/domain/editor/variants";
import type { ImageAsset } from "@/domain/invitation/block-schemas";
import {
  canEditInvitationContent,
  canManageInvitation,
} from "@/domain/invitation/invitation-access";
import type { LinkMode } from "@/domain/invitation/invitation-link";
import { parseLayout } from "@/domain/invitation/layout";
import type { ProductionStatus } from "@/domain/invitation/production";
import { isValidSlug, toSlug } from "@/domain/invitation/slug";
import type { Theme } from "@/domain/invitation/theme";
import { parseThemeLook } from "@/domain/invitation/theme-look";
import type {
  AssetStorage,
  EditorInvitationRecord,
  EditorLibraryRepository,
  ImageUpload,
  InvitationEditorRepository,
} from "./editor-ports";

/** Upper bound for a stored layout; far above any real invitation. */
export const MAX_LAYOUT_BYTES = 200_000;
/** Matches the `invitation-media` bucket limit. */
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 4000;
const ALLOWED_IMAGE_TYPES = ["image/webp", "image/jpeg", "image/png"];

export interface ThemeChoice {
  readonly code: string;
  readonly name: string;
  readonly theme: Theme;
  readonly coverTitle: string;
}

export interface EditorSession {
  readonly invitation: {
    readonly id: string;
    readonly slug: string;
    readonly linkMode: LinkMode;
    readonly publishedAt: string | null;
    readonly status: ProductionStatus;
  };
  readonly draftLayout: unknown;
  readonly isDraftEmpty: boolean;
  readonly hasUnpublishedChanges: boolean;
  readonly entitlements: EditorEntitlements;
  /**
   * Components of the theme (or of the stored draft) the package does not include, by
   * name ("Cerita Cinta" on Basic): the editor leaves them out and says so.
   */
  readonly leftOut: readonly string[];
  /** Admins may turn a layout into a new theme ("Simpan sebagai template baru"). */
  readonly canSaveAsTheme: boolean;
  readonly components: readonly LibraryComponent[];
  readonly libraryIssues: readonly LibraryIssue[];
  readonly themes: readonly ThemeChoice[];
}

export type SaveDraftOutcome =
  | { readonly kind: "saved" }
  | { readonly kind: "not_found" }
  | { readonly kind: "rejected"; readonly message: string };

export type PublishOutcome =
  | { readonly kind: "published"; readonly id: string; readonly slug: string }
  | { readonly kind: "not_found" }
  | { readonly kind: "rejected"; readonly message: string };

export type ChangeSlugOutcome =
  | {
      readonly kind: "updated";
      readonly id: string;
      readonly previousSlug: string;
      readonly slug: string;
    }
  | { readonly kind: "not_found" }
  | { readonly kind: "rejected"; readonly message: string };

export type UploadImageOutcome =
  | { readonly kind: "uploaded"; readonly image: ImageAsset }
  | { readonly kind: "not_found" }
  | { readonly kind: "rejected"; readonly message: string };

const VIOLATION_MESSAGES: Readonly<Record<PublishViolation, string>> = {
  photos: "Paket ini belum termasuk foto. Hapus foto atau komponen galeri.",
  photoLimit:
    "Foto galeri melebihi batas paket (Basic: 10 foto). Kurangi fotonya.",
  countdown: "Paket ini belum termasuk hitung mundur. Hapus komponen tersebut.",
  guestResponses:
    "Paket ini belum termasuk RSVP dan ucapan. Hapus komponen tersebut.",
  video: "Paket ini belum termasuk video. Hapus komponen video.",
  loveStory:
    "Love Story hanya untuk paket Medium dan Pro. Hapus komponen Love Story.",
  motion:
    "Full Motion hanya untuk paket Full Motion. Ubah Motion ke Standard di tab Tampilan.",
};

/**
 * Why a layout cannot go live yet under these entitlements, or null when it can. Used when
 * publishing from the editor and before a draft is sent to the customer for approval.
 */
export function publishBlocker(
  layout: unknown,
  entitlements: EditorEntitlements,
): string | null {
  const parsed = parseLayout(layout);
  if (parsed.blocks.length === 0) {
    return "Undangan masih kosong.";
  }
  if (parsed.issues.length > 0) {
    return `${parsed.issues.length} komponen belum lengkap atau tidak valid. Periksa isian yang ditandai di editor.`;
  }
  const violations = findPublishViolations(
    parsed.blocks,
    entitlements,
    parsed.theme.motion,
  );
  return violations.length > 0
    ? violations.map((violation) => VIOLATION_MESSAGES[violation]).join(" ")
    : null;
}

/**
 * What the team may use when building an invitation: anything it can arrange, but only
 * the features the customer's package pays for.
 */
export function teamEntitlements(
  pkg: EditorInvitationRecord["package"],
): EditorEntitlements {
  return {
    ...customerEntitlements(pkg),
    canArrange: true,
    includeAdminOnlyComponents: true,
  };
}

function isEmptyLayout(layout: unknown): boolean {
  return parseLayout(layout).blocks.length === 0;
}

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export class InvitationEditorService {
  constructor(
    private readonly invitations: InvitationEditorRepository,
    private readonly library: EditorLibraryRepository,
    private readonly storage: AssetStorage,
  ) {}

  async getSession(
    actor: Profile,
    invitationId: string,
  ): Promise<EditorSession | null> {
    // The library does not depend on the invitation, so all three load in one round trip.
    const [record, componentRecords, themeRecords] = await Promise.all([
      this.findForTeam(actor, invitationId),
      this.library.listComponents(),
      this.library.listThemes(),
    ]);
    if (!record) {
      return null;
    }
    const entitlements = this.entitlementsFor(record);
    const { components, issues } = buildComponentLibrary(
      componentRecords,
      entitlements,
    );
    const draftLayout = adaptLayoutToEntitlements(
      record.draftLayout,
      entitlements,
    );
    const theme = themeRecords.find((item) => item.id === record.themeId);
    const leftOut = new Set([
      ...excludedComponentTypes(theme?.layoutTemplate, entitlements),
      ...excludedComponentTypes(record.draftLayout, entitlements),
    ]);
    return {
      invitation: {
        id: record.id,
        slug: record.slug,
        linkMode: record.linkMode,
        publishedAt: record.publishedAt,
        status: record.status,
      },
      draftLayout,
      isDraftEmpty: isEmptyLayout(draftLayout),
      hasUnpublishedChanges: !sameJson(
        record.draftLayout,
        record.publishedLayout,
      ),
      entitlements,
      leftOut: [...leftOut].map(
        (type) =>
          componentRecords.find((component) => component.code === type)?.name ??
          type,
      ),
      canSaveAsTheme: isAdmin(actor),
      components,
      libraryIssues: issues,
      themes: themeRecords.map((theme) => {
        const look = parseThemeLook(theme.layoutTemplate, theme.name);
        return {
          code: theme.code,
          name: theme.name,
          theme: look.theme,
          coverTitle: look.coverTitle,
        };
      }),
    };
  }

  /** Starts (or restarts) the draft from a theme's template. */
  async chooseTheme(
    actor: Profile,
    invitationId: string,
    themeCode: string,
  ): Promise<SaveDraftOutcome> {
    const record = await this.findForTeam(actor, invitationId);
    if (!record) {
      return { kind: "not_found" };
    }
    const theme = (await this.library.listThemes()).find(
      (candidate) => candidate.code === themeCode,
    );
    if (!theme) {
      return { kind: "rejected", message: "Tema tidak ditemukan." };
    }
    const entitlements = this.entitlementsFor(record);
    const layout = adaptLayoutToEntitlements(
      theme.layoutTemplate,
      entitlements,
    );
    await this.invitations.applyTheme(
      record.id,
      theme.id,
      entitlements.fullMotion ? startWithFullMotion(layout) : layout,
    );
    return { kind: "saved" };
  }

  /**
   * After payment: starts the draft from the theme the customer ordered. A draft that
   * already has content is kept, so verifying twice never wipes the team's work.
   */
  async startFromOrderedTheme(
    actor: Profile,
    invitationId: string,
    themeCode: string,
  ): Promise<SaveDraftOutcome> {
    const record = await this.findForTeam(actor, invitationId);
    if (!record) {
      return { kind: "not_found" };
    }
    if (!isEmptyLayout(record.draftLayout)) {
      return { kind: "saved" };
    }
    return this.chooseTheme(actor, invitationId, themeCode);
  }

  async saveDraft(
    actor: Profile,
    invitationId: string,
    submitted: unknown,
  ): Promise<SaveDraftOutcome> {
    const record = await this.findForTeam(actor, invitationId);
    if (!record) {
      return { kind: "not_found" };
    }
    const checked = this.checkSubmittedLayout(submitted);
    if (!checked.ok) {
      return { kind: "rejected", message: checked.message };
    }
    await this.invitations.saveDraft(record.id, checked.layout);
    return { kind: "saved" };
  }

  /**
   * Publishes what is in the editor (it also becomes the saved draft) after checking it is
   * complete and fits the package. One read and one write, instead of save-then-publish.
   */
  async publish(
    actor: Profile,
    invitationId: string,
    submitted: unknown,
  ): Promise<PublishOutcome> {
    const record = await this.findForTeam(actor, invitationId);
    if (!record) {
      return { kind: "not_found" };
    }
    const checked = this.checkSubmittedLayout(submitted);
    if (!checked.ok) {
      return { kind: "rejected", message: checked.message };
    }
    const blocker = publishBlocker(
      checked.layout,
      this.entitlementsFor(record),
    );
    if (blocker) {
      return { kind: "rejected", message: blocker };
    }
    await this.invitations.publish(record.id, checked.layout);
    return { kind: "published", id: record.id, slug: record.slug };
  }

  /** Rules every layout coming from the editor must pass before it is stored. */
  private checkSubmittedLayout(
    submitted: unknown,
  ): { ok: true; layout: unknown } | { ok: false; message: string } {
    // Variant keys are an editor detail; layouts store renderer codes.
    const layout = normalizeVariantTypes(submitted);
    if (JSON.stringify(layout).length > MAX_LAYOUT_BYTES) {
      return { ok: false, message: "Undangan terlalu besar untuk disimpan." };
    }
    if (
      parseLayout(layout).issues.some(
        (issue) => issue.kind === "invalid_layout",
      )
    ) {
      return { ok: false, message: "Data undangan tidak valid." };
    }
    return { ok: true, layout };
  }

  async changeSlug(
    actor: Profile,
    invitationId: string,
    rawSlug: string,
  ): Promise<ChangeSlugOutcome> {
    const record = await this.findManaged(actor, invitationId);
    if (!record) {
      return { kind: "not_found" };
    }
    const slug = toSlug(rawSlug);
    if (!isValidSlug(slug)) {
      return {
        kind: "rejected",
        message:
          "Nama link minimal 3 karakter: huruf kecil, angka, dan tanda hubung.",
      };
    }
    if (slug !== record.slug) {
      const result = await this.invitations.updateSlug(record.id, slug);
      if (result === "taken") {
        return {
          kind: "rejected",
          message: "Nama link ini sudah dipakai. Coba yang lain.",
        };
      }
    }
    return { kind: "updated", id: record.id, previousSlug: record.slug, slug };
  }

  async uploadImage(
    actor: Profile,
    invitationId: string,
    upload: ImageUpload & { readonly width: number; readonly height: number },
  ): Promise<UploadImageOutcome> {
    const record = await this.findManaged(actor, invitationId);
    if (!record) {
      return { kind: "not_found" };
    }
    if (!this.entitlementsFor(record).photos) {
      return { kind: "rejected", message: "Paket ini belum termasuk foto." };
    }
    if (!ALLOWED_IMAGE_TYPES.includes(upload.contentType)) {
      return {
        kind: "rejected",
        message: "Gunakan gambar JPG, PNG, atau WebP.",
      };
    }
    if (upload.bytes.byteLength > MAX_IMAGE_BYTES) {
      return { kind: "rejected", message: "Ukuran gambar maksimal 2 MB." };
    }
    const dimensions = [upload.width, upload.height];
    if (
      !dimensions.every(
        (d) => Number.isInteger(d) && d > 0 && d <= MAX_IMAGE_DIMENSION,
      )
    ) {
      return { kind: "rejected", message: "Ukuran gambar tidak valid." };
    }
    const path = await this.storage.uploadInvitationImage(record.id, upload);
    return {
      kind: "uploaded",
      image: { path, width: upload.width, height: upload.height, alt: "" },
    };
  }

  private entitlementsFor(record: EditorInvitationRecord): EditorEntitlements {
    return teamEntitlements(record.package);
  }

  /** Content changes are the team's job (see canEditInvitationContent). */
  private async findForTeam(
    actor: Profile,
    invitationId: string,
  ): Promise<EditorInvitationRecord | null> {
    return canEditInvitationContent(actor)
      ? this.findManaged(actor, invitationId)
      : null;
  }

  private async findManaged(
    actor: Profile,
    invitationId: string,
  ): Promise<EditorInvitationRecord | null> {
    const record = await this.invitations.findForEditor(invitationId);
    return record && canManageInvitation(actor, record.ownerId) ? record : null;
  }
}
