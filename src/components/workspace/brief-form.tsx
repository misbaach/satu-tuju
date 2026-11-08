"use client";

import Link from "next/link";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import type { FormActionState } from "@/app/_shared/action-state";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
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
    <section id={`section-${who}`} className="scroll-mt-24 space-y-3">
      <h3 className="text-base font-bold text-ink">{title}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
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
        <Field
          label="Instagram (tanpa @)"
          name={`${who}Instagram`}
          defaultValue={person.instagram}
        />
      </div>
      <Field
        label="Bio"
        name={`${who}Bio`}
        multiline
        rows={3}
        defaultValue={person.bio}
      />
      <Checkbox
        name={`${who}ShowParents`}
        label="Tampilkan nama orang tua"
        defaultChecked={person.showParents}
      />
    </section>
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
        <SelectField
          name={`event-${index}-timeZone`}
          label="Zona waktu"
          defaultValue={event.timeZone}
          options={TIME_ZONES.map((zone) => ({ value: zone, label: zone }))}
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
      <Field
        label="Keterangan"
        name={`event-${index}-description`}
        multiline
        rows={2}
        defaultValue={event.description}
      />
      <div className="flex flex-wrap gap-x-5 gap-y-1">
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
        <Checkbox name={`event-${index}-remove`} label="Hapus acara ini" />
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
      <Checkbox name={`gift-${index}-remove`} label="Hapus rekening ini" />
    </div>
  );
}

function AdvancedFields({
  brief,
  errors,
  open = false,
}: {
  readonly brief: InvitationBriefInput;
  readonly errors: Readonly<Record<string, string>>;
  readonly open?: boolean;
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
      open={open}
      className="scroll-mt-24 rounded-xl border-2 border-line"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
        <span>Tampilan, galeri & ucapan</span>
        <span className="text-ink-soft">Opsional</span>
      </summary>
      <div className="space-y-5 border-t border-line p-3">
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
export function BriefForm({
  invitationId,
  brief,
  action,
  submitLabel = "Simpan data customer",
  guestBookHref,
}: {
  readonly invitationId: string;
  readonly brief: InvitationBriefInput;
  readonly action: (
    state: FormActionState,
    formData: FormData,
  ) => Promise<FormActionState>;
  readonly submitLabel?: string;
  /** Customers upload guests on the guest-book page, not in this form. */
  readonly guestBookHref?: string;
}) {
  const [state, formAction] = useActionState(action, IDLE);
  const errors = state.fieldErrors ?? {};
  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [dirty, setDirty] = useState(false);
  const [restored, setRestored] = useState(false);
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
  }, [draftKey]);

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
  }, [state.result, draftKey, toast]);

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

  return (
    <form
      ref={formRef}
      action={formAction}
      onChange={persistDraft}
      className="space-y-6"
    >
      <input type="hidden" name="invitationId" value={invitationId} />
      <input type="hidden" name="eventCount" value={eventSlots.length} />
      <input type="hidden" name="giftCount" value={giftSlots.length} />

      <p className="text-sm text-ink-soft">
        <span className="text-danger">*</span> Wajib diisi. Perubahan disimpan
        sebagai draf di perangkat ini saat kamu mengetik.
      </p>

      {restored && dirty ? (
        <p className="text-xs text-accent" aria-live="polite">
          Draf dari perangkat dipulihkan. Tekan Simpan untuk mengirimnya ke tim.
        </p>
      ) : null}

      {state.result ? (
        <FormAlert tone={state.result.ok ? "success" : "error"}>
          {state.result.message}
        </FormAlert>
      ) : null}
      {state.fieldErrors && Object.keys(state.fieldErrors).length > 0 ? (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          className="space-y-1 rounded-lg border-2 border-danger bg-danger/5 p-3 text-sm text-danger outline-none"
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

      <div className="grid gap-6 lg:grid-cols-2">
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

      <section
        id="section-couple"
        className="scroll-mt-24 space-y-4 border-t border-line pt-6"
      >
        <h3 className="text-base font-bold text-ink">Bagian mempelai</h3>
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
        <div className="flex flex-wrap gap-x-5 gap-y-1">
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
      </section>

      <section
        id="section-events"
        className="scroll-mt-24 space-y-4 border-t border-line pt-6"
      >
        <h3 className="text-base font-bold text-ink">Acara</h3>
        <p className="text-sm text-ink-soft">
          Minimal satu acara. Kolom bertanda{" "}
          <span className="text-danger">*</span> wajib diisi.
        </p>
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
        {eventSlots.map((event, index) => {
          const hasError = Object.keys(errors).some((field) =>
            field.startsWith(`events.${index}.`),
          );
          return (
            <details
              key={`event-slot-${index + 1}`}
              open={index === 0 || hasError}
              className="rounded-xl border-2 border-line"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                <span>Acara {index + 1}</span>
                <span className="truncate text-ink-soft">
                  {event.title || "Belum diisi"}
                </span>
              </summary>
              <div className="border-t border-line p-3">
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
      </section>

      <section
        id="section-rsvp"
        className="scroll-mt-24 space-y-4 border-t border-line pt-6"
      >
        <h3 className="text-base font-bold text-ink">RSVP</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Jumlah maksimal orang"
            name="rsvpMaxPax"
            type="number"
            min={1}
            max={10}
            defaultValue={brief.rsvp.maxPax}
          />
          <div className="flex items-end">
            <Checkbox
              name="rsvpShow"
              label="Tampilkan RSVP"
              defaultChecked={brief.rsvp.show}
            />
          </div>
        </div>
      </section>

      <section
        id="section-gifts"
        className="scroll-mt-24 space-y-4 border-t border-line pt-6"
      >
        <h3 className="text-base font-bold text-ink">Hadiah</h3>
        {giftSlots.map((account, index) => {
          const hasError = Object.keys(errors).some((field) =>
            field.startsWith(`giftAccounts.${index}.`),
          );
          return (
            <details
              key={`gift-slot-${index + 1}`}
              open={index === 0 || hasError}
              className="rounded-xl border-2 border-line"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                <span>Rekening {index + 1}</span>
                <span className="truncate text-ink-soft">
                  {account.bank || "Belum diisi"}
                </span>
              </summary>
              <div className="border-t border-line p-3">
                <GiftFields index={index} account={account} errors={errors} />
              </div>
            </details>
          );
        })}
        <Field
          label="Alamat hadiah"
          name="giftAddress"
          multiline
          rows={2}
          defaultValue={brief.giftAddress}
        />
      </section>

      <AdvancedFields brief={brief} errors={errors} open={advancedHasError} />

      <section
        id="section-other"
        className="scroll-mt-24 space-y-4 border-t border-line pt-6"
      >
        <h3 className="text-base font-bold text-ink">Lainnya</h3>
        <Field
          label="Cerita"
          name="story"
          multiline
          rows={4}
          defaultValue={brief.story}
        />
        {guestBookHref ? (
          <div className="space-y-2 rounded-lg border-2 border-line bg-muted p-4 text-sm text-ink-soft">
            <input type="hidden" name="guestList" value={brief.guestList} />
            <p className="font-semibold text-ink">
              Daftar tamu diunggah di halaman daftar tamu
            </p>
            <p>
              Supaya tidak terduplikasi dan bisa dipakai tim untuk membuat link
              personal, isi daftar tamu di halaman terpisah.
            </p>
            <Link href={guestBookHref} className={BUTTON_CLASSES.secondary}>
              Buka daftar tamu
            </Link>
          </div>
        ) : (
          <Field
            label="Daftar tamu"
            name="guestList"
            multiline
            rows={6}
            defaultValue={brief.guestList}
          />
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Lagu (judul / catatan)"
            name="music"
            defaultValue={brief.music}
          />
          <Field label="Catatan" name="notes" defaultValue={brief.notes} />
        </div>
      </section>

      <div className="w-full sm:max-w-xs">
        <SubmitButton pendingLabel="Menyimpan…">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
