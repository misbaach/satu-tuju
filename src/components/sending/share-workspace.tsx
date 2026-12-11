"use client";

import {
  type ReactNode,
  useActionState,
  useId,
  useOptimistic,
  useState,
  useTransition,
} from "react";
import type { GuestStatus } from "@/application/guest/guest-repository";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { ConfirmActionButton } from "@/components/ui/confirm-submit-button";
import { CopyTextButton } from "@/components/ui/copy-text-button";
import { FormAlert } from "@/components/ui/form-alert";
import { formatPhoneNumber } from "@/components/ui/format";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { renderMessage } from "@/domain/messaging/message-template";
import type { MessageBase } from "@/domain/messaging/message-values";
import {
  hasInvitationLink,
  MAX_SHARE_MESSAGE_LENGTH,
} from "@/domain/messaging/share-message";
import { whatsAppUrlFor } from "@/domain/messaging/whatsapp-link";
import { STATUS_CLASSES, STATUS_LABELS } from "./guest-status";
import type { ShareMessageState } from "./share-message-state";

export interface ShareGuest {
  readonly id: string;
  readonly name: string;
  readonly phoneNumber: string | null;
  /** Where this guest stands: new, sent, opened, or answered. */
  readonly status: GuestStatus;
  /** Absolute link this guest receives. */
  readonly link: string;
}

const IDLE: ShareMessageState = { kind: "idle" };

/**
 * "Kirim manual": the message template (editable, with ready-made openings) and, per guest,
 * a WhatsApp button and a copy button. Links use the text on screen, saved or not.
 */
export interface ShareTemplate {
  readonly key: string;
  readonly title: string;
  readonly body: string;
}

function MarkSentButton({
  guestId,
  markSent,
  disabled = false,
}: {
  readonly guestId: string;
  readonly markSent: (guestIds: readonly string[]) => Promise<void>;
  readonly disabled?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();
  return (
    <button
      type="button"
      disabled={pending || disabled}
      onClick={() => {
        startTransition(async () => {
          await markSent([guestId]);
          toast("Ditandai terkirim.");
        });
      }}
      className={`${BUTTON_CLASSES.secondary} whitespace-nowrap`}
    >
      {pending ? "Menyimpan…" : "Tandai terkirim"}
    </button>
  );
}

function MarkAllSentButton({
  guests,
  markSent,
  disabled = false,
}: {
  readonly guests: readonly ShareGuest[];
  readonly markSent: (guestIds: readonly string[]) => Promise<void>;
  readonly disabled?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();
  return (
    <ConfirmActionButton
      title="Tandai semua tamu terkirim?"
      description={`Tandai ${guests.length} tamu di halaman ini sebagai sudah dikirimi WhatsApp. Lakukan hanya setelah pesan benar-benar terkirim.`}
      confirmLabel="Ya, tandai terkirim"
      variant="secondary"
      disabled={pending || disabled}
      onConfirm={() => {
        startTransition(async () => {
          await markSent(guests.map((guest) => guest.id));
          toast(`${guests.length} tamu ditandai terkirim.`);
        });
      }}
    >
      Tandai {guests.length} tamu terkirim
    </ConfirmActionButton>
  );
}
function OpenWhatsAppLink({
  guest,
  text,
  blocked,
  onOpen,
}: {
  readonly guest: ShareGuest;
  readonly text: string;
  readonly blocked: boolean;
  /** Called when WhatsApp is opened, e.g. to mark the guest as sent. */
  readonly onOpen?: (() => void) | undefined;
}) {
  if (blocked) {
    return (
      <span
        aria-disabled="true"
        className={`${BUTTON_CLASSES.secondary} opacity-50`}
      >
        Buka WhatsApp
      </span>
    );
  }
  return (
    <a
      href={whatsAppUrlFor(guest.phoneNumber, text)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onOpen}
      className={BUTTON_CLASSES.primary}
    >
      Buka WhatsApp
      <span className="sr-only"> untuk {guest.name} (tab baru)</span>
    </a>
  );
}

function RemoveGuestButton({
  guest,
  removeGuests,
}: {
  readonly guest: ShareGuest;
  readonly removeGuests: (guestIds: readonly string[]) => Promise<void>;
}) {
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();
  return (
    <ConfirmActionButton
      title={`Hapus ${guest.name}?`}
      description="Tamu ini hilang dari daftar, termasuk jawaban RSVP-nya. Link yang sudah terkirim tetap bisa dibuka."
      confirmLabel="Ya, hapus"
      variant="secondary"
      size="md"
      disabled={pending}
      onConfirm={() => {
        startTransition(async () => {
          await removeGuests([guest.id]);
          toast(`${guest.name} dihapus.`);
        });
      }}
    >
      {pending ? "Menghapus…" : "Hapus"}
    </ConfirmActionButton>
  );
}

function GuestSendRow({
  guest,
  text,
  blocked,
  markSent,
  markOnOpen,
  removeGuests,
}: {
  readonly guest: ShareGuest;
  readonly text: string;
  readonly blocked: boolean;
  readonly markSent: (guestIds: readonly string[]) => Promise<void>;
  readonly markOnOpen: boolean;
  readonly removeGuests?:
    | ((guestIds: readonly string[]) => Promise<void>)
    | undefined;
}) {
  const [, startTransition] = useTransition();
  const onOpen =
    markOnOpen && guest.status === "new"
      ? () =>
          startTransition(async () => {
            await markSent([guest.id]);
          })
      : undefined;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-ink">{guest.name}</p>
          <span
            className={`inline-block rounded-full border border-ink px-2 py-0.5 text-xs font-semibold ${STATUS_CLASSES[guest.status]}`}
          >
            {STATUS_LABELS[guest.status]}
          </span>
        </div>
        <p className="text-sm text-ink-soft">
          {guest.phoneNumber
            ? formatPhoneNumber(guest.phoneNumber)
            : "Tanpa nomor, pilih kontak di WhatsApp"}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <OpenWhatsAppLink
          guest={guest}
          text={text}
          blocked={blocked}
          onOpen={onOpen}
        />
        {markOnOpen ? null : (
          <MarkSentButton guestId={guest.id} markSent={markSent} />
        )}
        {blocked ? null : (
          <>
            <CopyTextButton text={guest.link} label="Salin link" />
            <CopyTextButton text={text} label="Salin pesan" />
          </>
        )}
        {removeGuests ? (
          <RemoveGuestButton guest={guest} removeGuests={removeGuests} />
        ) : null}
      </div>
    </li>
  );
}

type GuestChange = {
  readonly kind: "sent" | "removed";
  readonly ids: readonly string[];
};

function applyGuestChange(
  guests: readonly ShareGuest[],
  change: GuestChange,
): readonly ShareGuest[] {
  if (change.kind === "removed") {
    return guests.filter((guest) => !change.ids.includes(guest.id));
  }
  return guests.map((guest) =>
    change.ids.includes(guest.id) && guest.status === "new"
      ? { ...guest, status: "sent" }
      : guest,
  );
}

/**
 * "Simpan pesan": "Pesan tersimpan" shows the moment the button is pressed, and an error
 * from the server replaces it. The text being saved is optimistic state: plain state set
 * in the action would only land when the server answers.
 */
function useSaveMessage(
  saveAction: (
    state: ShareMessageState,
    formData: FormData,
  ) => Promise<ShareMessageState>,
  message: string,
) {
  const [state, formAction] = useActionState(saveAction, IDLE);
  const [saving, showSaving] = useOptimistic<string | null>(null);
  const { toast } = useToast();
  return {
    error: state.kind === "error" && saving === null ? state.message : null,
    // A message without the link is refused by the server, so it gets no early "saved".
    submit(formData: FormData, hasLink: boolean) {
      if (hasLink) {
        showSaving(message);
        toast("Pesan tersimpan.");
      }
      formAction(formData);
    },
  };
}

export function ShareWorkspace({
  savedMessage,
  templates,
  base,
  saveAction,
  markSent,
  guests,
  guestToolbar,
  empty,
  blockedReason,
  markOnOpen = false,
  removeGuests,
}: {
  readonly savedMessage: string;
  /** "Undangan" templates: the team's own, then the built-in ones. */
  readonly templates: readonly ShareTemplate[];
  /** The customer's names, date, time and place for the {{variables}}. */
  readonly base: MessageBase;
  readonly saveAction: (
    state: ShareMessageState,
    formData: FormData,
  ) => Promise<ShareMessageState>;
  /** "Kirim WA" opened WhatsApp for this guest: shown as "Terkirim" on the guest list. */
  readonly markSent: (guestIds: readonly string[]) => Promise<void>;
  readonly guests: readonly ShareGuest[];
  /** Search form above the guest list. */
  readonly guestToolbar?: ReactNode;
  /** Shown instead of the list when there are no guests to send to. */
  readonly empty?: ReactNode;
  /** Sending is not possible yet (e.g. not published); says why. */
  readonly blockedReason?: string | null | undefined;
  /** Opening WhatsApp marks the guest as sent (no separate "Tandai terkirim"). */
  readonly markOnOpen?: boolean;
  /** "Hapus" per guest, for customers who write their own guest list. */
  readonly removeGuests?: (guestIds: readonly string[]) => Promise<void>;
}) {
  const [message, setMessage] = useState(savedMessage);
  const save = useSaveMessage(saveAction, message);
  // Buttons change the list at once; the server catches up behind it, and the list goes
  // back if saving fails.
  const [shown, applyChange] = useOptimistic(guests, applyGuestChange);
  const markSentNow = async (guestIds: readonly string[]) => {
    applyChange({ kind: "sent", ids: guestIds });
    await markSent(guestIds);
  };
  const removeNow = removeGuests
    ? async (guestIds: readonly string[]) => {
        applyChange({ kind: "removed", ids: guestIds });
        await removeGuests(guestIds);
      }
    : undefined;
  const messageId = useId();
  const hintId = useId();
  const hasLink = hasInvitationLink(message);
  const previewGuest = guests[0];
  const previewText = renderMessage(message, {
    ...base,
    judul: "Undangan Pernikahan",
    nama: previewGuest?.name ?? "Nama Tamu",
    link_undangan: previewGuest?.link ?? "https://undangan",
  });

  return (
    // Large screens: compose on the left, send on the right.
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <section
        aria-labelledby={`${messageId}-title`}
        className="space-y-4 nb-card p-5 lg:sticky lg:top-20"
      >
        <h2 id={`${messageId}-title`} className="font-semibold text-ink">
          Pesan undangan
        </h2>
        <fieldset className="space-y-2">
          <legend className="text-sm text-ink-soft">Mulai dari contoh</legend>
          <div className="flex flex-wrap gap-2">
            {templates.map((template) => (
              <button
                key={template.key}
                type="button"
                aria-pressed={message === template.body}
                onClick={() => setMessage(template.body)}
                className="inline-flex min-h-11 items-center rounded-full border-2 border-ink px-4 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
              >
                {template.title}
              </button>
            ))}
          </div>
        </fieldset>
        <form
          action={(formData) => save.submit(formData, hasLink)}
          className="space-y-3"
        >
          <label
            htmlFor={messageId}
            className="block text-sm font-medium text-ink-soft"
          >
            Teks pesan
          </label>
          <textarea
            id={messageId}
            name="message"
            rows={12}
            maxLength={MAX_SHARE_MESSAGE_LENGTH}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            aria-describedby={hintId}
            aria-invalid={hasLink ? undefined : true}
            className="block w-full rounded-lg border-2 border-ink bg-surface px-3 py-2.5 font-mono text-sm text-ink outline-none focus:border-ink focus:ring-2 focus:ring-ink/15 aria-invalid:border-danger"
          />
          <p id={hintId} className="text-sm text-ink-soft">
            <code>{"{{nama}}"}</code> diganti nama tamu,{" "}
            <code>{"{{link_undangan}}"}</code> diganti link undangannya; juga
            tersedia <code>{"{{nama_kedua_mempelai}}"}</code>,{" "}
            <code>{"{{tanggal}}"}</code>, <code>{"{{jam}}"}</code>,{" "}
            <code>{"{{lokasi}}"}</code>, <code>{"{{judul}}"}</code>. Teks di
            antara bintang (*seperti ini*) tampil tebal di WhatsApp.
          </p>
          {hasLink ? null : (
            <FormAlert tone="error">
              Tambahkan {"{{link_undangan}}"} supaya tamu menerima link
              undangan.
            </FormAlert>
          )}
          {save.error ? <FormAlert tone="error">{save.error}</FormAlert> : null}
          <div className="w-40">
            <SubmitButton variant="secondary" pendingLabel="Simpan pesan">
              Simpan pesan
            </SubmitButton>
          </div>
        </form>
        <div className="space-y-1 border-t border-line pt-3">
          <p className="text-sm font-medium text-ink-soft">Pratinjau pesan</p>
          <div className="rounded-xl border-2 border-ink bg-brand-soft p-3">
            <p className="text-xs text-ink-soft">
              Untuk {previewGuest?.name ?? "Nama Tamu"}
            </p>
            <p className="mt-1 whitespace-pre-line text-sm text-ink">
              {previewText}
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby={`${messageId}-guests`} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id={`${messageId}-guests`} className="font-semibold text-ink">
            Kirim ke tamu
          </h2>
          {guestToolbar}
        </div>
        {blockedReason ? (
          <FormAlert tone="error">{blockedReason}</FormAlert>
        ) : null}
        {shown.length > 0 && !markOnOpen ? (
          <MarkAllSentButton
            guests={shown}
            markSent={markSentNow}
            disabled={!hasLink}
          />
        ) : null}
        {shown.length === 0 ? (
          (empty ?? null)
        ) : (
          <ul className="divide-y divide-line nb-card">
            {shown.map((guest) => (
              <GuestSendRow
                key={guest.id}
                guest={guest}
                text={renderMessage(message, {
                  ...base,
                  judul: "Undangan Pernikahan",
                  nama: guest.name,
                  link_undangan: guest.link,
                })}
                blocked={!hasLink || Boolean(blockedReason)}
                markSent={markSentNow}
                markOnOpen={markOnOpen}
                removeGuests={removeNow}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
