import { assertAdmin, isAdmin, type Profile } from "@/domain/account/profile";
import {
  applyBriefToLayout,
  type BriefPart,
} from "@/domain/invitation/apply-brief";
import {
  briefInputFrom,
  briefPhotoPaths,
  briefPhotosBelongTo,
  type InvitationBrief,
  invitationBriefSchema,
} from "@/domain/invitation/brief";
import type { InvitationBriefInput } from "@/domain/invitation/brief-limits";
import type { LinkMode } from "@/domain/invitation/invitation-link";
import type { ProductionStatus } from "@/domain/invitation/production";
import {
  coupleSlugCandidates,
  isGeneratedSlug,
} from "@/domain/invitation/slug";
import { type Theme, themeSchema } from "@/domain/invitation/theme";
import type { InvitationEditorRepository } from "../editor/editor-ports";

export interface ProductionRecord {
  readonly id: string;
  readonly slug: string;
  readonly linkMode: LinkMode;
  readonly ownerId: string;
  readonly status: ProductionStatus;
  /** As stored; read through the service, which validates it. */
  readonly brief: unknown;
  readonly briefSubmittedAt: string | null;
  readonly revisionNote: string | null;
  readonly reviewRequestedAt: string | null;
  readonly approvedAt: string | null;
  readonly publishedAt: string | null;
  readonly createdAt: string;
  /** "Masa aktif": the invitation closes after this. Null: no end date. */
  readonly activeUntil: string | null;
  /** Raw root props of the draft; null before a theme is applied. */
  readonly theme: unknown;
  readonly coverTitle: string | null;
  readonly order: {
    readonly id: string;
    readonly themeCode: string | null;
    readonly packageName: string;
    readonly includesPhotos: boolean;
    /** "Video & animasi": YouTube videos in the gallery. */
    readonly includesAdvancedMedia: boolean;
    /** Gallery photos the package allows; null: the general limit. */
    readonly maxPhotos: number | null;
    /** The price list's feature keys; see packageScope(). */
    readonly featureKeys: readonly string[];
    /** WhatsApp blast messages paid for (package plus add-ons). */
    readonly blastQuota: number;
    readonly customer: { readonly fullName: string; readonly email: string };
  };
}

export interface ProductionQueueQuery {
  readonly status?: ProductionStatus;
  readonly search?: string;
  readonly page?: number;
}

/** Admin queue: 20 invitations per page. */
export const PRODUCTION_PAGE_SIZE = 20;

/** "Statistik RSVP per Acara": attending guests and people per event. */ export interface EventRsvp {
  readonly title: string;
  readonly guests: number;
  readonly pax: number;
}

/** Guest numbers for the invitation page. */
export interface GuestStats {
  readonly total: number;
  /** Guests who opened their link at least once. */
  readonly opened: number;
  readonly attending: number;
  readonly notAttending: number;
  /** People coming beyond the invited guest (an RSVP of 3 adds 2). */
  readonly extraPax: number;
}

export interface InvitationProductionRepository {
  /** Null when missing or hidden by RLS (owner or admin only). */
  find(id: string): Promise<ProductionRecord | null>;
  /** The same, by the link name ("opie-rena"): the customer's URLs use it. */
  findBySlug(slug: string): Promise<ProductionRecord | null>;
  /** "taken" when another invitation already has this link name. */
  renameSlug(id: string, slug: string): Promise<"updated" | "taken">;
  /** Admin queue, oldest waiting first. */
  list(query: ProductionQueueQuery): Promise<{
    readonly invitations: readonly ProductionRecord[];
    readonly total: number;
  }>;
  countByStatus(): Promise<Readonly<Record<ProductionStatus, number>>>;
  /** Numbers and per-event RSVP in one round trip (guest book cards). */
  rsvpSummary(id: string): Promise<{
    readonly stats: GuestStats;
    readonly events: readonly EventRsvp[];
  }>;
  /** "Data undangan": filled in by the team from what the customer sent. */
  saveBriefAsTeam(id: string, brief: InvitationBrief): Promise<void>;
}

export interface ProductionView
  extends Omit<ProductionRecord, "brief" | "theme"> {
  /** Null until the data is complete (sent, or a draft with everything required). */
  readonly brief: InvitationBrief | null;
  /** The data as the forms edit it, including a draft saved one part at a time. */
  readonly briefInput: InvitationBriefInput;
  readonly theme: Theme | null;
}

export type SaveBriefOutcome =
  | {
      readonly kind: "saved";
      /** The link was renamed after the couple ("undangan-1a2b..." -> "opie-rena"). */
      readonly renamed?: { readonly from: string; readonly to: string };
    }
  | { readonly kind: "not_found" }
  | { readonly kind: "rejected"; readonly message: string }
  | {
      readonly kind: "invalid";
      readonly fieldErrors: Readonly<Record<string, string>>;
    };

export type ApplyBriefOutcome =
  | { readonly kind: "applied"; readonly filled: readonly BriefPart[] }
  | { readonly kind: "not_found" }
  | { readonly kind: "rejected"; readonly message: string };

function toView(record: ProductionRecord): ProductionView {
  const brief =
    record.brief === null
      ? null
      : invitationBriefSchema.safeParse(record.brief);
  const theme =
    record.theme === null ? null : themeSchema.safeParse(record.theme);
  return {
    ...record,
    brief: brief?.success ? brief.data : null,
    briefInput: briefInputFrom(record.brief),
    theme: theme?.success ? theme.data : null,
  };
}

type MediaOwner = Parameters<typeof briefPhotoPaths>[0] & {
  readonly videos?: { readonly items: readonly unknown[] };
};

/** Why the photos or videos cannot be kept: not this invitation's, or not in the package. */
function mediaBlocker(
  record: ProductionRecord,
  data: MediaOwner,
): string | null {
  if (!briefPhotosBelongTo(data, record.id)) {
    return "Foto pada data undangan tidak valid.";
  }
  if (briefPhotoPaths(data).length > 0 && !record.order.includesPhotos) {
    return "Paket customer belum termasuk foto.";
  }
  const { maxPhotos } = record.order;
  if (maxPhotos !== null && (data.photos?.length ?? 0) > maxPhotos) {
    return `Paket customer maksimal ${maxPhotos} foto galeri.`;
  }
  if (
    (data.videos?.items.length ?? 0) > 0 &&
    !record.order.includesAdvancedMedia
  ) {
    return "Paket customer belum termasuk video.";
  }
  return null;
}

/** "groom.nickname" -> message, for the form to show next to each field. */
function fieldErrorsOf(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".");
    errors[key] ??= issue.message;
  }
  return errors;
}

/**
 * Invitations are built by the team. The customer sends their data (the brief), the team
 * builds it in the editor and sends it for review, the customer approves (it goes live)
 * or asks for a revision. The database checks the same rules (see the migration
 * 20261029000200_managed_production.sql).
 */
/** The owner's or an admin's view of a record; null for anyone else. */
function viewFor(
  actor: Profile,
  record: ProductionRecord | null,
): ProductionView | null {
  if (!record || (record.ownerId !== actor.id && !isAdmin(actor))) {
    return null;
  }
  return toView(record);
}

export class InvitationProductionService {
  constructor(
    private readonly production: InvitationProductionRepository,
    private readonly editor: InvitationEditorRepository,
  ) {}

  // Customer ------------------------------------------------------------------

  /** The owner's (or an admin's) view of one invitation. */
  async get(actor: Profile, id: string): Promise<ProductionView | null> {
    return viewFor(actor, await this.production.find(id));
  }

  /** The same, by link name: the customer's pages are /akun/undangan/<slug>. */
  async getBySlug(
    actor: Profile,
    slug: string,
  ): Promise<ProductionView | null> {
    return viewFor(actor, await this.production.findBySlug(slug));
  }

  /** By link name, with the guest count (the customer's summary page). */
  async getWithGuestCountBySlug(
    actor: Profile,
    slug: string,
  ): Promise<{
    readonly invitation: ProductionView;
    readonly guestCount: number;
    /** Who opened, answered, and how many people are coming. */
    readonly stats: GuestStats;
  } | null> {
    const invitation = await this.getBySlug(actor, slug);
    if (!invitation) return null;
    const summary = await this.production.rsvpSummary(invitation.id);
    return {
      invitation,
      guestCount: summary.stats.total,
      stats: summary.stats,
    };
  }

  /** Null when the invitation is not the actor's (or the actor is not an admin). */
  /** The guest list's RSVP cards, from one query. */
  async getRsvpSummary(
    actor: Profile,
    id: string,
  ): Promise<{
    readonly stats: GuestStats;
    readonly events: readonly EventRsvp[];
  } | null> {
    const invitation = await this.get(actor, id);
    return invitation ? this.production.rsvpSummary(invitation.id) : null;
  }

  /** The invitation and its RSVP cards together: one ownership lookup, in parallel. */
  async getWithRsvpSummary(
    actor: Profile,
    id: string,
  ): Promise<{
    readonly invitation: ProductionView;
    readonly stats: GuestStats;
    readonly events: readonly EventRsvp[];
  } | null> {
    // RLS protects both reads; the ownership check below still gates the result.
    const [invitation, summary] = await Promise.all([
      this.get(actor, id),
      this.production.rsvpSummary(id),
    ]);
    return invitation ? { invitation, ...summary } : null;
  }

  /** The invitation and its guest count, sharing one ownership lookup. */
  async getWithGuestCount(
    actor: Profile,
    id: string,
  ): Promise<{
    readonly invitation: ProductionView;
    readonly guestCount: number;
  } | null> {
    // RLS protects both reads; the ownership check below still gates the result.
    const [invitation, summary] = await Promise.all([
      this.get(actor, id),
      this.production.rsvpSummary(id),
    ]);
    if (!invitation) {
      return null;
    }
    return { invitation, guestCount: summary.stats.total };
  }

  /** "Data undangan": the team fills it in from what the customer sent over chat. */
  async saveBriefAsTeam(
    actor: Profile,
    id: string,
    submitted: unknown,
  ): Promise<SaveBriefOutcome> {
    assertAdmin(actor, "mengisi data undangan");
    const record = await this.production.find(id);
    if (!record) {
      return { kind: "not_found" };
    }
    const parsed = invitationBriefSchema.safeParse(submitted);
    if (!parsed.success) {
      return {
        kind: "invalid",
        fieldErrors: fieldErrorsOf(parsed.error.issues),
      };
    }
    const blocked = mediaBlocker(record, parsed.data);
    if (blocked) {
      return { kind: "rejected", message: blocked };
    }
    await this.production.saveBriefAsTeam(record.id, parsed.data);
    const renamed = await this.nameAfterCouple(record, parsed.data);
    return renamed ? { kind: "saved", renamed } : { kind: "saved" };
  }

  /**
   * A new invitation is called "undangan-1a2b3c4d5e" until the team has the couple's
   * names; then its link becomes "opie-rena" (or "opie-rena-2", ...). Only before it is
   * published, so no link a guest already has ever changes; a name the team chose by
   * hand is kept.
   */
  private async nameAfterCouple(
    record: ProductionRecord,
    brief: InvitationBrief,
  ): Promise<{ readonly from: string; readonly to: string } | null> {
    if (record.publishedAt || !isGeneratedSlug(record.slug)) return null;
    const [first, second] = brief.couple.brideFirst
      ? [brief.bride, brief.groom]
      : [brief.groom, brief.bride];
    for (const slug of coupleSlugCandidates(first.nickname, second.nickname)) {
      if ((await this.production.renameSlug(record.id, slug)) === "updated") {
        return { from: record.slug, to: slug };
      }
    }
    return null;
  }

  // Team ----------------------------------------------------------------------

  async list(
    actor: Profile,
    query: ProductionQueueQuery,
  ): Promise<{
    readonly invitations: readonly ProductionView[];
    readonly total: number;
  }> {
    assertAdmin(actor, "melihat antrean undangan");
    const page = await this.production.list(query);
    return {
      invitations: page.invitations.map(toView),
      total: page.total,
    };
  }

  async countByStatus(
    actor: Profile,
  ): Promise<Readonly<Record<ProductionStatus, number>>> {
    assertAdmin(actor, "melihat antrean undangan");
    return this.production.countByStatus();
  }

  /** "Isi otomatis dari data customer": fills the draft's blocks from the brief. */
  async applyBrief(actor: Profile, id: string): Promise<ApplyBriefOutcome> {
    assertAdmin(actor, "mengerjakan undangan");
    const [record, invitation] = await Promise.all([
      this.production.find(id),
      this.editor.findForEditor(id),
    ]);
    if (!record || !invitation) {
      return { kind: "not_found" };
    }
    const brief = toView(record).brief;
    if (!brief) {
      return { kind: "rejected", message: "Customer belum mengirim data." };
    }
    const { layout, filled } = applyBriefToLayout(
      invitation.draftLayout,
      brief,
    );
    if (filled.length === 0) {
      return {
        kind: "rejected",
        message: "Draf belum punya komponen. Pilih tema dulu di editor.",
      };
    }
    await this.editor.saveDraft(invitation.id, layout);
    return { kind: "applied", filled };
  }
}
