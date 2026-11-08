import {
  type ParsedGuestList,
  parseGuestRows,
} from "@/domain/guest/guest-import";
import { briefToInput, invitationBriefSchema } from "./brief";
import {
  BRIEF_LIMITS,
  type BriefEventInput,
  EMPTY_EVENT,
  type EventIcon,
  type InvitationBriefInput,
  OPENING_EFFECTS,
  type OpeningEffect,
  TIME_ZONES,
  type TimeZone,
} from "./brief-limits";

/**
 * The Excel template customers fill in, then upload from "Isi data".
 * One workbook, three sheets: the event & couple data, the guest list, and instructions.
 */
export const TEMPLATE_SHEETS = {
  data: "Data Undangan",
  guests: "Daftar Tamu",
  guide: "Petunjuk",
} as const;

export const TEMPLATE_DATA_HEADER = [
  "Bagian",
  "Isian",
  "Nilai",
  "Panduan",
] as const;

export const TEMPLATE_GUEST_HEADER = [
  "Nomor urut",
  "Nama",
  "Deskripsi",
  "Kategori",
  "Email",
  "Whatsapp Number",
  "Grup",
] as const;

/** Sections "Acara 1".."Acara N" always exist in a fresh template. */
export const TEMPLATE_EVENT_SECTIONS = 3;

type FieldKind = "text" | "long" | "bool" | "number" | "date" | "time";

interface TemplateField {
  readonly section: string;
  readonly label: string;
  readonly hint: string;
  readonly kind: FieldKind;
  readonly read: (brief: InvitationBriefInput) => string;
  readonly write: (brief: InvitationBriefInput, value: string) => void;
}

const YES = "Ya";
const NO = "Tidak";

function pad(value: string | number): string {
  return String(value).padStart(2, "0");
}

export function templateCellText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "boolean") return value ? YES : NO;
  return String(value).trim();
}

function dateText(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}`;
  }
  const text = templateCellText(value);
  const yearFirst = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(text);
  if (yearFirst) {
    return `${yearFirst[1]}-${pad(yearFirst[2] ?? "")}-${pad(yearFirst[3] ?? "")}`;
  }
  const dayFirst = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(text);
  if (dayFirst) {
    return `${dayFirst[3]}-${pad(dayFirst[2] ?? "")}-${pad(dayFirst[1] ?? "")}`;
  }
  return text;
}

function timeText(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return `${pad(value.getUTCHours())}:${pad(value.getUTCMinutes())}`;
  }
  const text = templateCellText(value);
  const match = /^(\d{1,2})[:.](\d{2})(?::\d{2})?$/.exec(text);
  return match ? `${pad(match[1] ?? "")}:${match[2] ?? ""}` : text;
}

function templateValue(value: unknown, kind: FieldKind): string {
  if (kind === "date") return dateText(value);
  if (kind === "time") return timeText(value);
  return templateCellText(value);
}

export function templateBoolean(value: unknown): boolean | null {
  const text = templateCellText(value)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  if (text === "") return null;
  if (["ya", "y", "yes", "true", "1", "iya"].includes(text)) return true;
  if (["tidak", "tidakhadir", "no", "false", "0", "tidakada"].includes(text)) {
    return false;
  }
  return null;
}

function timeZoneOf(value: unknown): TimeZone {
  const text = templateCellText(value)
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
  return (TIME_ZONES as readonly string[]).includes(text)
    ? (text as TimeZone)
    : "WIB";
}

function openingEffectOf(value: unknown): OpeningEffect {
  const text = templateCellText(value).toLowerCase();
  return (OPENING_EFFECTS as readonly string[]).includes(text)
    ? (text as OpeningEffect)
    : "none";
}

function eventIconOf(value: unknown): EventIcon {
  const text = templateCellText(value).toLowerCase();
  return ["rings", "mosque", "church", "cheers", "flower"].includes(text)
    ? (text as EventIcon)
    : "none";
}

function personField(
  section: string,
  label: string,
  hint: string,
  read: (brief: InvitationBriefInput) => string,
  write: (brief: InvitationBriefInput, value: string) => void,
): TemplateField {
  return { section, label, hint, kind: "text", read, write };
}

function textField(
  section: string,
  label: string,
  hint: string,
  read: (brief: InvitationBriefInput) => string,
  write: (brief: InvitationBriefInput, value: string) => void,
  kind: FieldKind = "text",
): TemplateField {
  return { section, label, hint, kind, read, write };
}

function boolField(
  section: string,
  label: string,
  hint: string,
  read: (brief: InvitationBriefInput) => boolean,
  write: (brief: InvitationBriefInput, value: boolean) => void,
): TemplateField {
  return {
    section,
    label,
    hint,
    kind: "bool",
    read: (brief) => (read(brief) ? YES : NO),
    write: (brief, value) => {
      const parsed = templateBoolean(value);
      if (parsed !== null) write(brief, parsed);
    },
  };
}

function accountAt(brief: InvitationBriefInput, index: number) {
  return brief.giftAccounts[index] ?? { bank: "", number: "", holder: "" };
}

function setAccount(
  brief: InvitationBriefInput,
  index: number,
  patch: Partial<{ bank: string; number: string; holder: string }>,
) {
  const next = [...brief.giftAccounts];
  while (next.length <= index) next.push({ bank: "", number: "", holder: "" });
  next[index] = {
    ...(next[index] ?? { bank: "", number: "", holder: "" }),
    ...patch,
  };
  brief.giftAccounts = next;
}

const COUPLE_FIELDS: readonly TemplateField[] = [
  personField(
    "Mempelai Pria",
    "Nama panggilan",
    "Wajib. Contoh: Andi",
    (brief) => brief.groom.nickname,
    (brief, value) => {
      brief.groom.nickname = value;
    },
  ),
  personField(
    "Mempelai Pria",
    "Nama lengkap",
    "Wajib. Contoh: Andi Pratama",
    (brief) => brief.groom.fullName,
    (brief, value) => {
      brief.groom.fullName = value;
    },
  ),
  personField(
    "Mempelai Pria",
    "Nama orang tua",
    "Opsional. Contoh: Bapak Sutrisno & Ibu Rina",
    (brief) => brief.groom.parents,
    (brief, value) => {
      brief.groom.parents = value;
    },
  ),
  personField(
    "Mempelai Pria",
    "Instagram",
    "Opsional. Tanpa @. Contoh: andipratama",
    (brief) => brief.groom.instagram,
    (brief, value) => {
      brief.groom.instagram = value.replace(/^@/, "");
    },
  ),
  textField(
    "Mempelai Pria",
    "Bio singkat",
    "Opsional. Satu atau dua kalimat.",
    (brief) => brief.groom.bio,
    (brief, value) => {
      brief.groom.bio = value;
    },
    "long",
  ),
  personField(
    "Mempelai Wanita",
    "Nama panggilan",
    "Wajib. Contoh: Ani",
    (brief) => brief.bride.nickname,
    (brief, value) => {
      brief.bride.nickname = value;
    },
  ),
  personField(
    "Mempelai Wanita",
    "Nama lengkap",
    "Wajib. Contoh: Ani Lestari",
    (brief) => brief.bride.fullName,
    (brief, value) => {
      brief.bride.fullName = value;
    },
  ),
  personField(
    "Mempelai Wanita",
    "Nama orang tua",
    "Opsional. Contoh: Bapak Ahmad & Ibu Sari",
    (brief) => brief.bride.parents,
    (brief, value) => {
      brief.bride.parents = value;
    },
  ),
  personField(
    "Mempelai Wanita",
    "Instagram",
    "Opsional. Tanpa @. Contoh: anilestari",
    (brief) => brief.bride.instagram,
    (brief, value) => {
      brief.bride.instagram = value.replace(/^@/, "");
    },
  ),
  textField(
    "Mempelai Wanita",
    "Bio singkat",
    "Opsional. Satu atau dua kalimat.",
    (brief) => brief.bride.bio,
    (brief, value) => {
      brief.bride.bio = value;
    },
    "long",
  ),
  textField(
    "Mempelai",
    "Judul bagian",
    "Opsional. Contoh: The Wedding of",
    (brief) => brief.couple.title,
    (brief, value) => {
      brief.couple.title = value;
    },
  ),
  textField(
    "Mempelai",
    "Subjudul",
    "Opsional. Contoh: Kami mengundang Anda untuk berbagi kebahagiaan.",
    (brief) => brief.couple.subtitle,
    (brief, value) => {
      brief.couple.subtitle = value;
    },
    "long",
  ),
  boolField(
    "Mempelai",
    "Nama wanita dulu",
    "Isi Ya atau Tidak.",
    (brief) => brief.couple.brideFirst,
    (brief, value) => {
      brief.couple.brideFirst = value;
    },
  ),
  boolField(
    "Mempelai",
    "Tampilkan foto",
    "Isi Ya atau Tidak.",
    (brief) => brief.couple.showPhotos,
    (brief, value) => {
      brief.couple.showPhotos = value;
    },
  ),
];

interface EventFieldSpec {
  readonly label: string;
  readonly hint: string;
  readonly read: (event: BriefEventInput) => string;
  readonly apply: (event: BriefEventInput, value: unknown) => void;
}

const EVENT_FIELDS: readonly EventFieldSpec[] = [
  {
    label: "Jenis acara",
    hint: "Wajib. Contoh: Akad Nikah atau Resepsi",
    read: (event) => event.title,
    apply: (event, value) => {
      event.title = templateCellText(value);
    },
  },
  {
    label: "Tanggal",
    hint: "Wajib. Format YYYY-MM-DD, contoh 2026-12-12",
    read: (event) => event.date,
    apply: (event, value) => {
      event.date = dateText(value);
    },
  },
  {
    label: "Jam mulai",
    hint: "Wajib. Format HH:MM, contoh 08:00",
    read: (event) => event.startTime,
    apply: (event, value) => {
      event.startTime = timeText(value);
    },
  },
  {
    label: "Jam selesai",
    hint: "Opsional. Format HH:MM, contoh 10:00",
    read: (event) => event.endTime,
    apply: (event, value) => {
      event.endTime = timeText(value);
    },
  },
  {
    label: "Zona waktu",
    hint: "WIB, WITA, atau WIT.",
    read: (event) => event.timeZone,
    apply: (event, value) => {
      event.timeZone = timeZoneOf(value);
    },
  },
  {
    label: "Nama tempat",
    hint: "Wajib. Contoh: Gedung Serbaguna",
    read: (event) => event.venue,
    apply: (event, value) => {
      event.venue = templateCellText(value);
    },
  },
  {
    label: "Alamat",
    hint: "Opsional. Alamat lengkap tempat acara.",
    read: (event) => event.address,
    apply: (event, value) => {
      event.address = templateCellText(value);
    },
  },
  {
    label: "Link Google Maps",
    hint: "Opsional. Diawali https://",
    read: (event) => event.mapsUrl,
    apply: (event, value) => {
      event.mapsUrl = templateCellText(value);
    },
  },
  {
    label: "Deskripsi",
    hint: "Opsional. Catatan untuk tamu.",
    read: (event) => event.description,
    apply: (event, value) => {
      event.description = templateCellText(value);
    },
  },
  {
    label: "Ikon acara",
    hint: "Opsional: none, rings, mosque, church, cheers, flower.",
    read: (event) => event.icon,
    apply: (event, value) => {
      event.icon = eventIconOf(value);
    },
  },
  {
    label: "Acara utama",
    hint: "Isi Ya pada satu acara; acara ini dipakai untuk hitung mundur.",
    read: (event) => (event.main ? YES : NO),
    apply: (event, value) => {
      event.main = templateBoolean(value) === true;
    },
  },
];

const OTHER_FIELDS: readonly TemplateField[] = [
  textField(
    "Cerita & Hadiah",
    "Cerita",
    "Opsional. Cerita singkat perjalanan kalian.",
    (brief) => brief.story,
    (brief, value) => {
      brief.story = value;
    },
    "long",
  ),
  textField(
    "Cerita & Hadiah",
    "Bank 1",
    "Opsional. Contoh: BCA",
    (brief) => accountAt(brief, 0).bank,
    (brief, value) => {
      setAccount(brief, 0, { bank: value });
    },
  ),
  textField(
    "Cerita & Hadiah",
    "Nomor rekening 1",
    "Opsional. Contoh: 1234567890",
    (brief) => accountAt(brief, 0).number,
    (brief, value) => {
      setAccount(brief, 0, { number: value });
    },
  ),
  textField(
    "Cerita & Hadiah",
    "Atas nama 1",
    "Opsional. Nama pemilik rekening.",
    (brief) => accountAt(brief, 0).holder,
    (brief, value) => {
      setAccount(brief, 0, { holder: value });
    },
  ),
  textField(
    "Cerita & Hadiah",
    "Bank 2",
    "Opsional.",
    (brief) => accountAt(brief, 1).bank,
    (brief, value) => {
      setAccount(brief, 1, { bank: value });
    },
  ),
  textField(
    "Cerita & Hadiah",
    "Nomor rekening 2",
    "Opsional.",
    (brief) => accountAt(brief, 1).number,
    (brief, value) => {
      setAccount(brief, 1, { number: value });
    },
  ),
  textField(
    "Cerita & Hadiah",
    "Atas nama 2",
    "Opsional.",
    (brief) => accountAt(brief, 1).holder,
    (brief, value) => {
      setAccount(brief, 1, { holder: value });
    },
  ),
  textField(
    "Cerita & Hadiah",
    "Bank 3",
    "Opsional.",
    (brief) => accountAt(brief, 2).bank,
    (brief, value) => {
      setAccount(brief, 2, { bank: value });
    },
  ),
  textField(
    "Cerita & Hadiah",
    "Nomor rekening 3",
    "Opsional.",
    (brief) => accountAt(brief, 2).number,
    (brief, value) => {
      setAccount(brief, 2, { number: value });
    },
  ),
  textField(
    "Cerita & Hadiah",
    "Atas nama 3",
    "Opsional.",
    (brief) => accountAt(brief, 2).holder,
    (brief, value) => {
      setAccount(brief, 2, { holder: value });
    },
  ),
  textField(
    "Cerita & Hadiah",
    "Alamat kado",
    "Opsional. Alamat untuk kiriman hadiah.",
    (brief) => brief.giftAddress,
    (brief, value) => {
      brief.giftAddress = value;
    },
    "long",
  ),
  textField(
    "Lainnya",
    "Lagu",
    "Opsional. Judul lagu atau link YouTube.",
    (brief) => brief.music,
    (brief, value) => {
      brief.music = value;
    },
  ),
  textField(
    "Lainnya",
    "Catatan",
    "Opsional. Catatan tambahan untuk tim.",
    (brief) => brief.notes,
    (brief, value) => {
      brief.notes = value;
    },
    "long",
  ),
  boolField(
    "RSVP",
    "Tampilkan RSVP",
    "Isi Ya atau Tidak.",
    (brief) => brief.rsvp.show,
    (brief, value) => {
      brief.rsvp.show = value;
    },
  ),
  textField(
    "RSVP",
    "Pertanyaan",
    "Opsional. Contoh: Apakah kamu akan hadir?",
    (brief) => brief.rsvp.question,
    (brief, value) => {
      brief.rsvp.question = value;
    },
  ),
  textField(
    "RSVP",
    "Maksimal orang",
    "Isi angka, maksimal 10.",
    (brief) => String(brief.rsvp.maxPax),
    (brief, value) => {
      const parsed = Number.parseInt(value, 10);
      if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 10) {
        brief.rsvp.maxPax = parsed;
      }
    },
    "number",
  ),
  boolField(
    "RSVP",
    "Tampilkan pilihan acara",
    "Isi Ya atau Tidak.",
    (brief) => brief.rsvp.showEventChoice,
    (brief, value) => {
      brief.rsvp.showEventChoice = value;
    },
  ),
  textField(
    "Cover",
    "Judul cover",
    "Opsional. Contoh: Andi & Ani",
    (brief) => brief.cover.title,
    (brief, value) => {
      brief.cover.title = value;
    },
  ),
  textField(
    "Cover",
    "Teks atas",
    "Opsional. Contoh: Wedding Invitation",
    (brief) => brief.cover.topText,
    (brief, value) => {
      brief.cover.topText = value;
    },
  ),
  textField(
    "Cover",
    "Teks bawah",
    "Opsional. Contoh: #AndiAniForever",
    (brief) => brief.cover.bottomText,
    (brief, value) => {
      brief.cover.bottomText = value;
    },
  ),
  boolField(
    "Cover Pembuka",
    "Tampilkan",
    "Isi Ya atau Tidak.",
    (brief) => brief.opening.show,
    (brief, value) => {
      brief.opening.show = value;
    },
  ),
  textField(
    "Cover Pembuka",
    "Sapa tamu",
    "Opsional. Contoh: Kepada Yth.",
    (brief) => brief.opening.greeting,
    (brief, value) => {
      brief.opening.greeting = value;
    },
  ),
  textField(
    "Cover Pembuka",
    "Teks tombol",
    "Opsional. Contoh: Buka Undangan",
    (brief) => brief.opening.buttonText,
    (brief, value) => {
      if (value) brief.opening.buttonText = value;
    },
  ),
  boolField(
    "Cover Pembuka",
    "Tampilkan nama tamu",
    "Isi Ya atau Tidak.",
    (brief) => brief.opening.showGuestName,
    (brief, value) => {
      brief.opening.showGuestName = value;
    },
  ),
  textField(
    "Cover Pembuka",
    "Efek",
    "Opsional: none, rose, sakura, sparkle, cream, snow, white.",
    (brief) => brief.opening.effect,
    (brief, value) => {
      brief.opening.effect = openingEffectOf(value);
    },
  ),
  boolField(
    "Galeri",
    "Tampilkan",
    "Isi Ya atau Tidak.",
    (brief) => brief.gallery.show,
    (brief, value) => {
      brief.gallery.show = value;
    },
  ),
  textField(
    "Galeri",
    "Judul",
    "Opsional. Contoh: Galeri Kami",
    (brief) => brief.gallery.title,
    (brief, value) => {
      brief.gallery.title = value;
    },
  ),
  textField(
    "Galeri",
    "Deskripsi",
    "Opsional.",
    (brief) => brief.gallery.description,
    (brief, value) => {
      brief.gallery.description = value;
    },
    "long",
  ),
  textField(
    "Ucapan",
    "Judul",
    "Opsional. Contoh: Ucapan & Doa",
    (brief) => brief.wishes.title,
    (brief, value) => {
      brief.wishes.title = value;
    },
  ),
  textField(
    "Ucapan",
    "Deskripsi",
    "Opsional.",
    (brief) => brief.wishes.description,
    (brief, value) => {
      brief.wishes.description = value;
    },
    "long",
  ),
];

const ALL_FIELDS: readonly TemplateField[] = [
  ...COUPLE_FIELDS,
  ...OTHER_FIELDS,
];

function keyOf(section: string, label: string): string {
  return `${section.trim().toLowerCase()}|${label.trim().toLowerCase()}`;
}

function eventSection(index: number): string {
  return `Acara ${index + 1}`;
}

function eventRow(
  index: number,
  field: EventFieldSpec,
  event: BriefEventInput | undefined,
): readonly string[] {
  return [
    eventSection(index),
    field.label,
    event ? field.read(event) : "",
    field.hint,
  ];
}

/** The "Data Undangan" rows, already filled with what the customer sent before. */
export function buildTemplateRows(
  input: InvitationBriefInput,
): readonly (readonly string[])[] {
  const rows: string[][] = [[...TEMPLATE_DATA_HEADER]];
  for (const field of COUPLE_FIELDS) {
    rows.push([field.section, field.label, field.read(input), field.hint]);
  }
  const eventCount = Math.max(TEMPLATE_EVENT_SECTIONS, input.events.length);
  for (let index = 0; index < eventCount; index += 1) {
    const event = input.events[index];
    // The default "Akad Nikah"/"Resepsi" titles alone are not data yet: leave them blank.
    const filled = Boolean(
      event && (event.date || event.startTime || event.venue || event.address),
    );
    for (const field of EVENT_FIELDS) {
      rows.push([...eventRow(index, field, filled ? event : undefined)]);
    }
  }
  for (const field of OTHER_FIELDS) {
    rows.push([field.section, field.label, field.read(input), field.hint]);
  }
  return rows;
}

/** The "Petunjuk" sheet: short instructions, one per row. */
export function buildTemplateGuideRows(): readonly (readonly string[])[] {
  return [
    ["Cara mengisi template undangan"],
    [""],
    [
      "1. Isi kolom Nilai pada sheet Data Undangan. Jangan mengubah nama Bagian/Isian.",
    ],
    ["2. Isi nama dan nomor WhatsApp tamu pada sheet Daftar Tamu."],
    ["3. Kolom Panduan hanya berisi contoh, tidak ikut diimpor."],
    ["4. Tanggal memakai format YYYY-MM-DD (contoh 2026-12-12)."],
    ["5. Jam memakai format HH:MM (contoh 08:00)."],
    ["6. Isian Ya/Tidak memakai kata Ya atau Tidak."],
    [
      "7. Minimal satu acara wajib diisi: jenis acara, tanggal, jam mulai, dan tempat.",
    ],
    [
      "8. Foto, video, dan pengaturan lanjutan bisa dilengkapi lewat Isi data manual.",
    ],
    ["9. Setelah selesai, kembali ke halaman Isi data lalu unggah file ini."],
  ];
}

function readValues(
  rows: readonly (readonly unknown[])[],
): Map<string, unknown> | null {
  const values = new Map<string, unknown>();
  let header: { section: number; label: number; value: number } | null = null;
  for (const row of rows) {
    const cells = row.map((cell) => templateCellText(cell).toLowerCase());
    const sectionIndex = cells.indexOf("bagian");
    const labelIndex = cells.indexOf("isian");
    const valueIndex = cells.indexOf("nilai");
    if (sectionIndex !== -1 && labelIndex !== -1 && valueIndex !== -1) {
      header = { section: sectionIndex, label: labelIndex, value: valueIndex };
      continue;
    }
    if (!header) continue;
    const section = templateCellText(row[header.section]);
    const label = templateCellText(row[header.label]);
    if (!section || !label) continue;
    values.set(keyOf(section, label), row[header.value]);
  }
  return header ? values : null;
}

interface ParsedEvents {
  readonly events: BriefEventInput[] | null;
  readonly errors: readonly string[];
}

function eventIndexes(values: Map<string, unknown>): number[] {
  const indexes = new Set<number>();
  for (const key of values.keys()) {
    const match = /^acara (\d+)\|/.exec(key);
    if (match) indexes.add(Number.parseInt(match[1] ?? "", 10) - 1);
  }
  return [...indexes].sort((a, b) => a - b);
}

function eventFrom(
  values: Map<string, unknown>,
  index: number,
): BriefEventInput {
  const section = eventSection(index).toLowerCase();
  const event: BriefEventInput = { ...EMPTY_EVENT, title: "", timeZone: "WIB" };
  for (const field of EVENT_FIELDS) {
    field.apply(event, values.get(`${section}|${field.label.toLowerCase()}`));
  }
  return event;
}

function isEventFilled(event: BriefEventInput): boolean {
  return [
    event.title,
    event.date,
    event.startTime,
    event.venue,
    event.address,
    event.description,
  ].some((value) => value.trim() !== "");
}

function missingEventFields(event: BriefEventInput): string[] {
  const missing: string[] = [];
  if (!event.title) missing.push("Jenis acara");
  if (!event.date) missing.push("Tanggal");
  if (!event.startTime) missing.push("Jam mulai");
  if (!event.venue) missing.push("Nama tempat");
  return missing;
}

function parseEvents(values: Map<string, unknown>): ParsedEvents {
  const indexes = eventIndexes(values);
  if (indexes.length === 0) return { events: null, errors: [] };

  const events: BriefEventInput[] = [];
  const errors: string[] = [];
  for (const index of indexes) {
    if (index < 0 || index >= BRIEF_LIMITS.events) continue;
    const event = eventFrom(values, index);
    if (!isEventFilled(event)) continue;
    const missing = missingEventFields(event);
    if (missing.length > 0) {
      errors.push(`${eventSection(index)}: ${missing.join(", ")} wajib diisi.`);
    }
    events.push(event);
  }

  if (events.length === 0) {
    errors.push("Isi minimal satu acara pada bagian Acara 1.");
    return { events, errors };
  }
  const first = events[0];
  if (first && !events.some((event) => event.main)) first.main = true;
  return { events, errors };
}

const EVENT_LABEL_FOR_PATH: Readonly<Record<string, string>> = {
  title: "Jenis acara",
  date: "Tanggal",
  startTime: "Jam mulai",
  endTime: "Jam selesai",
  timeZone: "Zona waktu",
  venue: "Nama tempat",
  address: "Alamat",
  mapsUrl: "Link Google Maps",
  description: "Deskripsi",
  main: "Acara utama",
};

const PERSON_LABEL_FOR_PATH: Readonly<Record<string, string>> = {
  "groom.nickname": "Mempelai pria · Nama panggilan",
  "groom.fullName": "Mempelai pria · Nama lengkap",
  "bride.nickname": "Mempelai wanita · Nama panggilan",
  "bride.fullName": "Mempelai wanita · Nama lengkap",
};

function friendlyIssue(path: string, message: string): string {
  const eventMatch = /^events\.(\d+)\.([A-Za-z]+)/.exec(path);
  if (eventMatch) {
    const field = eventMatch[2] ?? "";
    const label = EVENT_LABEL_FOR_PATH[field] ?? field;
    return `${eventSection(Number.parseInt(eventMatch[1] ?? "0", 10))} · ${label}: ${message}`;
  }
  const person = PERSON_LABEL_FOR_PATH[path];
  return person ? `${person}: ${message}` : message;
}

export interface TemplateParseResult {
  readonly input: InvitationBriefInput;
  /** Empty when the file can be imported as it is. */
  readonly errors: readonly string[];
}

/**
 * Reads the "Data Undangan" sheet on top of the customer's current data, so media and
 * settings that are not in the template are kept.
 */
export function parseTemplateRows(
  rows: readonly (readonly unknown[])[],
  base: InvitationBriefInput,
): TemplateParseResult {
  const values = readValues(rows);
  if (!values) {
    return {
      input: base,
      errors: [
        "Sheet Data Undangan tidak ditemukan. Unduh template terbaru lalu coba lagi.",
      ],
    };
  }

  const input = structuredClone(base);
  const errors: string[] = [];
  for (const field of ALL_FIELDS) {
    const key = keyOf(field.section, field.label);
    if (!values.has(key)) continue;
    field.write(input, templateValue(values.get(key), field.kind));
  }

  const parsedEvents = parseEvents(values);
  if (parsedEvents.events) input.events = parsedEvents.events;
  errors.push(...parsedEvents.errors);
  input.giftAccounts = input.giftAccounts.filter(
    (account) => account.bank || account.number || account.holder,
  );

  const parsed = invitationBriefSchema.safeParse(input);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = issue.path.map(String).join(".");
      errors.push(friendlyIssue(path, issue.message));
    }
  }

  return {
    input: parsed.success ? briefToInput(parsed.data) : input,
    errors: [...new Set(errors)],
  };
}

/** Guest rows from the "Daftar Tamu" sheet, checked the same way as Impor daftar tamu. */
export function parseTemplateGuestRows(
  rows: readonly (readonly unknown[])[],
): ParsedGuestList {
  return parseGuestRows(
    rows.map((row) => row.map((cell) => templateCellText(cell))),
  );
}

/** The "Daftar Tamu" sheet, header row included. */
export function buildTemplateGuestRows(): readonly (readonly string[])[] {
  return [[...TEMPLATE_GUEST_HEADER]];
}
