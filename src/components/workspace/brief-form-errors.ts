/**
 * The "Periksa isian berikut" summary of the brief form: a readable label for each server
 * field error, and the card it links to.
 */

const PERSON_FIELD_LABELS: Readonly<Record<string, string>> = {
  nickname: "nama panggilan",
  fullName: "nama lengkap",
  parents: "orang tua",
  instagram: "Instagram",
  bio: "bio",
};

const EVENT_FIELD_LABELS: Readonly<Record<string, string>> = {
  title: "nama acara",
  date: "tanggal",
  startTime: "jam mulai",
  endTime: "jam selesai",
  venue: "tempat",
  address: "alamat",
  mapsUrl: "link maps",
  description: "keterangan",
  icon: "ikon",
  timeZone: "zona waktu",
};

const GIFT_FIELD_LABELS: Readonly<Record<string, string>> = {
  bank: "bank / e-wallet",
  number: "nomor rekening",
  holder: "atas nama",
};

const SIMPLE_FIELD_LABELS: Readonly<Record<string, string>> = {
  "opening.buttonText": "Teks tombol pembuka",
  "rsvp.attendLabel": "Teks tombol hadir",
  "rsvp.declineLabel": "Teks tombol tidak hadir",
  "rsvp.maxPax": "Jumlah maksimal orang",
  "videos.items": "Daftar video",
  "cover.title": "Judul sampul",
  "gallery.title": "Judul galeri",
  guestList: "Daftar tamu",
  story: "Cerita",
  music: "Lagu",
  notes: "Catatan",
  giftAddress: "Alamat hadiah",
};

/** Human label for a server field error, e.g. "Acara 2: nama acara". */
export function fieldLabel(field: string): string {
  const person = field.match(/^(groom|bride)\.(.+)$/);
  if (person?.[2]) {
    const who = person[1] === "groom" ? "Mempelai pria" : "Mempelai wanita";
    return `${who}: ${PERSON_FIELD_LABELS[person[2]] ?? person[2]}`;
  }
  const event = field.match(/^events\.(\d+)\.(.+)$/);
  if (event?.[2]) {
    const index = Number(event[1] ?? 0) + 1;
    return `Acara ${index}: ${EVENT_FIELD_LABELS[event[2]] ?? event[2]}`;
  }
  const gift = field.match(/^giftAccounts\.(\d+)\.(.+)$/);
  if (gift?.[2]) {
    const index = Number(gift[1] ?? 0) + 1;
    return `Rekening ${index}: ${GIFT_FIELD_LABELS[gift[2]] ?? gift[2]}`;
  }
  return SIMPLE_FIELD_LABELS[field] ?? field.replaceAll(".", " ");
}

const ADVANCED_PREFIXES = [
  "rsvp.",
  "opening.",
  "cover.",
  "gallery.",
  "videos.",
  "wishes.",
] as const;

/** The id of the part of the form a field sits in (where the summary link points). */
export function fieldSection(field: string): string {
  if (field.startsWith("groom.")) return "section-groom";
  if (field.startsWith("bride.")) return "section-bride";
  if (field.startsWith("couple.")) return "section-couple";
  if (field.startsWith("events.") || field === "events") {
    return "section-events";
  }
  if (field.startsWith("giftAccounts.") || field === "giftAddress") {
    return "section-gifts";
  }
  if (ADVANCED_PREFIXES.some((prefix) => field.startsWith(prefix))) {
    return "section-advanced";
  }
  return "section-other";
}

/** Whether any error belongs to the fields under `prefix` (e.g. "events.1."). */
export function hasErrorUnder(
  errors: Readonly<Record<string, string>>,
  prefix: string,
): boolean {
  return Object.keys(errors).some((field) => field.startsWith(prefix));
}

/** Whether any error belongs to the given part of the form (see fieldSection). */
export function hasErrorIn(
  errors: Readonly<Record<string, string>>,
  section: string,
): boolean {
  return Object.keys(errors).some((field) => fieldSection(field) === section);
}
