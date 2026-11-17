import { z } from "zod";
import type {
  GuestRepository,
  GuestView,
  ManagedInvitation,
  ManagedInvitationRepository,
} from "@/application/guest/guest-repository";
import type { Profile } from "@/domain/account/profile";
import { packageScope } from "@/domain/catalog/package-scope";
import {
  canEditInvitationContent,
  canManageInvitation,
} from "@/domain/invitation/invitation-access";
import {
  BUILTIN_TEMPLATES,
  MESSAGE_KINDS,
  MESSAGE_LIMITS,
  messageProblems,
} from "@/domain/messaging/message-template";
import type {
  MessageTemplate,
  MessagingRepository,
  ScheduledMessage,
  ScheduleKind,
} from "./messaging-repository";

export type MessagingOutcome =
  | { readonly kind: "saved"; readonly count: number }
  | { readonly kind: "not_found" }
  | {
      readonly kind: "invalid";
      readonly message: string;
      readonly fieldErrors?: Readonly<Record<string, string>>;
    };

export interface ScheduleBook {
  readonly invitation: ManagedInvitation;
  /** Guests who said they are coming: the ones reminded and thanked. */
  readonly guests: readonly GuestView[];
  readonly schedules: ReadonlyMap<string, ScheduledMessage>;
  readonly templates: readonly MessageTemplate[];
}

const templateSchema = z.object({
  kind: z.enum(MESSAGE_KINDS),
  title: z
    .string()
    .trim()
    .min(1, "Judul wajib diisi.")
    .max(
      MESSAGE_LIMITS.title,
      `Judul maksimal ${MESSAGE_LIMITS.title} karakter.`,
    ),
  body: z
    .string()
    .transform((body) => body.replace(/\r\n?/g, "\n").trim())
    .superRefine((body, context) => {
      for (const problem of messageProblems(body)) {
        context.addIssue({ code: "custom", message: problem });
      }
    }),
});

const scheduleSchema = z.object({
  kind: z.enum(["reminder", "thank_you"]),
  all: z.boolean(),
  guestIds: z.array(z.uuid()).max(5000).default([]),
  offsetDays: z.coerce
    .number()
    .int()
    .min(0, "Minimal 0 hari.")
    .max(30, "Maksimal 30 hari."),
  sendTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Jam tidak valid, contoh 20:45."),
  templateKey: z.string().min(1, "Pilih template."),
});

const guestChoiceSchema = z.object({
  kind: z.enum(["reminder", "thank_you"]),
  guestIds: z.array(z.uuid()).min(1, "Pilih tamu terlebih dahulu.").max(5000),
});

function firstMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Isian tidak valid.";
}

/**
 * "Template WhatsApp" and "Atur Jadwal" (reminders and thank-you messages). The team keeps
 * them; until WhatsApp sends by itself, due messages are sent by hand and marked as sent.
 */
export class MessagingService {
  constructor(
    private readonly invitations: ManagedInvitationRepository,
    private readonly guests: GuestRepository,
    private readonly messaging: MessagingRepository,
  ) {}

  async listTemplates(
    actor: Profile,
    invitationId: string,
  ): Promise<readonly MessageTemplate[] | null> {
    return (await this.findForTeam(actor, invitationId))
      ? this.messaging.listTemplates(invitationId)
      : null;
  }

  async saveTemplate(
    actor: Profile,
    invitationId: string,
    templateId: string | null,
    input: unknown,
  ): Promise<MessagingOutcome> {
    const parsed = templateSchema.safeParse(input);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "body");
        fieldErrors[field] ??= issue.message;
      }
      return {
        kind: "invalid",
        message: "Periksa isian yang ditandai.",
        fieldErrors,
      };
    }
    if (!(await this.findForTeam(actor, invitationId))) {
      return { kind: "not_found" };
    }
    const { kind, title, body } = parsed.data;
    if (templateId) {
      const updated = await this.messaging.updateTemplate(
        invitationId,
        templateId,
        { title, body },
      );
      return updated ? { kind: "saved", count: 1 } : { kind: "not_found" };
    }
    await this.messaging.createTemplate(invitationId, { kind, title, body });
    return { kind: "saved", count: 1 };
  }

  async deleteTemplate(
    actor: Profile,
    invitationId: string,
    templateId: string,
  ): Promise<boolean> {
    return (await this.findForTeam(actor, invitationId))
      ? this.messaging.deleteTemplate(invitationId, templateId)
      : false;
  }

  /** Everything "Atur Jadwal" shows for reminders or thank-you messages. */
  async getScheduleBook(
    actor: Profile,
    invitationId: string,
    kind: ScheduleKind,
  ): Promise<ScheduleBook | null> {
    const invitation = await this.findForTeam(actor, invitationId);
    if (!invitation) {
      return null;
    }
    const [guests, schedules, templates] = await Promise.all([
      this.guests.listAll(invitationId),
      this.messaging.listSchedules(invitationId, kind),
      this.messaging.listTemplates(invitationId),
    ]);
    return {
      invitation,
      guests: guests.filter((guest) => guest.rsvp?.status === "attending"),
      schedules: new Map(
        schedules.map((schedule) => [schedule.guestId, schedule]),
      ),
      templates,
    };
  }

  /** "Pengaturan": n days before / after at a time, with a template, for all or the ticked. */
  async schedule(
    actor: Profile,
    invitationId: string,
    input: unknown,
  ): Promise<MessagingOutcome> {
    const parsed = scheduleSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", message: firstMessage(parsed.error) };
    }
    const book = await this.getScheduleBook(
      actor,
      invitationId,
      parsed.data.kind,
    );
    if (!book) {
      return { kind: "not_found" };
    }
    // "Smart reminder" is a Pro feature (price list); Basic and Medium cannot schedule.
    if (!packageScope(book.invitation.featureKeys).smartReminder) {
      return {
        kind: "invalid",
        message: "Smart reminder hanya untuk paket Pro.",
      };
    }
    const { kind, all, guestIds, offsetDays, sendTime, templateKey } =
      parsed.data;
    if (!this.templateFits(templateKey, kind, book.templates)) {
      return { kind: "invalid", message: "Pilih template yang tersedia." };
    }
    // Only guests on the list; the ones already sent to are left alone.
    const chosen = new Set(guestIds);
    const targets = book.guests
      .filter((guest) => all || chosen.has(guest.id))
      .filter((guest) => !book.schedules.get(guest.id)?.sentAt)
      .map((guest) => guest.id);
    if (targets.length === 0) {
      return {
        kind: "invalid",
        message: "Tidak ada tamu yang bisa dijadwalkan.",
      };
    }
    const count = await this.messaging.saveSchedules(
      invitationId,
      kind,
      targets,
      { offsetDays, sendTime, templateKey },
    );
    return { kind: "saved", count };
  }

  /** "Reset" the ticked guests' schedules. */
  async resetSchedules(
    actor: Profile,
    invitationId: string,
    input: unknown,
  ): Promise<MessagingOutcome> {
    const parsed = guestChoiceSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", message: firstMessage(parsed.error) };
    }
    if (!(await this.findForTeam(actor, invitationId))) {
      return { kind: "not_found" };
    }
    const count = await this.messaging.deleteSchedules(
      invitationId,
      parsed.data.kind,
      parsed.data.guestIds,
    );
    return { kind: "saved", count };
  }

  /** "Kirim WA" on a due message: WhatsApp opened, so it counts as sent. */
  async markSent(
    actor: Profile,
    invitationId: string,
    kind: ScheduleKind,
    guestId: string,
  ): Promise<boolean> {
    return (await this.findForTeam(actor, invitationId))
      ? this.messaging.markSent(invitationId, kind, guestId)
      : false;
  }

  private templateFits(
    key: string,
    kind: ScheduleKind,
    templates: readonly MessageTemplate[],
  ): boolean {
    return (
      BUILTIN_TEMPLATES.some(
        (template) => template.key === key && template.kind === kind,
      ) ||
      templates.some(
        (template) => template.id === key && template.kind === kind,
      )
    );
  }

  /** Messages are sent by the team (see canEditInvitationContent). */
  private async findForTeam(
    actor: Profile,
    invitationId: string,
  ): Promise<ManagedInvitation | null> {
    if (!canEditInvitationContent(actor)) return null;
    const invitation = await this.invitations.findById(invitationId);
    return invitation && canManageInvitation(actor, invitation.ownerId)
      ? invitation
      : null;
  }
}
