import {
  type FieldErrors,
  toFieldErrors,
} from "@/application/shared/validation";
import type { Profile } from "@/domain/account/profile";
import {
  type ImportIssue,
  type ParsedGuestList,
  parseGuestRows,
} from "@/domain/guest/guest-import";
import { isGuestSalutation, parseGuestNames } from "@/domain/guest/guest-names";
import {
  type GuestCategory,
  MAX_IMPORT_ROWS,
  normalizeGroupName,
} from "@/domain/guest/guest-rules";
import {
  canEditInvitationContent,
  canManageInvitation,
} from "@/domain/invitation/invitation-access";
import { opensWithoutGuestToken } from "@/domain/invitation/invitation-link";
import { shareMessageSchema } from "@/domain/messaging/share-message-input";
import {
  type GroupInputField,
  type GuestInputField,
  groupInputSchema,
  guestBulkEditSchema,
  guestIdsInputSchema,
  guestInputSchema,
  guestRsvpInputSchema,
  sessionInputSchema,
  toGuestSearch,
} from "./guest-input";
import type {
  GuestDelivery,
  GuestGroup,
  GuestListQuery,
  GuestPage,
  GuestPatch,
  GuestRepository,
  GuestStatus,
  GuestView,
  ManagedInvitation,
  ManagedInvitationRepository,
} from "./guest-repository";

export const GUESTS_PAGE_SIZE = 50;

export const DUPLICATE_PHONE_MESSAGE =
  "Nomor HP ini sudah dipakai tamu lain di undangan ini.";

export const DUPLICATE_GROUP_MESSAGE = "Nama grup ini sudah dipakai.";

export interface GuestListFilter {
  readonly search?: string;
  readonly groupName?: string;
  readonly status?: GuestStatus;
  /** "Belum" / "Terkirim" on the customer's send list. */
  readonly delivery?: GuestDelivery;
  readonly category?: GuestCategory;
  /** Only these guests, e.g. the rows ticked before "Kirim WhatsApp". */
  readonly ids?: readonly string[];
  readonly page: number;
}

export interface GuestList {
  readonly invitation: ManagedInvitation;
  readonly page: GuestPage;
  readonly groups: readonly GuestGroup[];
  /** Guests already sent to; only when asked for (`withSentCount`). */
  readonly sentCount?: number;
  /** Every guest of the invitation, whatever the filter; with `withSentCount`. */
  readonly totalCount?: number;
  /** Guests per status for the filter chips; with `withStatusCounts`. */
  readonly statusCounts?: Readonly<Record<GuestStatus, number>>;
}

export interface GuestListOptions {
  /** Pages that never show the groups skip reading them. Default: true. */
  readonly withGroups?: boolean;
  /** Read "Terkirim" in the same round trip. Default: false. */
  readonly withSentCount?: boolean;
  /** Read the per-status counts for the chips. Default: false. */
  readonly withStatusCounts?: boolean;
}

export type SaveGuestOutcome =
  | { readonly kind: "saved" }
  | { readonly kind: "not_found" }
  | {
      readonly kind: "invalid";
      readonly fieldErrors: FieldErrors<GuestInputField>;
    };

export type SaveGroupOutcome =
  | { readonly kind: "saved" }
  | { readonly kind: "not_found" }
  | {
      readonly kind: "invalid";
      readonly fieldErrors: FieldErrors<GroupInputField>;
    };

/** Outcome of changes without a form of fields: RSVP, sesi acara, bulk edits. */
export type GuestChangeOutcome =
  | { readonly kind: "saved"; readonly count: number }
  | { readonly kind: "not_found" }
  | { readonly kind: "invalid"; readonly message: string };

export type SaveShareMessageOutcome =
  | { readonly kind: "saved" }
  | { readonly kind: "not_found" }
  | { readonly kind: "invalid"; readonly message: string };

export type ImportGuestsOutcome =
  | { readonly kind: "not_found" }
  | {
      readonly kind: "imported";
      readonly importedCount: number;
      /** Lines that were skipped, including numbers already on the guest list. */
      readonly issues: readonly ImportIssue[];
      readonly truncated: boolean;
    };

export type AddGuestNamesOutcome =
  | { readonly kind: "not_found" }
  | { readonly kind: "invalid"; readonly message: string }
  | {
      readonly kind: "added";
      readonly addedCount: number;
      /** Already on the guest list (same name), so not added again. */
      readonly existingCount: number;
      /** Longer than a link can carry; left out. */
      readonly tooLong: readonly string[];
      /** Added without a number: what followed the comma was not one. */
      readonly invalidPhones: readonly string[];
      readonly truncated: boolean;
    };

function firstMessage(error: { issues: readonly { message: string }[] }) {
  return error.issues[0]?.message ?? "Isian tidak valid.";
}

/** Spreadsheet rows as sent by the browser: text cells only, size-limited. */
function rowsFrom(input: unknown): string[][] | null {
  if (!Array.isArray(input) || input.length > MAX_IMPORT_ROWS + 1) return null;
  const rows: string[][] = [];
  for (const row of input) {
    if (!Array.isArray(row) || row.length > 30) return null;
    rows.push(row.map((cell) => (typeof cell === "string" ? cell : "")));
  }
  return rows;
}

/**
 * Guest lists: the team adds, imports and sends. On shared-link (Basic) invitations the
 * customer also writes the names and sends the invitations themselves.
 */
export class GuestService {
  constructor(
    private readonly invitations: ManagedInvitationRepository,
    private readonly guests: GuestRepository,
  ) {}

  async getGuestList(
    actor: Profile,
    invitationId: string,
    filter: GuestListFilter,
    groupId?: string,
    options: GuestListOptions = {},
  ): Promise<GuestList | null> {
    if (groupId) {
      // The group's id is in the URL, so its name (the guest filter) is resolved first.
      const [invitation, groups] = await Promise.all([
        this.findManagedInvitation(actor, invitationId),
        this.guests.listGroups(invitationId),
      ]);
      if (!invitation) return null;
      const group = groups.find((item) => item.id === groupId);
      if (!group) return null;
      const page = await this.guests.list(
        invitationId,
        this.toListQuery(filter, group.name),
      );
      return { invitation, page, groups };
    }

    // One round trip: guests are fetched alongside the ownership check (RLS already limits
    // them to this user) and discarded if the invitation is not theirs.
    const {
      withGroups = true,
      withSentCount = false,
      withStatusCounts = false,
    } = options;
    const [invitation, page, groups, sentCount, totalCount, statusCounts] =
      await Promise.all([
        this.findManagedInvitation(actor, invitationId),
        this.guests.list(
          invitationId,
          this.toListQuery(filter, normalizeGroupName(filter.groupName ?? "")),
        ),
        withGroups ? this.guests.listGroups(invitationId) : [],
        withSentCount ? this.guests.countSent(invitationId) : undefined,
        withSentCount ? this.guests.countAll(invitationId) : undefined,
        withStatusCounts ? this.guests.countByStatus(invitationId) : undefined,
      ]);
    if (!invitation) return null;
    return {
      invitation,
      page,
      groups,
      ...(sentCount === undefined ? {} : { sentCount }),
      ...(totalCount === undefined ? {} : { totalCount }),
      ...(statusCounts === undefined ? {} : { statusCounts }),
    };
  }

  private toListQuery(
    filter: GuestListFilter,
    groupName: string | null,
  ): GuestListQuery {
    return {
      search: toGuestSearch(filter.search),
      groupName,
      status: filter.status,
      delivery: filter.delivery,
      category: filter.category,
      ...(filter.ids && filter.ids.length > 0 ? { ids: filter.ids } : {}),
      page: filter.page,
      pageSize: GUESTS_PAGE_SIZE,
    };
  }

  /** "Ekspor": every guest of the invitation. */
  async exportGuests(
    actor: Profile,
    invitationId: string,
  ): Promise<readonly GuestView[] | null> {
    const invitation = await this.findForTeam(actor, invitationId);
    return invitation ? this.guests.listAll(invitationId) : null;
  }

  /** The "Terkirim" step of the send funnel. */
  async countSent(
    actor: Profile,
    invitationId: string,
  ): Promise<number | null> {
    const invitation = await this.findManagedInvitation(actor, invitationId);
    return invitation ? this.guests.countSent(invitationId) : null;
  }

  addGuest(
    actor: Profile,
    invitationId: string,
    input: unknown,
  ): Promise<SaveGuestOutcome> {
    return this.saveGuest(actor, invitationId, null, input);
  }

  updateGuest(
    actor: Profile,
    invitationId: string,
    guestId: string,
    input: unknown,
  ): Promise<SaveGuestOutcome> {
    return this.saveGuest(actor, invitationId, guestId, input);
  }

  async deleteGuest(
    actor: Profile,
    invitationId: string,
    guestId: string,
  ): Promise<boolean> {
    const invitation = await this.findForTeam(actor, invitationId);
    return invitation ? this.guests.delete(invitationId, guestId) : false;
  }

  /** "Detail Tamu" → RSVP, filled in by the team. */
  async saveGuestRsvp(
    actor: Profile,
    invitationId: string,
    guestId: string,
    input: unknown,
  ): Promise<GuestChangeOutcome> {
    const parsed = guestRsvpInputSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", message: firstMessage(parsed.error) };
    }
    return this.change(actor, invitationId, async () =>
      (await this.guests.setRsvp(invitationId, guestId, parsed.data)) ? 1 : 0,
    );
  }

  /** "Detail Tamu" → Sesi Acara. */
  async saveGuestSessions(
    actor: Profile,
    invitationId: string,
    guestId: string,
    input: unknown,
  ): Promise<GuestChangeOutcome> {
    const parsed = sessionInputSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", message: firstMessage(parsed.error) };
    }
    return this.change(actor, invitationId, async () =>
      (await this.guests.setEvents(invitationId, guestId, parsed.data)) ? 1 : 0,
    );
  }

  /** "Edit Informasi Tamu" for the ticked guests. */
  async editGuests(
    actor: Profile,
    invitationId: string,
    input: unknown,
  ): Promise<GuestChangeOutcome> {
    const parsed = guestBulkEditSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", message: firstMessage(parsed.error) };
    }
    const { ids, changeGroup, groupName, changeCategory, category } =
      parsed.data;
    const patch: GuestPatch = {
      ...(changeGroup ? { groupName } : {}),
      ...(changeCategory ? { category } : {}),
    };
    return this.change(actor, invitationId, () =>
      this.guests.updateMany(invitationId, ids, patch),
    );
  }

  /** "Kirim WhatsApp" (manual): WhatsApp was opened with the invitation for these guests. */
  async markInvitationsSent(
    actor: Profile,
    invitationId: string,
    input: unknown,
  ): Promise<GuestChangeOutcome> {
    const parsed = guestIdsInputSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", message: firstMessage(parsed.error) };
    }
    return this.change(
      actor,
      invitationId,
      () => this.guests.markInvitationsSent(invitationId, parsed.data.ids),
      "sender",
    );
  }

  /** "Hapus" for the ticked guests. */
  async deleteGuests(
    actor: Profile,
    invitationId: string,
    input: unknown,
  ): Promise<GuestChangeOutcome> {
    const parsed = guestIdsInputSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", message: firstMessage(parsed.error) };
    }
    return this.change(
      actor,
      invitationId,
      () => this.guests.deleteMany(invitationId, parsed.data.ids),
      "sender",
    );
  }

  /** "Tambah Grup" (groupId null) or "Ubah" a group, with its sesi acara. */
  async saveGroup(
    actor: Profile,
    invitationId: string,
    groupId: string | null,
    input: unknown,
  ): Promise<SaveGroupOutcome> {
    const invitation = await this.findForTeam(actor, invitationId);
    if (!invitation) {
      return { kind: "not_found" };
    }
    const parsed = groupInputSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", fieldErrors: toFieldErrors(parsed.error) };
    }
    const fields = {
      name: parsed.data.name,
      description: parsed.data.description,
      eventTitles: parsed.data.sessions,
      primaryEventTitle: parsed.data.primaryEventTitle,
      rsvp: parsed.data.rsvp,
    };
    const result = groupId
      ? await this.guests.updateGroup(invitationId, groupId, fields)
      : await this.guests.createGroup(invitationId, fields);
    switch (result) {
      case "saved":
        return { kind: "saved" };
      case "duplicate":
        return {
          kind: "invalid",
          fieldErrors: { name: DUPLICATE_GROUP_MESSAGE },
        };
      case "not_found":
        return { kind: "not_found" };
    }
  }

  async deleteGroup(
    actor: Profile,
    invitationId: string,
    groupId: string,
  ): Promise<boolean> {
    const invitation = await this.findForTeam(actor, invitationId);
    return invitation ? this.guests.deleteGroup(invitationId, groupId) : false;
  }

  /** "Bagikan": the WhatsApp message template with [nama] and [link-undangan]. */
  async saveShareMessage(
    actor: Profile,
    invitationId: string,
    input: unknown,
  ): Promise<SaveShareMessageOutcome> {
    const parsed = shareMessageSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", message: firstMessage(parsed.error) };
    }
    const invitation = await this.findForSender(actor, invitationId);
    if (!invitation) {
      return { kind: "not_found" };
    }
    await this.invitations.updateShareMessage(invitation.id, parsed.data);
    return { kind: "saved" };
  }

  /**
   * Rows of a spreadsheet the team checked in "Tinjau Tamu". They are parsed again here:
   * the browser's preview is only a preview. Guests without a group get `groupName`.
   */
  async importGuestRows(
    actor: Profile,
    invitationId: string,
    input: unknown,
    groupName: string | null,
  ): Promise<ImportGuestsOutcome | { readonly kind: "invalid" }> {
    const rows = rowsFrom(input);
    if (!rows) {
      return { kind: "invalid" };
    }
    const invitation = await this.findForTeam(actor, invitationId);
    if (!invitation) {
      return { kind: "not_found" };
    }
    return this.importParsed(
      invitationId,
      parseGuestRows(rows),
      normalizeGroupName(groupName ?? ""),
    );
  }

  /**
   * "Tulis nama tamu" (shared-link invitations): one guest per line. Names already on the
   * list are skipped, so pasting the same list twice adds nobody twice.
   */
  async addGuestNames(
    actor: Profile,
    invitationId: string,
    input: { readonly names: unknown; readonly salutation: unknown },
  ): Promise<AddGuestNamesOutcome> {
    const text = typeof input.names === "string" ? input.names : "";
    const salutation =
      typeof input.salutation === "string" ? input.salutation : "";
    if (!isGuestSalutation(salutation)) {
      return { kind: "invalid", message: "Pilih sapaan dari daftar." };
    }
    const parsed = parseGuestNames(text, salutation);
    if (parsed.names.length === 0) {
      return {
        kind: "invalid",
        message:
          parsed.tooLong.length > 0
            ? "Nama terlalu panjang. Maksimal 60 karakter per nama."
            : "Tulis minimal satu nama tamu, satu nama per baris.",
      };
    }
    const invitation = await this.findForSender(actor, invitationId);
    if (!invitation) {
      return { kind: "not_found" };
    }
    const existing = await this.guests.listNames(invitationId);
    const fresh = parsed.guests.filter(
      (guest) => !existing.has(guest.name.toLowerCase()),
    );
    if (fresh.length > 0) {
      await this.guests.insertMany(
        invitationId,
        fresh.map(({ name, phoneNumber }) => ({
          name,
          phoneNumber,
          groupName: null,
          email: null,
          description: null,
          category: "regular" as const,
          sortCode: null,
        })),
      );
    }
    return {
      kind: "added",
      addedCount: fresh.length,
      existingCount: parsed.names.length - fresh.length,
      tooLong: parsed.tooLong,
      invalidPhones: parsed.invalidPhones,
      truncated: parsed.truncated,
    };
  }

  /** The owner of a Basic invitation uploads their guest list from Excel. */
  async importGuestRowsForOwner(
    actor: Profile,
    invitationId: string,
    input: unknown,
    groupName: string | null,
  ): Promise<ImportGuestsOutcome | { readonly kind: "invalid" }> {
    const rows = rowsFrom(input);
    if (!rows) {
      return { kind: "invalid" };
    }
    // Medium and Pro guest lists are kept by the team.
    const invitation = await this.findForSender(actor, invitationId);
    if (!invitation) {
      return { kind: "not_found" };
    }
    return this.importParsed(
      invitationId,
      parseGuestRows(rows),
      normalizeGroupName(groupName ?? ""),
    );
  }

  private async importParsed(
    invitationId: string,
    parsed: ParsedGuestList,
    defaultGroup: string | null,
  ): Promise<ImportGuestsOutcome> {
    const existingPhones = await this.guests.listPhoneNumbers(invitationId);
    const issues: ImportIssue[] = [...parsed.issues];
    const toInsert = parsed.guests.filter((guest) => {
      if (guest.phoneNumber && existingPhones.has(guest.phoneNumber)) {
        issues.push({
          line: guest.line,
          text: `${guest.name}, ${guest.phoneNumber}`,
          problem: "duplicate_phone",
        });
        return false;
      }
      return true;
    });

    if (toInsert.length > 0) {
      await this.guests.insertMany(
        invitationId,
        toInsert.map(({ line: _line, ...guest }) => ({
          ...guest,
          groupName: guest.groupName ?? defaultGroup,
        })),
      );
    }
    return {
      kind: "imported",
      importedCount: toInsert.length,
      issues: issues.toSorted((a, b) => a.line - b.line),
      truncated: parsed.truncated,
    };
  }

  private async change(
    actor: Profile,
    invitationId: string,
    apply: () => Promise<number>,
    who: "team" | "sender" = "team",
  ): Promise<GuestChangeOutcome> {
    const invitation =
      who === "team"
        ? await this.findForTeam(actor, invitationId)
        : await this.findForSender(actor, invitationId);
    if (!invitation) {
      return { kind: "not_found" };
    }
    const count = await apply();
    return count > 0 ? { kind: "saved", count } : { kind: "not_found" };
  }

  private async saveGuest(
    actor: Profile,
    invitationId: string,
    guestId: string | null,
    input: unknown,
  ): Promise<SaveGuestOutcome> {
    const invitation = await this.findForTeam(actor, invitationId);
    if (!invitation) {
      return { kind: "not_found" };
    }
    const parsed = guestInputSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", fieldErrors: toFieldErrors(parsed.error) };
    }
    const fields = parsed.data;

    if (fields.phoneNumber) {
      const owner = (await this.guests.listPhoneNumbers(invitationId)).get(
        fields.phoneNumber,
      );
      if (owner && owner !== guestId) {
        return {
          kind: "invalid",
          fieldErrors: { phoneNumber: DUPLICATE_PHONE_MESSAGE },
        };
      }
    }

    if (guestId === null) {
      await this.guests.insertMany(invitationId, [fields]);
      return { kind: "saved" };
    }
    const updated = await this.guests.update(invitationId, guestId, fields);
    return updated ? { kind: "saved" } : { kind: "not_found" };
  }

  /** Guest lists are kept by the team (see canEditInvitationContent). */
  private async findForTeam(
    actor: Profile,
    invitationId: string,
  ): Promise<ManagedInvitation | null> {
    return canEditInvitationContent(actor)
      ? this.findManagedInvitation(actor, invitationId)
      : null;
  }

  /**
   * Who may write names, send and remove guests: the team, and on shared-link (Basic)
   * invitations also the owner, who sends the invitations themselves.
   */
  private async findForSender(
    actor: Profile,
    invitationId: string,
  ): Promise<ManagedInvitation | null> {
    const invitation = await this.findManagedInvitation(actor, invitationId);
    if (!invitation) {
      return null;
    }
    return canEditInvitationContent(actor) ||
      opensWithoutGuestToken(invitation.linkMode)
      ? invitation
      : null;
  }

  /** RLS already hides other customers' invitations; this keeps the rule explicit. */
  private async findManagedInvitation(
    actor: Profile,
    invitationId: string,
  ): Promise<ManagedInvitation | null> {
    const invitation = await this.invitations.findById(invitationId);
    if (!invitation) {
      return null;
    }
    return canManageInvitation(actor, invitation.ownerId) ? invitation : null;
  }
}
