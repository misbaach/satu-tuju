"use client";

import { type ReactNode, useId } from "react";
import { Field, INPUT } from "@/components/ui/form-field";
import {
  EVENT_ICONS,
  type EventIcon,
  type InvitationBriefInput,
  TIME_ZONES,
} from "@/domain/invitation/brief-limits";

/** The building blocks of the brief form: inputs, folds and the repeated person/event/gift fields. */

export type FieldErrors = Readonly<Record<string, string>>;

/** Each part of the form is its own card (see the admin mockups). */
export const CARD =
  "scroll-mt-24 space-y-4 rounded-2xl border border-line bg-surface p-5 sm:p-6";

const EVENT_ICON_LABELS: Readonly<Record<EventIcon, string>> = {
  none: "Tanpa ikon",
  rings: "Cincin",
  mosque: "Masjid",
  church: "Gereja",
  cheers: "Bersulang",
  flower: "Bunga",
};

/** The "▾" of a fold; it turns when the fold opens. */
export function Chevron() {
  return (
    <span
      aria-hidden="true"
      className="transition-transform group-open:rotate-180"
    >
      ▾
    </span>
  );
}

/** An optional card that starts folded ("Tampilan, galeri & ucapan", "Lainnya"). */
export function FoldCard({
  id,
  section,
  title,
  open,
  className = "space-y-4",
  children,
}: {
  readonly id: string;
  /** Its row in "Kelengkapan data". */
  readonly section: string;
  readonly title: ReactNode;
  readonly open: boolean;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  return (
    <details
      id={id}
      data-brief-section={section}
      open={open}
      className="group scroll-mt-24 rounded-2xl border border-line bg-surface"
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <span className="inline-flex items-center gap-1 text-sm font-normal text-ink-soft">
          Opsional
          <Chevron />
        </span>
      </summary>
      <div className={`${className} border-t border-line px-5 py-5`}>
        {children}
      </div>
    </details>
  );
}

/**
 * One of a repeated item ("Acara 2 · Resepsi", "Rekening 1 · BCA"). A saved item can be
 * removed: a checkbox the save reads, shaped as a button.
 */
export function SlotFold({
  label,
  name,
  open,
  highlight = false,
  remove,
  children,
}: {
  readonly label: string;
  /** What is filled in so far; empty shows "Belum diisi" and no remove button. */
  readonly name: string;
  readonly open: boolean;
  /** Pink border while open (events). */
  readonly highlight?: boolean;
  readonly remove: { readonly name: string; readonly label: string };
  readonly children: ReactNode;
}) {
  return (
    <details
      open={open}
      className={`group rounded-2xl border border-line${
        highlight ? " open:border-brand/70 open:bg-brand-soft/30" : ""
      }`}
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
        <span className="truncate">
          {label}
          {name ? ` · ${name}` : ""}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-sm font-normal text-ink-soft">
          {name ? null : "Belum diisi"}
          <Chevron />
        </span>
      </summary>
      <div className="space-y-3 px-4 pb-4">
        {name ? (
          <div className="flex justify-end">
            <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium text-danger transition-colors hover:bg-status-warn-soft has-checked:border-danger has-checked:bg-status-warn-soft">
              <input
                type="checkbox"
                name={remove.name}
                className="size-4 accent-danger"
              />
              {remove.label}
            </label>
          </div>
        ) : null}
        {children}
      </div>
    </details>
  );
}

export function Checkbox({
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

export function PersonFields({
  who,
  title,
  person,
  errors,
}: {
  readonly who: "groom" | "bride";
  readonly title: string;
  readonly person: InvitationBriefInput["groom"];
  readonly errors: FieldErrors;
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

export function EventFields({
  index,
  event,
  errors,
  required = false,
}: {
  readonly index: number;
  readonly event: InvitationBriefInput["events"][number];
  readonly errors: FieldErrors;
  readonly required?: boolean;
}) {
  const name = (field: string) => `event-${index}-${field}`;
  const error = (field: string) => errors[`events.${index}.${field}`];
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Nama acara"
          name={name("title")}
          defaultValue={event.title}
          error={error("title")}
          required={required}
        />
        <Field
          label="Tanggal"
          name={name("date")}
          type="date"
          defaultValue={event.date}
          error={error("date")}
          required={required}
        />
        <Field
          label="Jam mulai"
          name={name("startTime")}
          type="time"
          defaultValue={event.startTime}
          error={error("startTime")}
          required={required}
        />
        <Field
          label="Jam selesai"
          name={name("endTime")}
          type="time"
          defaultValue={event.endTime}
        />
        <Field
          label="Tempat"
          name={name("venue")}
          defaultValue={event.venue}
          error={error("venue")}
          required={required}
        />
        <Field
          label="Link Maps (https://)"
          name={name("mapsUrl")}
          defaultValue={event.mapsUrl}
          error={error("mapsUrl")}
        />
      </div>
      <Field
        label="Alamat"
        name={name("address")}
        multiline
        rows={2}
        defaultValue={event.address}
      />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <Checkbox
          name={name("main")}
          label="Acara utama"
          defaultChecked={event.main}
        />
        <Checkbox
          name={name("private")}
          label="Khusus keluarga"
          defaultChecked={event.private}
        />
        <details className="group ml-auto min-w-0 basis-full sm:basis-auto">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-medium text-info [&::-webkit-details-marker]:hidden">
            Opsi lanjutan: zona waktu, ikon, keterangan
            <Chevron />
          </summary>
          <div className="mt-2 space-y-3 rounded-xl border border-line bg-surface p-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                name={name("timeZone")}
                label="Zona waktu"
                defaultValue={event.timeZone}
                options={TIME_ZONES.map((zone) => ({
                  value: zone,
                  label: zone,
                }))}
              />
              <SelectField
                name={name("icon")}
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
              name={name("description")}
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

export function GiftFields({
  index,
  account,
  errors,
}: {
  readonly index: number;
  readonly account: InvitationBriefInput["giftAccounts"][number];
  readonly errors: FieldErrors;
}) {
  return (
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
  );
}
