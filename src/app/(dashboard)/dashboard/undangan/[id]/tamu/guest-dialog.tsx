"use client";

import { useActionState, useId, useState, useTransition } from "react";
import type { GuestView } from "@/application/guest/guest-repository";
import { SUBMIT_BUTTON } from "@/components/ui/button-styles";
import { FormAlert } from "@/components/ui/form-alert";
import { Field, INPUT } from "@/components/ui/form-field";
import { TrashIcon } from "@/components/ui/icons";
import { MAX_RSVP_PAX } from "@/domain/guest/guest-rsvp";
import {
  GUEST_CATEGORIES,
  GUEST_CATEGORY_LABELS,
  type GuestCategory,
  MAX_GROUP_NAME_LENGTH,
  MAX_GUEST_DESCRIPTION_LENGTH,
  MAX_GUEST_NAME_LENGTH,
} from "@/domain/guest/guest-rules";
import { Modal, OnOff } from "../form-ui";
import {
  deleteGuestAction,
  saveGuestAction,
  saveGuestRsvpAction,
  saveGuestSessionsAction,
} from "./actions";
import type { EventOption, GroupOption, GuestActionState } from "./form-state";

export const GROUP_LIST_ID = "guest-group-options";

function Result({ state }: { readonly state: GuestActionState }) {
  return state.message ? (
    <FormAlert tone={state.ok ? "success" : "error"}>{state.message}</FormAlert>
  ) : null;
}

export function CategoryChoice({
  value,
  onChange,
  name = "category",
}: {
  readonly value: GuestCategory;
  readonly onChange?: (category: GuestCategory) => void;
  readonly name?: string;
}) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-medium text-ink">Kategori</legend>
      <div className="grid grid-cols-3 gap-2">
        {[...GUEST_CATEGORIES].reverse().map((category) => (
          <label
            key={category}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-2 border-ink bg-surface px-3 text-sm text-ink has-checked:bg-gold-soft has-checked:font-semibold"
          >
            <input
              type="radio"
              name={name}
              value={category}
              defaultChecked={onChange ? undefined : value === category}
              checked={onChange ? value === category : undefined}
              onChange={() => onChange?.(category)}
              className="size-4 accent-ink"
            />
            {GUEST_CATEGORY_LABELS[category]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
/** "Tambah Tamu" and Detail Tamu â†’ Informasi. */
function InfoForm({
  formId,
  invitationId,
  guest,
  defaultGroup,
  onDeleted,
}: {
  readonly formId: string;
  readonly invitationId: string;
  readonly guest: GuestView | null;
  readonly defaultGroup: string;
  readonly onDeleted: () => void;
}) {
  const [state, formAction] = useActionState(saveGuestAction, {});
  const [group, setGroup] = useState(guest?.groupName ?? defaultGroup);
  const [deleting, startDelete] = useTransition();
  const errors = state.fieldErrors ?? {};

  const remove = () => {
    if (!guest || !window.confirm(`Hapus ${guest.name} dari daftar tamu?`)) {
      return;
    }
    const formData = new FormData();
    formData.set("invitationId", invitationId);
    formData.set("guestId", guest.id);
    startDelete(async () => {
      await deleteGuestAction(formData);
      onDeleted();
    });
  };

  return (
    <div className="space-y-4">
      {/* New guests: a fresh form after each save, keeping the group. */}
      <form
        id={formId}
        key={guest ? guest.id : state.savedCount}
        action={formAction}
        noValidate
        className="space-y-4"
      >
        <input type="hidden" name="invitationId" value={invitationId} />
        {guest ? <input type="hidden" name="guestId" value={guest.id} /> : null}
        <Field
          label="Nama lengkap *"
          name="name"
          maxLength={MAX_GUEST_NAME_LENGTH}
          autoComplete="off"
          defaultValue={guest?.name}
          error={errors.name}
        />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="off"
          defaultValue={guest?.email ?? ""}
          error={errors.email}
        />
        <Field
          label="No. WhatsApp"
          name="phoneNumber"
          type="tel"
          inputMode="tel"
          placeholder="0812-3456-7890"
          autoComplete="off"
          defaultValue={guest?.phoneNumber ?? ""}
          error={errors.phoneNumber}
        />
        <Field
          label="Grup tamu"
          name="groupName"
          list={GROUP_LIST_ID}
          placeholder="Pilih atau ketik grup baru"
          maxLength={MAX_GROUP_NAME_LENGTH}
          autoComplete="off"
          value={group}
          onChange={(event) => setGroup(event.target.value)}
          error={errors.groupName}
        />
        <Field
          label="Deskripsi"
          name="description"
          multiline
          rows={4}
          maxLength={MAX_GUEST_DESCRIPTION_LENGTH}
          defaultValue={guest?.description ?? ""}
          error={errors.description}
        />
        <CategoryChoice value={guest?.category ?? "regular"} />
      </form>
      <Result state={state} />
      {guest ? (
        <button
          type="button"
          onClick={remove}
          disabled={deleting}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-ink bg-ink px-4 text-sm font-semibold text-white disabled:opacity-60"
        >
          <TrashIcon />
          {deleting ? "Menghapusâ€¦" : "Hapus tamu"}
        </button>
      ) : null}
    </div>
  );
}

const RSVP_CHOICES = [
  { value: "none", label: "Belum ada kabar" },
  { value: "attending", label: "Datang" },
  { value: "not_attending", label: "Tidak datang" },
] as const;

/** Detail Tamu â†’ RSVP: what the guest answered by phone or in person. */
function RsvpForm({
  formId,
  invitationId,
  guest,
  events,
}: {
  readonly formId: string;
  readonly invitationId: string;
  readonly guest: GuestView;
  readonly events: readonly EventOption[];
}) {
  const [state, formAction] = useActionState(saveGuestRsvpAction, {});
  const [status, setStatus] = useState<string>(guest.rsvp?.status ?? "none");
  const paxId = useId();
  return (
    <div className="space-y-4">
      <form id={formId} action={formAction} className="space-y-4">
        <input type="hidden" name="invitationId" value={invitationId} />
        <input type="hidden" name="guestId" value={guest.id} />
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium text-ink">
            Konfirmasi kehadiran
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {RSVP_CHOICES.map((choice) => (
              <label
                key={choice.value}
                className="relative flex min-h-12 cursor-pointer items-center justify-center rounded-lg border-2 border-ink bg-surface px-2 text-center text-sm text-ink has-checked:bg-gold has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
              >
                <input
                  type="radio"
                  name="status"
                  value={choice.value}
                  checked={status === choice.value}
                  onChange={() => setStatus(choice.value)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
                {choice.label}
              </label>
            ))}
          </div>
        </fieldset>
        {status === "attending" ? (
          <>
            {events.length > 0 ? (
              <fieldset className="space-y-1.5">
                <legend className="text-sm font-medium text-ink">
                  Konfirmasi acara
                </legend>
                {events.map((event) => (
                  <label
                    key={event.title}
                    className="flex min-h-11 items-center gap-3 rounded-lg border-2 border-ink bg-surface px-3 text-sm text-ink"
                  >
                    <input
                      type="checkbox"
                      name="events"
                      value={event.title}
                      defaultChecked={guest.rsvp?.events.includes(event.title)}
                      className="size-5 accent-ink"
                    />
                    <span className="font-medium">{event.title}</span>
                    <span className="text-ink-soft">{event.when}</span>
                  </label>
                ))}
              </fieldset>
            ) : null}
            <div className="space-y-1">
              <label
                htmlFor={paxId}
                className="block text-sm font-medium text-ink"
              >
                Jumlah tamu
              </label>
              <input
                id={paxId}
                name="pax"
                type="number"
                min={1}
                max={MAX_RSVP_PAX}
                defaultValue={guest.rsvp?.pax ?? 1}
                className={`${INPUT} max-w-32`}
              />
            </div>
          </>
        ) : null}
      </form>
      <Result state={state} />
    </div>
  );
}

/** Detail Tamu â†’ Sesi Acara: the events this guest sees on their invitation. */
function SessionsForm({
  formId,
  invitationId,
  guest,
  events,
  group,
}: {
  readonly formId: string;
  readonly invitationId: string;
  readonly guest: GuestView;
  readonly events: readonly EventOption[];
  readonly group: GroupOption | undefined;
}) {
  const [state, formAction] = useActionState(saveGuestSessionsAction, {});
  const [custom, setCustom] = useState(guest.eventTitles !== null);
  const [titles, setTitles] = useState<readonly string[]>(
    guest.eventTitles ?? group?.eventTitles ?? events.map((e) => e.title),
  );
  const inherited = group?.eventTitles
    ? `Mengikuti grup ${group.name}: ${group.eventTitles.join(", ")}.`
    : "Semua acara ditampilkan untuk tamu ini.";
  return (
    <div className="space-y-4">
      <form id={formId} action={formAction} className="space-y-4">
        <input type="hidden" name="invitationId" value={invitationId} />
        <input type="hidden" name="guestId" value={guest.id} />
        <input
          type="hidden"
          name="sessions"
          value={JSON.stringify({ custom, titles })}
        />
        <OnOff
          label="Sesi Acara"
          value={custom}
          onChange={setCustom}
          hint={
            custom
              ? "Hanya acara yang diaktifkan yang akan ditampilkan di undangan tamu ini."
              : inherited
          }
        />
        {custom ? (
          <SessionToggles events={events} value={titles} onChange={setTitles} />
        ) : null}
      </form>
      <Result state={state} />
    </div>
  );
}

function EventSwitch({
  label,
  value,
  onChange,
}: {
  readonly label: string;
  readonly value: boolean;
  readonly onChange: (value: boolean) => void;
}) {
  return (
    <fieldset className="inline-flex shrink-0 overflow-hidden rounded-md border-2 border-ink text-xs font-bold">
      <legend className="sr-only">{label}</legend>
      {[false, true].map((option) => (
        <button
          key={String(option)}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className="min-h-8 w-12 bg-surface text-ink-soft aria-pressed:bg-ink aria-pressed:text-white"
        >
          {option ? "ON" : "OFF"}
        </button>
      ))}
    </fieldset>
  );
}

/** "Sabtu, 12 Desember 2026 Â· 08:00â€“10:00" -> [date, time]. */
function eventParts(when: string): readonly [string, string] {
  const [date = "", time = ""] = when.split(" Â· ");
  return [date, time];
}

/** One ON/OFF per event, grouped by date; shared by a guest's and a group's "Sesi Acara". */
export function SessionToggles({
  events,
  value,
  onChange,
}: {
  readonly events: readonly EventOption[];
  readonly value: readonly string[];
  readonly onChange: (titles: readonly string[]) => void;
}) {
  if (events.length === 0) {
    return (
      <p className="rounded-lg border-2 border-dashed border-ink bg-paper px-3 py-2 text-sm text-ink-soft">
        Belum ada acara. Acara bisa diisi dari editor undangan.
      </p>
    );
  }
  const groups = new Map<string, EventOption[]>();
  for (const event of events) {
    const [date] = eventParts(event.when);
    const key = date || "Acara";
    groups.set(key, [...(groups.get(key) ?? []), event]);
  }
  return (
    <div className="space-y-4">
      {[...groups].map(([date, items]) => (
        <section key={date} className="space-y-2">
          <h3 className="text-sm font-bold text-ink">{date}</h3>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border-2 border-ink bg-surface">
            {items.map((event) => {
              const [, time] = eventParts(event.when);
              return (
                <li
                  key={event.title}
                  className="flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    {time ? (
                      <p className="text-sm text-ink-soft tabular-nums">
                        {time}
                      </p>
                    ) : null}
                    <p className="font-medium text-ink">{event.title}</p>
                  </div>
                  <EventSwitch
                    label={event.title}
                    value={value.includes(event.title)}
                    onChange={(on) =>
                      onChange(
                        on
                          ? [...value, event.title]
                          : value.filter((title) => title !== event.title),
                      )
                    }
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
type Tab = "info" | "rsvp" | "sessions";

const TABS: readonly { value: Tab; label: string }[] = [
  { value: "info", label: "Informasi" },
  { value: "rsvp", label: "RSVP" },
  { value: "sessions", label: "Sesi Acara" },
];

/**
 * "Tambah Tamu" (guest null) or "Detail Tamu" with its tabs. Each tab saves on its own
 * with "Simpan"; the dialog stays open so the team can go on.
 */
export function GuestDialog({
  invitationId,
  guest,
  events,
  groups,
  defaultGroup = "",
  onClose,
}: {
  readonly invitationId: string;
  readonly guest: GuestView | null;
  readonly events: readonly EventOption[];
  readonly groups: readonly GroupOption[];
  readonly defaultGroup?: string;
  readonly onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>("info");
  const formId = useId();
  const group = groups.find((item) => item.name === guest?.groupName);
  const footer = (
    <div className="flex justify-end">
      <button type="submit" form={`${formId}-${tab}`} className={SUBMIT_BUTTON}>
        Simpan
      </button>
    </div>
  );
  return (
    <Modal
      title={guest ? "Detail Tamu" : "Tambah Tamu"}
      onClose={onClose}
      footer={footer}
      width="sm"
    >
      <datalist id={GROUP_LIST_ID}>
        {groups.map((item) => (
          <option key={item.name} value={item.name} />
        ))}
      </datalist>
      {guest ? (
        <div role="tablist" className="-mb-px flex gap-5 border-b-2 border-ink">
          {TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={tab === item.value}
              onClick={() => setTab(item.value)}
              className="-mb-0.5 min-h-10 border-b-4 border-transparent px-1 text-sm font-semibold text-ink-soft aria-selected:border-gold aria-selected:text-ink"
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
      {tab === "info" || !guest ? (
        <InfoForm
          formId={`${formId}-info`}
          invitationId={invitationId}
          guest={guest}
          defaultGroup={defaultGroup}
          onDeleted={onClose}
        />
      ) : null}
      {guest && tab === "rsvp" ? (
        <RsvpForm
          formId={`${formId}-rsvp`}
          invitationId={invitationId}
          guest={guest}
          events={events}
        />
      ) : null}
      {guest && tab === "sessions" ? (
        <SessionsForm
          formId={`${formId}-sessions`}
          invitationId={invitationId}
          guest={guest}
          events={events}
          group={group}
        />
      ) : null}
    </Modal>
  );
}
