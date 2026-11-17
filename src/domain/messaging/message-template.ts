import {
  TIME_ZONE_OFFSETS,
  type TimeZone,
} from "@/domain/invitation/brief-limits";
import {
  COUPLE_PLACEHOLDER,
  DATE_PLACEHOLDER,
  LINK_PLACEHOLDER,
  NAME_PLACEHOLDER,
  TIME_PLACEHOLDER,
  VENUE_PLACEHOLDER,
} from "./share-message";

/** What a WhatsApp template is for. */
export const MESSAGE_KINDS = ["invitation", "reminder", "thank_you"] as const;
export type MessageKind = (typeof MESSAGE_KINDS)[number];

export const MESSAGE_KIND_LABELS: Readonly<Record<MessageKind, string>> = {
  invitation: "Undangan",
  reminder: "Reminder",
  thank_you: "Terima kasih",
};

/** WhatsApp's own limits for a template message. */
export const MESSAGE_LIMITS = {
  title: 60,
  chars: 512,
  lines: 10,
  /** A template can be changed this many times before it must be copied. */
  edits: 5,
} as const;

export const MESSAGE_VARIABLES = [
  "judul",
  "nama",
  "nama_kedua_mempelai",
  "tanggal",
  "jam",
  "lokasi",
  "link_undangan",
] as const;
export type MessageVariable = (typeof MESSAGE_VARIABLES)[number];

export const MESSAGE_VARIABLE_LABELS: Readonly<
  Record<MessageVariable, string>
> = {
  judul: "Judul template",
  nama: "Nama tamu",
  nama_kedua_mempelai: "Nama kedua mempelai",
  tanggal: "Tanggal acara utama",
  jam: "Jam acara utama",
  lokasi: "Lokasi acara utama",
  link_undangan: "Link undangan tamu",
};

export type MessageValues = Readonly<Record<MessageVariable, string>>;

/** Values for a preview: a sample guest, and a marker where the customer's data is missing. */
export function previewValues(
  base: Omit<MessageValues, "judul" | "nama" | "link_undangan">,
  title: string,
): MessageValues {
  return {
    judul: title || "[judul]",
    nama: "Nama Tamu",
    nama_kedua_mempelai: base.nama_kedua_mempelai || "[nama kedua mempelai]",
    tanggal: base.tanggal || "[tanggal acara]",
    jam: base.jam || "[jam acara]",
    lokasi: base.lokasi || "[lokasi acara]",
    link_undangan: "https://undangan.id/u/contoh/abc123",
  };
}

const VARIABLE_PATTERN = /\{\{\s*([a-z_]+)\s*\}\}/g;

function isVariable(name: string): name is MessageVariable {
  return (MESSAGE_VARIABLES as readonly string[]).includes(name);
}

/** The message one guest receives: {{variables}}, and the customer's [nama], [link-undangan], ... */
export function renderMessage(body: string, values: MessageValues): string {
  return body
    .replace(VARIABLE_PATTERN, (match, name: string) =>
      isVariable(name) ? values[name] : match,
    )
    .replaceAll(NAME_PLACEHOLDER, values.nama)
    .replaceAll(LINK_PLACEHOLDER, values.link_undangan)
    .replaceAll(COUPLE_PLACEHOLDER, values.nama_kedua_mempelai)
    .replaceAll(DATE_PLACEHOLDER, values.tanggal)
    .replaceAll(TIME_PLACEHOLDER, values.jam)
    .replaceAll(VENUE_PLACEHOLDER, values.lokasi);
}

/** Problems that stop a template from being saved, worded for the team. */
export function messageProblems(body: string): string[] {
  const problems: string[] = [];
  const text = body.replace(/\r\n?/g, "\n");
  if (text.trim() === "") problems.push("Konten wajib diisi.");
  if (text.length > MESSAGE_LIMITS.chars) {
    problems.push(`Maksimal ${MESSAGE_LIMITS.chars} karakter.`);
  }
  if (text.split("\n").length > MESSAGE_LIMITS.lines) {
    problems.push(
      `Maksimal ${MESSAGE_LIMITS.lines} baris (termasuk baris kosong).`,
    );
  }
  const unknown = [...text.matchAll(VARIABLE_PATTERN)]
    .map((match) => match[1] ?? "")
    .filter((name) => !isVariable(name));
  if (unknown.length > 0) {
    problems.push(
      `Variabel tidak dikenal: ${[...new Set(unknown)].map((name) => `{{${name}}}`).join(", ")}.`,
    );
  }
  return problems;
}

export interface BuiltinTemplate {
  /** "builtin:<name>", stored as a schedule's template. */
  readonly key: string;
  readonly kind: MessageKind;
  readonly title: string;
  readonly body: string;
}

const lines = (...parts: string[]) => parts.join("\n");

/** Ready-made templates for every invitation; the team can add their own. */
export const BUILTIN_TEMPLATES: readonly BuiltinTemplate[] = [
  {
    key: "builtin:invitation-formal",
    kind: "invitation",
    title: "Undangan Formal",
    body: lines(
      "*{{judul}}*",
      "Yth. Bapak/Ibu/Saudara/i *{{nama}}*,",
      "",
      "Tanpa mengurangi rasa hormat, kami mengundang Anda ke pernikahan {{nama_kedua_mempelai}} pada {{tanggal}}, pukul {{jam}}, di {{lokasi}}.",
      "",
      "Info lengkap dan konfirmasi kehadiran:",
      "{{link_undangan}}",
      "",
      "Merupakan kehormatan bagi kami atas kehadiran dan doa restunya. Terima kasih.",
    ),
  },
  {
    key: "builtin:invitation-islami",
    kind: "invitation",
    title: "Undangan Islami",
    body: lines(
      "*{{judul}}*",
      "Assalamu'alaikum Wr. Wb.",
      "",
      "Yth. *{{nama}}*, dengan memohon rahmat Allah SWT kami mengundang Bapak/Ibu/Saudara/i ke pernikahan {{nama_kedua_mempelai}} pada {{tanggal}}, pukul {{jam}}, di {{lokasi}}.",
      "",
      "Info lengkap: {{link_undangan}}",
      "",
      "Merupakan kebahagiaan bagi kami apabila berkenan hadir dan memberikan doa restu.",
      "Wassalamu'alaikum Wr. Wb.",
    ),
  },
  {
    key: "builtin:invitation-nasrani",
    kind: "invitation",
    title: "Undangan Nasrani",
    body: lines(
      "*{{judul}}*",
      "Salam damai dalam kasih Kristus.",
      "",
      "Yth. *{{nama}}*, dengan sukacita kami mengundang Bapak/Ibu/Saudara/i ke pemberkatan dan resepsi pernikahan {{nama_kedua_mempelai}} pada {{tanggal}}, pukul {{jam}}, di {{lokasi}}.",
      "",
      "Info lengkap: {{link_undangan}}",
      "",
      "Kehadiran dan doa Bapak/Ibu/Saudara/i merupakan berkat bagi kami. Tuhan memberkati.",
    ),
  },
  {
    key: "builtin:invitation-hindu",
    kind: "invitation",
    title: "Undangan Hindu",
    body: lines(
      "*{{judul}}*",
      "Om Swastiastu",
      "",
      "Yth. *{{nama}}*, atas asung kertha wara nugraha Ida Sang Hyang Widhi Wasa, kami mengundang Bapak/Ibu/Saudara/i ke upacara pernikahan {{nama_kedua_mempelai}} pada {{tanggal}}, pukul {{jam}}, di {{lokasi}}.",
      "",
      "Info lengkap: {{link_undangan}}",
      "",
      "Merupakan kebahagiaan bagi kami apabila berkenan hadir dan memberikan doa restu.",
      "Om Shanti Shanti Shanti Om",
    ),
  },
  {
    key: "builtin:invitation-english",
    kind: "invitation",
    title: "Invitation (English)",
    body: lines(
      "*{{judul}}*",
      "Dear *{{nama}}*,",
      "",
      "We would love you to celebrate the wedding of {{nama_kedua_mempelai}} on {{tanggal}}, {{jam}}, at {{lokasi}}.",
      "",
      "Details and RSVP: {{link_undangan}}",
      "",
      "Thank you, and we hope to see you there.",
    ),
  },
  {
    key: "builtin:reminder-formal",
    kind: "reminder",
    title: "Reminder Formal",
    body: lines(
      "*{{judul}}*",
      "Yth. *{{nama}}*,",
      "",
      "Kami mengingatkan kembali pernikahan {{nama_kedua_mempelai}} pada {{tanggal}}, pukul {{jam}}, di {{lokasi}}.",
      "",
      "Undangan dan peta lokasi: {{link_undangan}}",
      "",
      "Sampai jumpa di hari bahagia kami. Terima kasih.",
    ),
  },
  {
    key: "builtin:reminder-english",
    kind: "reminder",
    title: "Reminder English",
    body: lines(
      "*{{judul}}*",
      "Dear *{{nama}}*,",
      "",
      "We're getting closer to the big day! A reminder of the wedding of {{nama_kedua_mempelai}} on {{tanggal}}, {{jam}}, at {{lokasi}}.",
      "",
      "Invitation and map: {{link_undangan}}",
      "",
      "Thank you for being a part of our love story.",
    ),
  },
  {
    key: "builtin:thank-you-formal",
    kind: "thank_you",
    title: "Terima Kasih Formal",
    body: lines(
      "*{{judul}}*",
      "Yth. *{{nama}}*,",
      "",
      "Terima kasih atas kehadiran dan doa restunya di pernikahan kami. Kehadiran Anda melengkapi kebahagiaan kami.",
      "",
      "Kenangan acara: {{link_undangan}}",
      "",
      "Salam hangat,",
      "{{nama_kedua_mempelai}}",
    ),
  },
  {
    key: "builtin:thank-you-english",
    kind: "thank_you",
    title: "Thank You (English)",
    body: lines(
      "*{{judul}}*",
      "Dear *{{nama}}*,",
      "",
      "Thank you for celebrating with us and for your prayers. Your presence made our day complete.",
      "",
      "Memories of the day: {{link_undangan}}",
      "",
      "With love,",
      "{{nama_kedua_mempelai}}",
    ),
  },
];

/** The message the team starts from when sharing an invitation. */
export const DEFAULT_SHARE_MESSAGE =
  BUILTIN_TEMPLATES.find(
    (template) => template.key === "builtin:invitation-formal",
  )?.body ?? "";

export interface MessageEvent {
  readonly title: string;
  readonly date: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly timeZone: TimeZone;
  readonly venue: string;
  readonly main: boolean;
  readonly private: boolean;
}

/** "Acara utama": the one reminders, {{tanggal}}, {{jam}} and {{lokasi}} refer to. */
export function mainEventOf<Event extends MessageEvent>(
  events: readonly Event[],
): Event | undefined {
  const shown = events.filter((event) => !event.private && event.date);
  return shown.find((event) => event.main) ?? shown[0];
}

/** "08:00 – 10:00 WIB", or "08:00 WIB – selesai". */
export function eventTimeText(event: MessageEvent): string {
  if (!event.startTime) return "";
  return `${event.startTime} – ${event.endTime || "selesai"} ${event.timeZone}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * When a scheduled message is due: `offsetDays` before the main event (reminder) or after
 * it (thank you), at `sendTime` in the event's time zone. Null without an event date.
 */
export function scheduleDueAt(
  event: Pick<MessageEvent, "date" | "timeZone"> | undefined,
  kind: "reminder" | "thank_you",
  offsetDays: number,
  sendTime: string,
): Date | null {
  if (!event?.date) return null;
  const time = sendTime.slice(0, 5);
  const base = Date.parse(
    `${event.date}T${time}:00${TIME_ZONE_OFFSETS[event.timeZone]}`,
  );
  if (Number.isNaN(base)) return null;
  const days = kind === "reminder" ? -offsetDays : offsetDays;
  return new Date(base + days * DAY_MS);
}

/** "H-3 | 20:45" (reminder) or "H+1 | 10:00" (thank you). */
export function scheduleLabel(
  kind: "reminder" | "thank_you",
  offsetDays: number,
  sendTime: string,
): string {
  const sign = kind === "reminder" ? "-" : "+";
  return `H${sign}${offsetDays} | ${sendTime.slice(0, 5)}`;
}
