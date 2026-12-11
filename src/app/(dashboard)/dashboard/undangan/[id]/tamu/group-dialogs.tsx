"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { SUBMIT_BUTTON } from "@/components/ui/button-styles";
import { CopyIconButton } from "@/components/ui/copy-text-button";
import { FormAlert } from "@/components/ui/form-alert";
import { Field, INPUT } from "@/components/ui/form-field";
import { SparkleIcon } from "@/components/ui/icons";
import {
  DEFAULT_GROUP_RSVP,
  type GroupRsvpSettings,
  MAX_GROUP_RSVP_QUESTION,
  MAX_GROUP_RSVP_QUOTA,
} from "@/domain/guest/group-rsvp";
import {
  type GuestCategory,
  MAX_GROUP_DESCRIPTION_LENGTH,
  MAX_GROUP_NAME_LENGTH,
} from "@/domain/guest/guest-rules";
import { Modal, OnOff } from "../form-ui";
import { editGuestsAction, saveGroupAction } from "./actions";
import type { EventOption, GroupOption, SendTemplate } from "./form-state";
import { CategoryChoice, SessionToggles } from "./guest-dialog";

/** "Edit Informasi Tamu" for the ticked guests: group and/or category. */
export function BulkEditDialog({
  invitationId,
  guestIds,
  groups,
  defaultGroup = "",
  onDone,
  onClose,
}: {
  readonly invitationId: string;
  readonly guestIds: readonly string[];
  readonly groups: readonly GroupOption[];
  readonly defaultGroup?: string;
  readonly onDone: () => void;
  readonly onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(editGuestsAction, {});
  const [changeGroup, setChangeGroup] = useState(false);
  const [groupName, setGroupName] = useState(defaultGroup);
  const [changeCategory, setChangeCategory] = useState(false);
  const [category, setCategory] = useState<GuestCategory>("regular");
  const formId = useId();
  const groupSelectId = useId();

  // Saved: the ticks are cleared and the dialog closes.
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  return (
    <Modal
      title="Edit Informasi Tamu"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-ink-soft">
            {guestIds.length} tamu dipilih
          </span>
          <button
            type="submit"
            form={formId}
            disabled={pending}
            className={SUBMIT_BUTTON}
          >
            Simpan
          </button>
        </div>
      }
    >
      <form id={formId} action={formAction} className="space-y-5">
        <input type="hidden" name="invitationId" value={invitationId} />
        <input
          type="hidden"
          name="edit"
          value={JSON.stringify({
            ids: guestIds,
            changeGroup,
            groupName,
            changeCategory,
            category,
          })}
        />
        <div className="space-y-3">
          <OnOff
            label="Ubah Grup Tamu"
            value={changeGroup}
            onChange={setChangeGroup}
            hint="Jika diaktifkan, tamu yang dipilih akan pindah ke grup baru yang kamu pilih."
          />
          {changeGroup ? (
            <div className="space-y-1">
              <label
                htmlFor={groupSelectId}
                className="block text-sm font-medium text-ink"
              >
                Grup Tamu
              </label>
              <select
                id={groupSelectId}
                value={groupName}
                onChange={(event) => setGroupName(event.target.value)}
                className={INPUT}
              >
                <option value="">Tanpa grup</option>
                {groups.map((group) => (
                  <option key={group.name} value={group.name}>
                    {group.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>
        <div className="space-y-3">
          <OnOff
            label="Ubah Kategori Tamu"
            value={changeCategory}
            onChange={setChangeCategory}
            hint="Jika diaktifkan, kategori setiap tamu yang dipilih akan berubah menjadi kategori baru ini."
          />
          {changeCategory ? (
            <CategoryChoice
              name="bulk-category"
              value={category}
              onChange={setCategory}
            />
          ) : null}
        </div>
      </form>
      {state.message && !state.ok ? (
        <FormAlert tone="error">{state.message}</FormAlert>
      ) : null}
    </Modal>
  );
}

type GroupTab = "info" | "sessions" | "rsvp";

function GroupInfoFields({
  group,
  errors,
}: {
  readonly group: {
    readonly name: string;
    readonly description: string | null;
  } | null;
  readonly errors: Readonly<Record<string, string>>;
}) {
  return (
    <div className="space-y-4">
      <Field
        label="Nama grup *"
        name="name"
        maxLength={MAX_GROUP_NAME_LENGTH}
        autoComplete="off"
        defaultValue={group?.name}
        error={errors.name}
      />
      <Field
        label="Deskripsi"
        name="description"
        multiline
        rows={4}
        maxLength={MAX_GROUP_DESCRIPTION_LENGTH}
        defaultValue={group?.description ?? ""}
        error={errors.description}
      />
    </div>
  );
}

function GroupSessionsTab({
  custom,
  onCustom,
  titles,
  onTitles,
  primaryEventTitle,
  onPrimaryEventTitle,
  events,
}: {
  readonly custom: boolean;
  readonly onCustom: (value: boolean) => void;
  readonly titles: readonly string[];
  readonly onTitles: (titles: readonly string[]) => void;
  readonly primaryEventTitle: string;
  readonly onPrimaryEventTitle: (title: string) => void;
  readonly events: readonly EventOption[];
}) {
  return (
    <div className="space-y-4">
      <OnOff
        label="Sesi Acara"
        value={custom}
        onChange={onCustom}
        hint={
          custom
            ? "Hanya acara yang diaktifkan yang akan ditampilkan di undangan tamu ini."
            : "Tamu di grup ini melihat semua acara."
        }
      />
      {custom ? (
        <SessionToggles events={events} value={titles} onChange={onTitles} />
      ) : null}
      <div className="space-y-2 rounded-xl border-2 border-ink bg-paper p-3">
        <p className="flex items-center gap-2 font-semibold text-ink">
          <SparkleIcon size={16} />
          Acara Utama
        </p>
        <p className="text-sm text-ink-soft">
          Pilih sebagai acara utama yang akan ditampilkan di countdown dan
          e-invitation.
        </p>
        <select
          aria-label="Acara Utama"
          value={primaryEventTitle}
          onChange={(event) => onPrimaryEventTitle(event.target.value)}
          disabled={events.length === 0}
          className={INPUT}
        >
          <option value="">Ikuti pengaturan undangan</option>
          {events.map((event) => (
            <option key={event.title} value={event.title}>
              {event.title}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function PaxStepper({
  value,
  onChange,
}: {
  readonly value: number;
  readonly onChange: (value: number) => void;
}) {
  return (
    <div className="flex max-w-56 items-center overflow-hidden rounded-lg border-2 border-ink bg-surface">
      <button
        type="button"
        aria-label="Kurangi jumlah maksimal orang"
        disabled={value <= 1}
        onClick={() => onChange(Math.max(1, value - 1))}
        className="min-h-11 w-12 text-lg font-bold text-ink hover:bg-brand-soft disabled:opacity-40"
      >
        −
      </button>
      <span
        aria-live="polite"
        className="flex-1 text-center font-semibold text-ink tabular-nums"
      >
        {value}
      </span>
      <button
        type="button"
        aria-label="Tambah jumlah maksimal orang"
        disabled={value >= 10}
        onClick={() => onChange(Math.min(10, value + 1))}
        className="min-h-11 w-12 border-l-2 border-ink bg-brand text-lg font-bold text-ink hover:bg-brand-soft disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}

function GroupRsvpTab({
  rsvp,
  onChange,
  templates,
}: {
  readonly rsvp: GroupRsvpSettings;
  readonly onChange: (patch: Partial<GroupRsvpSettings>) => void;
  readonly templates: readonly SendTemplate[];
}) {
  const template = templates.find((item) => item.key === rsvp.templateKey);
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <Field
          label="Kuota Tamu"
          type="number"
          min={0}
          max={MAX_GROUP_RSVP_QUOTA}
          value={rsvp.quota ?? ""}
          onChange={(event) =>
            onChange({
              quota:
                event.target.value === "" ? null : Number(event.target.value),
            })
          }
        />
        <p className="text-sm text-ink-soft">
          Tentukan batas jumlah tamu yang bisa mengisi RSVP personal.
        </p>
      </div>

      <div className="space-y-1">
        <OnOff
          label="Tampilkan Form Email atau Whatsapp"
          value={rsvp.showContactForm}
          onChange={(showContactForm) => onChange({ showContactForm })}
          hint="Aktifkan jika kamu ingin tamu mengisi form informasi email atau whatsApp."
        />
      </div>

      <Field
        label="Pertanyaan RSVP"
        value={rsvp.question}
        maxLength={MAX_GROUP_RSVP_QUESTION}
        onChange={(event) => onChange({ question: event.target.value })}
      />

      <Field
        label="Pertanyaan jumlah tamu"
        value={rsvp.paxQuestion}
        maxLength={MAX_GROUP_RSVP_QUESTION}
        onChange={(event) => onChange({ paxQuestion: event.target.value })}
      />

      <div className="space-y-1">
        <p className="text-sm font-medium text-ink">
          Jumlah maksimal orang setiap undangan
        </p>
        <PaxStepper
          value={rsvp.maxPax}
          onChange={(maxPax) => onChange({ maxPax })}
        />
      </div>

      <div className="space-y-1">
        <label
          htmlFor="group-rsvp-template"
          className="block text-sm font-medium text-ink"
        >
          Template teks untuk dibagikan
        </label>
        <div className="flex gap-2">
          <select
            id="group-rsvp-template"
            value={rsvp.templateKey ?? ""}
            onChange={(event) =>
              onChange({ templateKey: event.target.value || null })
            }
            className={INPUT}
          >
            <option value="">Tanpa template</option>
            {templates.map((item) => (
              <option key={item.key} value={item.key}>
                {item.title}
              </option>
            ))}
          </select>
          {template ? (
            <CopyIconButton text={template.body} label="Salin template teks" />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function GroupTabs({
  tab,
  onTab,
}: {
  readonly tab: GroupTab;
  readonly onTab: (tab: GroupTab) => void;
}) {
  return (
    <div role="tablist" className="-mb-px flex gap-5 border-b-2 border-ink">
      {[
        { value: "info" as const, label: "Informasi" },
        { value: "sessions" as const, label: "Sesi Acara" },
        { value: "rsvp" as const, label: "RSVP" },
      ].map((item) => (
        <button
          key={item.value}
          type="button"
          role="tab"
          aria-selected={tab === item.value}
          onClick={() => onTab(item.value)}
          className="-mb-0.5 min-h-10 border-b-4 border-transparent px-1 text-sm font-semibold text-ink-soft aria-selected:border-brand aria-selected:text-ink"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

function GroupEditBody({
  group,
  events,
  templates,
  tab,
  onTab,
  custom,
  onCustom,
  titles,
  onTitles,
  primaryEventTitle,
  onPrimaryEventTitle,
  rsvp,
  onRsvp,
  errors,
}: {
  readonly group: {
    readonly id: string;
    readonly name: string;
    readonly description: string | null;
    readonly primaryEventTitle: string | null;
    readonly rsvp: GroupRsvpSettings;
  };
  readonly events: readonly EventOption[];
  readonly templates: readonly SendTemplate[];
  readonly tab: GroupTab;
  readonly onTab: (tab: GroupTab) => void;
  readonly custom: boolean;
  readonly onCustom: (value: boolean) => void;
  readonly titles: readonly string[];
  readonly onTitles: (titles: readonly string[]) => void;
  readonly primaryEventTitle: string;
  readonly onPrimaryEventTitle: (title: string) => void;
  readonly rsvp: GroupRsvpSettings;
  readonly onRsvp: (patch: Partial<GroupRsvpSettings>) => void;
  readonly errors: Readonly<Record<string, string>>;
}) {
  return (
    <>
      <input type="hidden" name="groupId" value={group.id} />
      <input
        type="hidden"
        name="sessions"
        value={JSON.stringify({ custom, titles })}
      />
      <input type="hidden" name="primaryEventTitle" value={primaryEventTitle} />
      <input type="hidden" name="rsvp" value={JSON.stringify(rsvp)} />
      <GroupTabs tab={tab} onTab={onTab} />
      <div className={tab !== "info" ? "hidden" : undefined}>
        <GroupInfoFields group={group} errors={errors} />
      </div>
      {tab === "sessions" ? (
        <GroupSessionsTab
          custom={custom}
          onCustom={onCustom}
          titles={titles}
          onTitles={onTitles}
          primaryEventTitle={primaryEventTitle}
          onPrimaryEventTitle={onPrimaryEventTitle}
          events={events}
        />
      ) : null}
      {tab === "rsvp" ? (
        <GroupRsvpTab rsvp={rsvp} onChange={onRsvp} templates={templates} />
      ) : null}
    </>
  );
}
/** "Tambah Grup" (name and description) or "Ubah Grup" with sesi acara and RSVP. */
export function GroupDialog({
  invitationId,
  group,
  events,
  templates,
  onClose,
}: {
  readonly invitationId: string;
  readonly group: {
    readonly id: string;
    readonly name: string;
    readonly description: string | null;
    readonly eventTitles: readonly string[] | null;
    readonly primaryEventTitle: string | null;
    readonly rsvp: GroupRsvpSettings;
  } | null;
  readonly events: readonly EventOption[];
  readonly templates: readonly SendTemplate[];
  readonly onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(saveGroupAction, {});
  const [tab, setTab] = useState<GroupTab>("info");
  const [custom, setCustom] = useState(Boolean(group?.eventTitles));
  const [titles, setTitles] = useState<readonly string[]>(
    group?.eventTitles ?? events.map((event) => event.title),
  );
  const [primaryEventTitle, setPrimaryEventTitle] = useState(
    group?.primaryEventTitle ?? "",
  );
  const [rsvp, setRsvp] = useState<GroupRsvpSettings>(
    group?.rsvp ?? DEFAULT_GROUP_RSVP,
  );
  const formId = useId();
  const errors = state.fieldErrors ?? {};

  useEffect(() => {
    if (state.ok) onClose();
  }, [state, onClose]);

  const patchRsvp = (patch: Partial<GroupRsvpSettings>) =>
    setRsvp((current) => ({ ...current, ...patch }));

  return (
    <Modal
      title={group ? "Ubah Grup" : "Tambah Grup"}
      onClose={onClose}
      width={group ? "md" : "sm"}
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-ink-soft">
            {group
              ? "Atur anggota, sesi acara, dan RSVP grup ini."
              : "Buat grup baru."}
          </span>
          <button
            type="submit"
            form={formId}
            disabled={pending}
            className={SUBMIT_BUTTON}
          >
            Simpan
          </button>
        </div>
      }
    >
      <form id={formId} action={formAction} noValidate className="space-y-4">
        <input type="hidden" name="invitationId" value={invitationId} />
        {group ? (
          <GroupEditBody
            group={group}
            events={events}
            templates={templates}
            tab={tab}
            onTab={setTab}
            custom={custom}
            onCustom={setCustom}
            titles={titles}
            onTitles={setTitles}
            primaryEventTitle={primaryEventTitle}
            onPrimaryEventTitle={setPrimaryEventTitle}
            rsvp={rsvp}
            onRsvp={patchRsvp}
            errors={errors}
          />
        ) : (
          <>
            <GroupInfoFields group={null} errors={errors} />
            <p className="rounded-lg border-2 border-dashed border-ink bg-paper px-3 py-2 text-sm text-ink-soft">
              Sesi acara dan RSVP bisa diatur setelah grup dibuat lewat tombol
              Ubah.
            </p>
          </>
        )}
      </form>
      {state.message && !state.ok ? (
        <FormAlert tone="error">{state.message}</FormAlert>
      ) : null}
    </Modal>
  );
}
