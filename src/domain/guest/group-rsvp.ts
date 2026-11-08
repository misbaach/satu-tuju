/** "Sesi Acara & RSVP" settings that apply to one guest group. */
export interface GroupRsvpSettings {
  /** How many guests may answer through the personal RSVP; null is unlimited. */
  readonly quota: number | null;
  /** Ask for an email or WhatsApp number on the RSVP form. */
  readonly showContactForm: boolean;
  readonly question: string;
  readonly paxQuestion: string;
  /** "Jumlah maksimal orang setiap undangan". */
  readonly maxPax: number;
  /** "Template teks untuk dibagikan": the message template key. */
  readonly templateKey: string | null;
}

export const MAX_GROUP_RSVP_QUOTA = 10_000;
export const MAX_GROUP_RSVP_QUESTION = 200;
export const MAX_GROUP_RSVP_TEMPLATE_KEY = 100;

export const DEFAULT_GROUP_RSVP: GroupRsvpSettings = {
  quota: null,
  showContactForm: false,
  question: "Apakah kamu akan hadir?",
  paxQuestion: "Jumlah tamu yang datang termasuk kamu?",
  maxPax: 2,
  templateKey: null,
};

/** Validates a stored JSONB value; bad or missing keys fall back to the defaults. */
export function groupRsvpFrom(value: unknown): GroupRsvpSettings {
  const record =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {};
  const text = (key: keyof GroupRsvpSettings, fallback: string) =>
    typeof record[key] === "string" && (record[key] as string).trim() !== ""
      ? (record[key] as string)
      : fallback;
  const quota = record.quota;
  return {
    quota:
      typeof quota === "number" &&
      Number.isInteger(quota) &&
      quota >= 0 &&
      quota <= MAX_GROUP_RSVP_QUOTA
        ? quota
        : null,
    showContactForm:
      typeof record.showContactForm === "boolean"
        ? record.showContactForm
        : DEFAULT_GROUP_RSVP.showContactForm,
    question: text("question", DEFAULT_GROUP_RSVP.question),
    paxQuestion: text("paxQuestion", DEFAULT_GROUP_RSVP.paxQuestion),
    maxPax:
      typeof record.maxPax === "number" &&
      Number.isInteger(record.maxPax) &&
      record.maxPax >= 1 &&
      record.maxPax <= 10
        ? record.maxPax
        : DEFAULT_GROUP_RSVP.maxPax,
    templateKey:
      typeof record.templateKey === "string" &&
      (record.templateKey as string).trim() !== ""
        ? (record.templateKey as string)
        : null,
  };
}
