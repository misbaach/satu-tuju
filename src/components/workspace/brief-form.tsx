"use client";

import { useRouter } from "next/navigation";
import {
  type ReactNode,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { FormActionState } from "@/app/_shared/action-state";
import { buttonClass } from "@/components/ui/button-styles";
import { FormAlert } from "@/components/ui/form-alert";
import { Field, INPUT } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import {
  BRIEF_LIMITS,
  EMPTY_EVENT,
  EVENT_ICONS,
  type EventIcon,
  type InvitationBriefInput,
  TIME_ZONES,
} from "@/domain/invitation/brief-limits";

const IDLE: FormActionState = {};

const EVENT_ICON_LABELS: Readonly<Record<EventIcon, string>> = {
  none: "Tanpa ikon",
  rings: "Cincin",
  mosque: "Masjid",
  church: "Gereja",
  cheers: "Bersulang",
  flower: "Bunga",
};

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
function fieldLabel(field: string): string {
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

/** Where the summary link should point. */
function fieldSection(field: string): string {
  if (field.startsWith("groom.")) return "section-groom";
  if (field.startsWith("bride.")) return "section-bride";
  if (field.startsWith("couple.")) return "section-couple";
  if (field.startsWith("events.") || field === "events")
    return "section-events";
  if (field.startsWith("giftAccounts.") || field === "giftAddress") {
    return "section-gifts";
  }
  if (
    field.startsWith("rsvp.") ||
    field.startsWith("opening.") ||
    field.startsWith("cover.") ||
    field.startsWith("gallery.") ||
    field.startsWith("videos.") ||
    field.startsWith("wishes.")
  ) {
    return "section-advanced";
  }
  return "section-other";
}

function Checkbox({
  name,
  label,
  defaultChecked,
}: {
  readonly name: string;
  readonly label: string;
  readonly defaultChecked?: boolean;
}) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="size-5 accent-ink"
      />
      {label}
    </label>
  );
}

function SelectField({
  name,
  label,
  defaultValue,
  options,
}: {
  readonly name: string;
  readonly label: string;
  readonly defaultValue: string;
  readonly options: readonly {
    readonly value: string;
    readonly label: string;
  }[];
}) {
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-ink-soft">
        {label}
      </label>
      <select id={id} name={name} defaultValue={defaultValue} className={INPUT}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function PersonFields({
  who,
  title,
  person,
  errors,
}: {
  readonly who: "groom" | "bride";
  readonly title: string;
  readonly person: InvitationBriefInput["groom"];
  readonly errors: Readonly<Record<string, string>>;
}) {
  return (
    <div id={`section-${who}`} className="scroll-mt-24 space-y-3">
      <h3 className="text-[15px] font-bold text-ink">{title}</h3>
      <Field
        label="Nama panggilan"
        name={`${who}Nickname`}
        defaultValue={person.nickname}
        error={errors[`${who}.nickname`]}
        required
      />
      <Field
        label="Nama lengkap"
        name={`${who}FullName`}
        defaultValue={person.fullName}
        error={errors[`${who}.fullName`]}
        required
      />
      <Field
        label="Orang tua"
        name={`${who}Parents`}
        defaultValue={person.parents}
      />
      <Checkbox
        name={`${who}ShowParents`}
        label="Tampilkan nama orang tua"
        defaultChecked={person.showParents}
      />
      <Field
        label="Instagram (tanpa @)"
        name={`${who}Instagram`}
        defaultValue={person.instagram}
      />
      <Field
        label="Bio"
        name={`${who}Bio`}
        multiline
        rows={3}
        defaultValue={person.bio}
      />
    </div>
  );
}

function EventFields({
  index,
  event,
  errors,
  required = false,
}: {
  readonly index: number;
  readonly event: InvitationBriefInput["events"][number];
  readonly errors: Readonly<Record<string, string>>;
  readonly required?: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Nama acara"
          name={`event-${index}-title`}
          defaultValue={event.title}
          error={errors[`events.${index}.title`]}
          required={required}
        />
        <Field
          label="Tanggal"
          name={`event-${index}-date`}
          type="date"
          defaultValue={event.date}
          error={errors[`events.${index}.date`]}
          required={required}
        />
        <Field
          label="Jam mulai"
          name={`event-${index}-startTime`}
          type="time"
          defaultValue={event.startTime}
          error={errors[`events.${index}.startTime`]}
          required={required}
        />
        <Field
          label="Jam selesai"
          name={`event-${index}-endTime`}
          type="time"
          defaultValue={event.endTime}
        />
        <Field
          label="Tempat"
          name={`event-${index}-venue`}
          defaultValue={event.venue}
          error={errors[`events.${index}.venue`]}
          required={required}
        />
        <Field
          label="Link Maps (https://)"
          name={`event-${index}-mapsUrl`}
          defaultValue={event.mapsUrl}
          error={errors[`events.${index}.mapsUrl`]}
        />
      </div>
      <Field
        label="Alamat"
        name={`event-${index}-address`}
        multiline
        rows={2}
        defaultValue={event.address}
      />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <Checkbox
          name={`event-${index}-main`}
          label="Acara utama"
          defaultChecked={event.main}
        />
        <Checkbox
          name={`event-${index}-private`}
          label="Khusus keluarga"
          defaultChecked={event.private}
        />
        <details className="group ml-auto min-w-0 basis-full sm:basis-auto">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-medium text-info [&::-webkit-details-marker]:hidden">
            Opsi lanjutan: zona waktu, ikon, keterangan
            <span
              aria-hidden="true"
              className="transition-transform group-open:rotate-180"
            >
              ▾
            </span>
          </summary>
          <div className="mt-2 space-y-3 rounded-xl border border-line bg-surface p-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                name={`event-${index}-timeZone`}
                label="Zona waktu"
                defaultValue={event.timeZone}
                options={TIME_ZONES.map((zone) => ({
                  value: zone,
                  label: zone,
                }))}
              />
              <SelectField
                name={`event-${index}-icon`}
                label="Ikon"
                defaultValue={event.icon}
                options={EVENT_ICONS.map((icon) => ({
                  value: icon,
                  label: EVENT_ICON_LABELS[icon],
                }))}
              />
            </div>
            <Field
              label="Keterangan"
              name={`event-${index}-description`}
              multiline
              rows={2}
              defaultValue={event.description}
            />
          </div>
        </details>
      </div>
    </div>
  );
}

function GiftFields({
  index,
  account,
  errors,
}: {
  readonly index: number;
  readonly account: InvitationBriefInput["giftAccounts"][number];
  readonly errors: Readonly<Record<string, string>>;
}) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field
          label="Bank / e-wallet"
          name={`gift-${index}-bank`}
          defaultValue={account.bank}
          error={errors[`giftAccounts.${index}.bank`]}
        />
        <Field
          label="Nomor"
          name={`gift-${index}-number`}
          defaultValue={account.number}
          error={errors[`giftAccounts.${index}.number`]}
        />
        <Field
          label="Atas nama"
          name={`gift-${index}-holder`}
          defaultValue={account.holder}
          error={errors[`giftAccounts.${index}.holder`]}
        />
      </div>
    </div>
  );
}

function AdvancedFields({
  brief,
  errors,
  open = false,
  videos,
}: {
  readonly brief: InvitationBriefInput;
  readonly errors: Readonly<Record<string, string>>;
  readonly open?: boolean;
  /** "Galeri video" is in the package (Medium, Pro). */
  readonly videos: boolean;
}) {
  const videosText = brief.videos.items
    .map((video) => (video.title ? `${video.title} | ${video.url}` : video.url))
    .join("\n");
  const videoError = Object.entries(errors).find(([key]) =>
    key.startsWith("videos."),
  )?.[1];

  return (
    <details
      id="section-advanced"
      data-brief-section="advanced"
      open={open}
      className={`group scroll-mt-24 ${FOLD_CARD}`}
    >
      <summary className={FOLD_SUMMARY}>
        <span>Tampilan, galeri & ucapan</span>
        <span className="inline-flex items-center gap-1 text-sm font-normal text-ink-soft">
          Opsional
          <span
            aria-hidden="true"
            className="transition-transform group-open:rotate-180"
          >
            ▾
          </span>
        </span>
      </summary>
      <div className="space-y-5 border-t border-line px-5 py-5">
        <section className="space-y-3">
          <h3 className="font-semibold text-ink">Sampul</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Judul sampul"
              name="coverTitle"
              defaultValue={brief.cover.title}
            />
            <Field
              label="Teks atas"
              name="coverTopText"
              defaultValue={brief.cover.topText}
            />
            <Field
              label="Teks bawah"
              name="coverBottomText"
              defaultValue={brief.cover.bottomText}
            />
          </div>
          <Checkbox
            name="coverShowLogo"
            label="Tampilkan logo"
            defaultChecked={brief.cover.showLogo}
          />
        </section>

        <section className="space-y-3">
          <h3 className="font-semibold text-ink">Layar pembuka</h3>
          <Checkbox
            name="openingShow"
            label="Tampilkan layar buka undangan"
            defaultChecked={brief.opening.show}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Judul pembuka"
              name="openingTitle"
              defaultValue={brief.opening.title}
            />
            <Field
              label="Sapaan tamu"
              name="openingGreeting"
              defaultValue={brief.opening.greeting}
            />
            <Field
              label="Teks tombol"
              name="openingButtonText"
              defaultValue={brief.opening.buttonText}
              error={errors["opening.buttonText"]}
            />
          </div>
          <Checkbox
            name="openingShowGuestName"
            label="Tampilkan nama tamu"
            defaultChecked={brief.opening.showGuestName}
          />
        </section>

        <section className="space-y-3">
          <h3 className="font-semibold text-ink">Galeri</h3>
          <Checkbox
            name="galleryShow"
            label="Tampilkan galeri"
            defaultChecked={brief.gallery.show}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Judul galeri"
              name="galleryTitle"
              defaultValue={brief.gallery.title}
            />
            <Field
              label="Intro galeri"
              name="galleryDescription"
              multiline
              rows={2}
              defaultValue={brief.gallery.description}
            />
          </div>
        </section>

        {videos ? null : (
          // Not in the package: kept as it is, so saving never erases it.
          <>
            {brief.videos.show ? (
              <input type="hidden" name="videosShow" value="on" />
            ) : null}
            <input
              type="hidden"
              name="videosTitle"
              value={brief.videos.title}
            />
            <input
              type="hidden"
              name="videosDescription"
              value={brief.videos.description}
            />
            <input type="hidden" name="videosItems" value={videosText} />
          </>
        )}
        {videos ? (
          <section className="space-y-3">
            <h3 className="font-semibold text-ink">Video</h3>
            <Checkbox
              name="videosShow"
              label="Tampilkan video"
              defaultChecked={brief.videos.show}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Judul video"
                name="videosTitle"
                defaultValue={brief.videos.title}
              />
              <Field
                label="Intro video"
                name="videosDescription"
                multiline
                rows={2}
                defaultValue={brief.videos.description}
              />
            </div>
            <Field
              label="Daftar video (satu per baris: Judul | URL YouTube)"
              name="videosItems"
              multiline
              rows={4}
              defaultValue={videosText}
              placeholder={"Prewedding | https://youtu.be/xxxxxxxxxxx"}
              error={videoError}
            />
          </section>
        ) : null}

        <section className="space-y-3">
          <h3 className="font-semibold text-ink">Ucapan</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Judul ucapan"
              name="wishesTitle"
              defaultValue={brief.wishes.title}
            />
            <Field
              label="Intro ucapan"
              name="wishesDescription"
              multiline
              rows={2}
              defaultValue={brief.wishes.description}
            />
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="font-semibold text-ink">Pertanyaan RSVP</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Pertanyaan"
              name="rsvpQuestion"
              defaultValue={brief.rsvp.question}
            />
            <Field
              label="Teks tombol hadir"
              name="rsvpAttendLabel"
              defaultValue={brief.rsvp.attendLabel}
              error={errors["rsvp.attendLabel"]}
            />
            <Field
              label="Teks tombol tidak hadir"
              name="rsvpDeclineLabel"
              defaultValue={brief.rsvp.declineLabel}
              error={errors["rsvp.declineLabel"]}
            />
          </div>
          <Checkbox
            name="rsvpShowEventChoice"
            label="Tampilkan pilihan acara"
            defaultChecked={brief.rsvp.showEventChoice}
          />
        </section>

        <p className="text-xs text-ink-soft">
          Foto sampul, foto galeri, dan dresscode tetap memakai data yang sudah
          ada.
        </p>
      </div>
    </details>
  );
}

function parseDraftEntries(raw: string): [string, string][] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry) => {
      if (!Array.isArray(entry) || entry.length !== 2) return [];
      const [name, value] = entry;
      return typeof name === "string" && typeof value === "string"
        ? [[name, value] as [string, string]]
        : [];
    });
  } catch {
    return [];
  }
}

function clearDraftControl(element: Element) {
  if (element instanceof HTMLInputElement) {
    if (element.type === "checkbox" || element.type === "radio") {
      element.checked = false;
    } else if (element.type !== "file" && element.type !== "hidden") {
      element.value = "";
    }
    return;
  }
  if (element instanceof HTMLTextAreaElement) {
    element.value = "";
    return;
  }
  if (element instanceof HTMLSelectElement) {
    for (const option of Array.from(element.options)) {
      option.selected = false;
    }
  }
}

function clearDraftControls(form: HTMLFormElement) {
  for (const element of Array.from(form.elements)) {
    clearDraftControl(element);
  }
}

function groupDraftEntries(
  entries: readonly [string, string][],
): Map<string, string[]> {
  const byName = new Map<string, string[]>();
  for (const [name, value] of entries) {
    const values = byName.get(name) ?? [];
    values.push(value);
    byName.set(name, values);
  }
  return byName;
}

function applyDraftControl(control: Element, values: readonly string[]) {
  if (control instanceof HTMLInputElement) {
    if (control.type === "checkbox" || control.type === "radio") {
      control.checked = values.includes(control.value);
    } else if (control.type !== "file" && control.type !== "hidden") {
      control.value = values[values.length - 1] ?? "";
    }
    return;
  }
  if (control instanceof HTMLTextAreaElement) {
    control.value = values[values.length - 1] ?? "";
    return;
  }
  if (control instanceof HTMLSelectElement) {
    applyDraftSelect(control, values);
  }
}

function applyDraftSelect(
  select: HTMLSelectElement,
  values: readonly string[],
) {
  if (select.multiple) {
    for (const option of Array.from(select.options)) {
      option.selected = values.includes(option.value);
    }
    return;
  }
  select.value = values[values.length - 1] ?? "";
}

function applyDraftEntries(
  form: HTMLFormElement,
  entries: readonly [string, string][],
) {
  for (const [name, values] of groupDraftEntries(entries)) {
    const controls = Array.from(
      form.querySelectorAll<HTMLElement>(`[name="${CSS.escape(name)}"]`),
    );
    for (const control of controls) {
      applyDraftControl(control, values);
    }
  }
}
/** What the package includes among the optional parts of the data. */
export interface BriefScope {
  readonly loveStory: boolean;
  readonly videoGallery: boolean;
}

const FULL_SCOPE: BriefScope = { loveStory: true, videoGallery: true };

/** Each part of the form is its own card (see the admin mockups). */
const CARD =
  "scroll-mt-24 space-y-4 rounded-2xl border border-line bg-surface p-5 sm:p-6";
const FOLD_CARD = "rounded-2xl border border-line bg-surface";
const FOLD_SUMMARY =
  "flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden";
const BOX =
  "group rounded-2xl border border-line open:border-gold/70 open:bg-gold-soft/30";
const BOX_SUMMARY =
  "flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden";

type SectionKey = "couple" | "events" | "rsvp" | "gifts" | "advanced" | "other";

/** Required fields per card: how many there are, how many are still empty. */
type RequiredCounts = Partial<
  Record<SectionKey, { readonly total: number; readonly missing: number }>
>;

/** Reads the form as it is now: every aria-required field, by the card it sits in. */
function countRequired(form: HTMLFormElement): RequiredCounts {
  const counts: Record<string, { total: number; missing: number }> = {};
  for (const field of form.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement
  >('[aria-required="true"]')) {
    const section = field.closest<HTMLElement>("[data-brief-section]")?.dataset
      .briefSection;
    if (!section) continue;
    const entry = counts[section] ?? { total: 0, missing: 0 };
    entry.total += 1;
    if (!field.value.trim()) entry.missing += 1;
    counts[section] = entry;
  }
  return counts;
}

/** "Kelengkapan data": the cards in order; optional ones never block. */
const SECTIONS: readonly {
  readonly key: SectionKey;
  readonly label: string;
  readonly optional: boolean;
}[] = [
  { key: "couple", label: "Mempelai", optional: false },
  { key: "events", label: "Acara", optional: false },
  { key: "rsvp", label: "RSVP", optional: false },
  { key: "gifts", label: "Hadiah", optional: true },
  { key: "advanced", label: "Tampilan, galeri & ucapan", optional: true },
  { key: "other", label: "Lainnya", optional: true },
];

/** The card each row of "Kelengkapan data" scrolls to. */
const SECTION_ANCHORS: Readonly<Record<SectionKey, string>> = {
  couple: "section-couple-card",
  events: "section-events",
  rsvp: "section-rsvp",
  gifts: "section-gifts",
  advanced: "section-advanced",
  other: "section-other",
};

function RequiredBadge({
  count,
  optional,
  long = false,
}: {
  readonly count:
    | { readonly total: number; readonly missing: number }
    | undefined;
  readonly optional: boolean;
  /** "4 wajib belum terisi" on the card, "4 wajib" in the side panel. */
  readonly long?: boolean;
}) {
  if (count && count.missing > 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-[#8a5a00]">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
        {count.missing} wajib{long ? " belum terisi" : ""}
      </span>
    );
  }
  if (optional) {
    return <span className="text-sm text-ink-soft">Opsional</span>;
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-status-ok-pale px-2.5 py-0.5 text-xs font-semibold text-success">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      Siap
    </span>
  );
}

function CardHeader({
  title,
  count,
  optional = false,
  children,
}: {
  readonly title: string;
  readonly count?: { readonly total: number; readonly missing: number };
  readonly optional?: boolean;
  readonly children?: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        {count && count.total > 0 ? (
          <RequiredBadge count={count} optional={optional} long />
        ) : null}
      </div>
      {children}
    </div>
  );
}

/** "Hapus acara" / "Hapus rekening": a checkbox the save reads, shaped as a button. */
function RemoveToggle({
  name,
  label,
}: {
  readonly name: string;
  readonly label: string;
}) {
  return (
    <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium text-danger transition-colors hover:bg-status-warn-soft has-checked:border-danger has-checked:bg-status-warn-soft">
      <input type="checkbox" name={name} className="size-4 accent-danger" />
      {label}
    </label>
  );
}

function CompletenessPanel({ counts }: { readonly counts: RequiredCounts }) {
  const totals = Object.values(counts).reduce(
    (sum, entry) => ({
      total: sum.total + (entry?.total ?? 0),
      missing: sum.missing + (entry?.missing ?? 0),
    }),
    { total: 0, missing: 0 },
  );
  const filled = totals.total - totals.missing;
  const percent =
    totals.total > 0 ? Math.round((filled / totals.total) * 100) : 0;
  return (
    <section
      aria-labelledby="completeness-title"
      className="rounded-2xl border border-line bg-surface p-5"
    >
      <h2 id="completeness-title" className="text-lg font-bold text-ink">
        Kelengkapan data
      </h2>
      <p className="mt-1 flex justify-between gap-2 text-sm">
        <span className="text-ink-soft">Kolom wajib terisi</span>
        <span
          className="font-semibold text-ink tabular-nums"
          aria-live="polite"
        >
          {filled} dari {totals.total}
        </span>
      </p>
      <div
        role="progressbar"
        aria-label="Kolom wajib terisi"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-gold transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ul className="mt-3">
        {SECTIONS.map((section) => (
          <li key={section.key}>
            <a
              href={`#${SECTION_ANCHORS[section.key]}`}
              className="flex min-h-11 items-center justify-between gap-2 border-t border-line text-[15px] text-ink hover:underline hover:underline-offset-4"
            >
              {section.label}
              <RequiredBadge
                count={counts[section.key]}
                optional={section.optional}
              />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * "Data undangan", filled in by the team from what the customer sent over WhatsApp.
 * The guest list itself is kept on the guest page, not here.
 */
export function BriefForm({
  invitationId,
  brief,
  action,
  submitLabel = "Simpan data undangan",
  scope = FULL_SCOPE,
  editorHref,
  aside,
}: {
  readonly invitationId: string;
  readonly brief: InvitationBriefInput;
  readonly action: (
    state: FormActionState,
    formData: FormData,
  ) => Promise<FormActionState>;
  readonly submitLabel?: string;
  /** Parts of the data only some packages use (Love Story, videos). */
  readonly scope?: BriefScope;
  /** "Simpan & lanjut ke Editor": where to go after a successful save. */
  readonly editorHref?: string;
  /** Panels under "Kelengkapan data" (customer, guests). */
  readonly aside?: ReactNode;
}) {
  const [state, formAction] = useActionState(action, IDLE);
  const errors = state.fieldErrors ?? {};
  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [dirty, setDirty] = useState(false);
  const [restored, setRestored] = useState(false);
  const [counts, setCounts] = useState<RequiredCounts>({});
  const nextRef = useRef<"stay" | "editor">("stay");
  const router = useRouter();
  const { toast } = useToast();
  const draftKey = `undangan-brief:${invitationId}`;
  const eventSlots = Array.from(
    { length: Math.min(brief.events.length + 1, BRIEF_LIMITS.events) },
    (_, index) => brief.events[index] ?? EMPTY_EVENT,
  );
  const giftSlots = Array.from(
    {
      length: Math.min(
        brief.giftAccounts.length + 1,
        BRIEF_LIMITS.giftAccounts,
      ),
    },
    (_, index) =>
      brief.giftAccounts[index] ?? { bank: "", number: "", holder: "" },
  );

  // Restore the draft saved on this device, so switching tabs does not lose edits.
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(draftKey);
    } catch {
      return;
    }
    if (!raw) return;
    const entries = parseDraftEntries(raw);
    if (entries.length === 0) return;
    clearDraftControls(form);
    applyDraftEntries(form, entries);
    setRestored(true);
    setDirty(true);
    setCounts(countRequired(form));
  }, [draftKey]);

  // The first count, before anything is typed.
  useEffect(() => {
    if (formRef.current) setCounts(countRequired(formRef.current));
  }, []);

  // Persist the draft locally while typing; the server only receives it on submit.
  const persistDraft = () => {
    const form = formRef.current;
    if (!form) return;
    const entries: [string, string][] = [];
    for (const [name, value] of new FormData(form).entries()) {
      if (typeof value === "string") entries.push([name, value]);
    }
    try {
      window.localStorage.setItem(draftKey, JSON.stringify(entries));
    } catch {
      // Private mode or full storage: the form still works, just without drafts.
    }
    setDirty(true);
    setCounts(countRequired(form));
  };

  // A successful server save clears the local draft.
  useEffect(() => {
    if (!state.result?.ok) return;
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      // Nothing to clean up.
    }
    setDirty(false);
    setRestored(false);
    toast(state.result.message);
    if (nextRef.current === "editor" && editorHref) {
      nextRef.current = "stay";
      router.push(editorHref);
    }
  }, [state.result, draftKey, toast, editorHref, router]);

  useEffect(() => {
    if (!state.fieldErrors || Object.keys(state.fieldErrors).length === 0) {
      return;
    }
    summaryRef.current?.focus();
    summaryRef.current?.scrollIntoView({ block: "nearest" });
  }, [state.fieldErrors]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const advancedHasError = Object.keys(errors).some(
    (field) => fieldSection(field) === "section-advanced",
  );
  const otherHasError = Object.keys(errors).some(
    (field) => fieldSection(field) === "section-other",
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <form
        ref={formRef}
        action={formAction}
        onChange={persistDraft}
        onSubmit={(event) => {
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          nextRef.current =
            submitter?.getAttribute("data-next") === "editor"
              ? "editor"
              : "stay";
        }}
        className="@container min-w-0 space-y-5"
      >
        <input type="hidden" name="invitationId" value={invitationId} />
        <input type="hidden" name="eventCount" value={eventSlots.length} />
        <input type="hidden" name="giftCount" value={giftSlots.length} />
        <input type="hidden" name="guestList" value={brief.guestList} />

        {restored && dirty ? (
          <p
            className="rounded-xl bg-gold-soft/70 px-4 py-2.5 text-sm text-[#5c4300]"
            aria-live="polite"
          >
            Draf dari perangkat ini dipulihkan. Tekan Simpan agar tersimpan.
          </p>
        ) : null}

        {/* Success shows as a bubble (toast, see the effect above); errors stay here. */}
        {state.result && !state.result.ok ? (
          <FormAlert tone="error">{state.result.message}</FormAlert>
        ) : null}
        {state.fieldErrors && Object.keys(state.fieldErrors).length > 0 ? (
          <div
            ref={summaryRef}
            tabIndex={-1}
            role="alert"
            className="space-y-1 rounded-2xl border border-danger bg-danger/5 p-4 text-sm text-danger outline-none"
          >
            <p className="font-semibold">Periksa isian berikut:</p>
            <ul className="space-y-1">
              {Object.entries(state.fieldErrors).map(([field, message]) => (
                <li key={field}>
                  <a
                    href={`#${fieldSection(field)}`}
                    className="font-medium underline underline-offset-2"
                  >
                    {fieldLabel(field)}
                  </a>
                  : {message}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <section
          id="section-couple-card"
          data-brief-section="couple"
          className={CARD}
        >
          <CardHeader title="Mempelai" count={counts.couple} />
          <div className="grid gap-6 @2xl:grid-cols-2">
            <PersonFields
              who="groom"
              title="Mempelai pria"
              person={brief.groom}
              errors={errors}
            />
            <PersonFields
              who="bride"
              title="Mempelai wanita"
              person={brief.bride}
              errors={errors}
            />
          </div>
          <div
            id="section-couple"
            className="scroll-mt-24 space-y-3 border-t border-line pt-5"
          >
            <h3 className="text-[15px] font-bold text-ink">
              Tampilan bagian mempelai
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Judul"
                name="coupleTitle"
                defaultValue={brief.couple.title}
              />
              <Field
                label="Sub-judul"
                name="coupleSubtitle"
                defaultValue={brief.couple.subtitle}
              />
            </div>
            <div className="flex flex-wrap gap-x-5">
              <Checkbox
                name="coupleBrideFirst"
                label="Nama mempelai wanita duluan"
                defaultChecked={brief.couple.brideFirst}
              />
              <Checkbox
                name="coupleShowPhotos"
                label="Tampilkan foto profil"
                defaultChecked={brief.couple.showPhotos}
              />
            </div>
          </div>
        </section>

        <section
          id="section-events"
          data-brief-section="events"
          className={CARD}
        >
          <CardHeader title="Acara" count={counts.events}>
            <p className="text-sm text-ink-soft">
              Minimal satu acara. Kolom bertanda{" "}
              <span className="text-danger">*</span> wajib diisi.
            </p>
          </CardHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Judul bagian acara"
              name="eventsSectionTitle"
              defaultValue={brief.eventsSection.title}
            />
            <Field
              label="Intro bagian acara"
              name="eventsSectionDescription"
              defaultValue={brief.eventsSection.description}
            />
          </div>
          <div className="space-y-3">
            {eventSlots.map((event, index) => {
              const hasError = Object.keys(errors).some((field) =>
                field.startsWith(`events.${index}.`),
              );
              return (
                <details
                  key={`event-slot-${index + 1}`}
                  open={index === 0 || hasError}
                  className={BOX}
                >
                  <summary className={BOX_SUMMARY}>
                    <span className="truncate">
                      Acara {index + 1}
                      {event.title ? ` · ${event.title}` : ""}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-sm font-normal text-ink-soft">
                      {event.title ? null : "Belum diisi"}
                      <span
                        aria-hidden="true"
                        className="transition-transform group-open:rotate-180"
                      >
                        ▾
                      </span>
                    </span>
                  </summary>
                  <div className="space-y-3 px-4 pb-4">
                    {event.title ? (
                      <div className="flex justify-end">
                        <RemoveToggle
                          name={`event-${index}-remove`}
                          label="Hapus acara"
                        />
                      </div>
                    ) : null}
                    <EventFields
                      index={index}
                      event={event}
                      errors={errors}
                      required={index === 0}
                    />
                  </div>
                </details>
              );
            })}
          </div>
        </section>

        <section id="section-rsvp" data-brief-section="rsvp" className={CARD}>
          <CardHeader title="RSVP" />
          <div className="grid items-end gap-3 sm:grid-cols-2">
            <Field
              label="Jumlah maksimal orang"
              name="rsvpMaxPax"
              type="number"
              min={1}
              max={10}
              defaultValue={brief.rsvp.maxPax}
            />
            <Checkbox
              name="rsvpShow"
              label="Tampilkan RSVP"
              defaultChecked={brief.rsvp.show}
            />
          </div>
        </section>

        <section id="section-gifts" data-brief-section="gifts" className={CARD}>
          <CardHeader title="Hadiah" />
          <div className="space-y-3">
            {giftSlots.map((account, index) => {
              const hasError = Object.keys(errors).some((field) =>
                field.startsWith(`giftAccounts.${index}.`),
              );
              return (
                <details
                  key={`gift-slot-${index + 1}`}
                  open={index === 0 || hasError || Boolean(account.bank)}
                  className="group rounded-2xl border border-line"
                >
                  <summary className={BOX_SUMMARY}>
                    <span className="truncate">
                      Rekening {index + 1}
                      {account.bank ? ` · ${account.bank}` : ""}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-sm font-normal text-ink-soft">
                      {account.bank ? null : "Belum diisi"}
                      <span
                        aria-hidden="true"
                        className="transition-transform group-open:rotate-180"
                      >
                        ▾
                      </span>
                    </span>
                  </summary>
                  <div className="space-y-3 px-4 pb-4">
                    {account.bank ? (
                      <div className="flex justify-end">
                        <RemoveToggle
                          name={`gift-${index}-remove`}
                          label="Hapus rekening"
                        />
                      </div>
                    ) : null}
                    <GiftFields
                      index={index}
                      account={account}
                      errors={errors}
                    />
                  </div>
                </details>
              );
            })}
          </div>
          <p className="text-sm text-ink-soft">
            Rekening berikutnya muncul setelah yang ini disimpan.
          </p>
          <Field
            label="Alamat hadiah"
            name="giftAddress"
            multiline
            rows={2}
            defaultValue={brief.giftAddress}
          />
        </section>

        <AdvancedFields
          brief={brief}
          errors={errors}
          open={advancedHasError}
          videos={scope.videoGallery}
        />

        <details
          id="section-other"
          data-brief-section="other"
          open={otherHasError}
          className={`group scroll-mt-24 ${FOLD_CARD}`}
        >
          <summary className={FOLD_SUMMARY}>
            <span>
              Lainnya: lagu, catatan{scope.loveStory ? ", love story" : ""}
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-normal text-ink-soft">
              Opsional
              <span
                aria-hidden="true"
                className="transition-transform group-open:rotate-180"
              >
                ▾
              </span>
            </span>
          </summary>
          <div className="space-y-4 border-t border-line px-5 py-5">
            {scope.loveStory ? (
              <Field
                label="Cerita (Love Story)"
                name="story"
                multiline
                rows={4}
                defaultValue={brief.story}
              />
            ) : (
              // Love Story is not in the package: kept as it is, never erased by a save.
              <input type="hidden" name="story" value={brief.story} />
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Lagu (judul / catatan)"
                name="music"
                defaultValue={brief.music}
              />
              <Field label="Catatan" name="notes" defaultValue={brief.notes} />
            </div>
          </div>
        </details>

        {/* Stays at the bottom of the screen: saving should not need a long scroll. */}
        <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-4 shadow-[0_8px_24px_rgb(24_20_17/0.08)]">
          <div className="min-w-0" aria-live="polite">
            <p className="text-[15px] font-semibold text-ink">
              {dirty
                ? "Ada perubahan yang belum disimpan"
                : "Belum ada perubahan"}
            </p>
            <p className="text-sm text-ink-soft">
              Isian tersimpan sebagai draf di perangkat ini sampai Anda menekan
              Simpan.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <SubmitButton
              variant="secondary"
              pendingLabel="Menyimpan…"
              className="sm:w-auto"
            >
              {submitLabel}
            </SubmitButton>
            {editorHref ? (
              <button
                type="submit"
                data-next="editor"
                className={`${buttonClass("primary")} w-full sm:w-auto`}
              >
                Simpan & lanjut ke Editor →
              </button>
            ) : null}
          </div>
        </div>
      </form>

      <aside className="space-y-4 lg:sticky lg:top-6">
        <CompletenessPanel counts={counts} />
        {aside}
      </aside>
    </div>
  );
}
