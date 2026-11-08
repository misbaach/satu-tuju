import type { MessageKind } from "@/domain/messaging/message-template";

export interface MessageTemplate {
  readonly id: string;
  readonly kind: MessageKind;
  readonly title: string;
  readonly body: string;
  readonly updatedAt: string;
  /** "Batas Edit": how many changes have been made (max 5). */
  readonly editCount: number;
}

export type ScheduleKind = "reminder" | "thank_you";

export interface ScheduledMessage {
  readonly guestId: string;
  readonly kind: ScheduleKind;
  /** Before the main event (reminder) or after it (thank you). */
  readonly offsetDays: number;
  /** "20:45". */
  readonly sendTime: string;
  /** "builtin:…" or a template id. */
  readonly templateKey: string;
  readonly sentAt: string | null;
}

export interface ScheduleFields {
  readonly offsetDays: number;
  readonly sendTime: string;
  readonly templateKey: string;
}

/** WhatsApp templates and scheduled messages of one invitation (RLS: team writes). */
export interface MessagingRepository {
  listTemplates(invitationId: string): Promise<readonly MessageTemplate[]>;
  createTemplate(
    invitationId: string,
    template: Pick<MessageTemplate, "kind" | "title" | "body">,
  ): Promise<void>;
  updateTemplate(
    invitationId: string,
    templateId: string,
    template: Pick<MessageTemplate, "title" | "body">,
  ): Promise<boolean>;
  deleteTemplate(invitationId: string, templateId: string): Promise<boolean>;
  listSchedules(
    invitationId: string,
    kind: ScheduleKind,
  ): Promise<readonly ScheduledMessage[]>;
  /** Sets (or replaces) the schedule of each guest; a message already sent stays sent. */
  saveSchedules(
    invitationId: string,
    kind: ScheduleKind,
    guestIds: readonly string[],
    fields: ScheduleFields,
  ): Promise<number>;
  /** "Reset": the guests have no schedule any more. */
  deleteSchedules(
    invitationId: string,
    kind: ScheduleKind,
    guestIds: readonly string[],
  ): Promise<number>;
  markSent(
    invitationId: string,
    kind: ScheduleKind,
    guestId: string,
  ): Promise<boolean>;
}
