import type { GuestView } from "@/application/guest/guest-repository";
import type {
  MessageTemplate,
  ScheduledMessage,
  ScheduleKind,
} from "@/application/messaging/messaging-repository";
import {
  BUILTIN_TEMPLATES,
  type MessageEvent,
  renderMessage,
  scheduleDueAt,
  scheduleLabel,
} from "@/domain/messaging/message-template";
import type { MessageBase } from "@/domain/messaging/message-values";
import type { ScheduleRow, TemplateOption } from "./schedule-board";

/** The team's own templates of this kind first, then the built-in ones. */
export function templatesFor(
  kind: ScheduleKind,
  own: readonly MessageTemplate[],
): TemplateOption[] {
  return [
    ...own
      .filter((template) => template.kind === kind)
      .map(({ id: key, title, body }) => ({ key, title, body })),
    ...BUILTIN_TEMPLATES.filter((template) => template.kind === kind),
  ];
}

export interface ScheduleRowsInput {
  readonly kind: ScheduleKind;
  readonly guests: readonly GuestView[];
  readonly schedules: ReadonlyMap<string, ScheduledMessage>;
  readonly templates: readonly TemplateOption[];
  /** The main event; without its date nothing is due yet. */
  readonly event: MessageEvent | undefined;
  readonly base: MessageBase;
  /** The link a guest receives, for the message text. */
  readonly linkFor: (guest: GuestView) => string;
  /** Read once by the caller, so every row is judged against the same moment. */
  readonly now: number;
}

/** One row per guest: not scheduled, scheduled, due, or sent, with the message. */
export function scheduleRows({
  kind,
  guests,
  schedules,
  templates,
  event,
  base,
  linkFor,
  now,
}: ScheduleRowsInput): ScheduleRow[] {
  const templateOf = (key: string) =>
    templates.find((template) => template.key === key);

  return guests.map((guest) => {
    const identity = {
      guestId: guest.id,
      sortCode: guest.sortCode,
      name: guest.name,
      phoneNumber: guest.phoneNumber,
    };
    const schedule = schedules.get(guest.id);
    if (!schedule) {
      return {
        ...identity,
        status: "none",
        label: null,
        templateTitle: null,
        at: null,
        message: null,
      };
    }
    const template = templateOf(schedule.templateKey);
    const due = scheduleDueAt(
      event,
      kind,
      schedule.offsetDays,
      schedule.sendTime,
    );
    const link = linkFor(guest);
    return {
      ...identity,
      status: schedule.sentAt
        ? "sent"
        : due && due.getTime() <= now
          ? "due"
          : "scheduled",
      label: scheduleLabel(kind, schedule.offsetDays, schedule.sendTime),
      templateTitle: template?.title ?? "Template terhapus",
      at: schedule.sentAt ?? due?.toISOString() ?? null,
      message: template
        ? renderMessage(template.body, {
            ...base,
            judul: template.title,
            nama: guest.name,
            link_undangan: link,
          })
        : null,
    };
  });
}
