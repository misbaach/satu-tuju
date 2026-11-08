import { formatBriefDate } from "@/domain/invitation/apply-brief";
import {
  eventTimeText,
  type MessageEvent,
  type MessageValues,
  mainEventOf,
} from "./message-template";

/** The parts of the customer's data a message uses. */
export interface MessageSource {
  readonly groom: { readonly nickname: string };
  readonly bride: { readonly nickname: string };
  readonly events: readonly MessageEvent[];
}

export type MessageBase = Omit<
  MessageValues,
  "nama" | "link_undangan" | "judul"
>;

/** {{nama_kedua_mempelai}}, {{tanggal}}, {{jam}}, {{lokasi}} from the customer's data. */
export function messageBaseFrom(source: MessageSource): {
  readonly base: MessageBase;
  readonly event: MessageEvent | undefined;
} {
  const event = mainEventOf(source.events);
  const couple = [source.groom.nickname, source.bride.nickname]
    .map((name) => name.trim())
    .filter(Boolean)
    .join(" & ");
  return {
    base: {
      nama_kedua_mempelai: couple || "kedua mempelai",
      tanggal: event?.date ? formatBriefDate(event.date) : "",
      jam: event ? eventTimeText(event) : "",
      lokasi: event?.venue ?? "",
    },
    event,
  };
}
