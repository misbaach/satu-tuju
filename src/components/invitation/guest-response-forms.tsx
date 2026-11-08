"use client";

import {
  type RefObject,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  type GuestRsvp,
  MAX_RSVP_PAX,
  MAX_WISH_LENGTH,
  type RsvpStatus,
} from "@/domain/guest/guest-rsvp";
import type { GuestResponseAction, GuestResponseState } from "./render-context";

const IDLE: GuestResponseState = { kind: "idle" };
const BUTTON =
  "inline-flex min-h-11 w-full items-center justify-center rounded-full bg-(--inv-button) px-6 font-medium text-(--inv-button-text) disabled:opacity-60";
const FIELD =
  "block w-full rounded-xl border border-(--inv-secondary)/60 bg-white/70 px-4 py-3 text-base outline-none focus:border-(--inv-primary)";
export interface RsvpWording {
  readonly question: string;
  readonly attendLabel: string;
  readonly declineLabel: string;
  readonly paxQuestion: string;
  /** Shown after a guest says they come / cannot come. */
  readonly attendMessage: string;
  readonly declineMessage: string;
}

const DEFAULT_WORDING: RsvpWording = {
  question: "",
  attendLabel: "Hadir",
  declineLabel: "Tidak hadir",
  paxQuestion: "Jumlah orang",
  attendMessage: "",
  declineMessage: "",
};

/**
 * Shared link: the guest's name, prefilled from the link's "?to=" (read here so the page
 * itself stays static), and a field only bots fill in.
 */
function NameField() {
  const id = useId();
  const [name, setName] = useState("");
  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get("to");
    if (fromLink) setName(fromLink.slice(0, 120));
  }, []);
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm">
        Nama
      </label>
      <input
        id={id}
        name="name"
        required
        maxLength={120}
        autoComplete="name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        className={FIELD}
      />
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -left-[9999px] size-px opacity-0"
      />
    </div>
  );
}

/** Personal links send their token; the shared link asks for a name instead. */
function Identity({ accessToken }: { readonly accessToken?: string }) {
  return accessToken ? (
    <input type="hidden" name="accessToken" value={accessToken} />
  ) : (
    <NameField />
  );
}

function ResultMessage({
  state,
  messageRef,
}: {
  readonly state: GuestResponseState;
  readonly messageRef?: RefObject<HTMLParagraphElement | null>;
}) {
  if (state.kind === "idle") return null;
  return (
    <p
      ref={messageRef}
      tabIndex={state.kind === "saved" ? -1 : undefined}
      role={state.kind === "error" ? "alert" : "status"}
      className="text-sm outline-none"
    >
      {state.message}
    </p>
  );
}

/** Move focus (and the viewport) to a saved result so screen readers announce it. */
function useFocusSavedResult(state: GuestResponseState) {
  const resultRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.kind !== "saved" || !resultRef.current) return;
    resultRef.current.focus({ preventScroll: true });
    resultRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [state]);
  return resultRef;
}

export function RsvpForm({
  accessToken,
  rsvp,
  action,
  wording = DEFAULT_WORDING,
  maxPax = MAX_RSVP_PAX,
  events = [],
}: {
  readonly accessToken?: string;
  readonly rsvp: GuestRsvp | null;
  readonly action: GuestResponseAction;
  readonly wording?: RsvpWording;
  /** "Jumlah maksimal orang setiap undangan". */
  readonly maxPax?: number;
  /** Events to tick ("RSVP per acara"); empty when the choice is off. */
  readonly events?: readonly string[];
}) {
  const [state, formAction, pending] = useActionState(action, IDLE);
  const [status, setStatus] = useState<RsvpStatus | null>(rsvp?.status ?? null);
  const resultRef = useFocusSavedResult(state);
  const paxId = useId();
  const options: readonly { value: RsvpStatus; label: string }[] = [
    { value: "attending", label: wording.attendLabel },
    { value: "not_attending", label: wording.declineLabel },
  ];
  const paxOptions = Array.from(
    { length: Math.min(maxPax, MAX_RSVP_PAX) },
    (_, index) => index + 1,
  );
  const afterwards =
    state.kind === "saved"
      ? status === "attending"
        ? wording.attendMessage
        : wording.declineMessage
      : "";

  return (
    <form action={formAction} className="relative space-y-4 text-left">
      <Identity accessToken={accessToken} />
      {wording.question ? (
        <p className="text-center font-medium">{wording.question}</p>
      ) : null}
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="sr-only">{wording.question || "Kehadiran"}</legend>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-(--inv-button) px-4 text-sm font-medium has-checked:bg-(--inv-button) has-checked:text-(--inv-button-text) has-focus-visible:outline-2"
          >
            <input
              type="radio"
              name="status"
              value={option.value}
              checked={status === option.value}
              onChange={() => setStatus(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </fieldset>
      {status === "attending" ? (
        <div className="space-y-1">
          <label htmlFor={paxId} className="block text-sm">
            {wording.paxQuestion}
          </label>
          <select
            id={paxId}
            name="pax"
            defaultValue={Math.min(rsvp?.pax ?? 1, paxOptions.length)}
            className={FIELD}
          >
            {paxOptions.map((count) => (
              <option key={count} value={count}>
                {count} orang
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {status === "attending" && events.length > 0 ? (
        <fieldset className="space-y-2">
          <legend className="text-sm">Acara yang dihadiri</legend>
          {events.map((title) => (
            <label
              key={title}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-(--inv-secondary)/60 bg-white/70 px-4 text-sm"
            >
              <input
                type="checkbox"
                name="events"
                value={title}
                defaultChecked={rsvp?.events.includes(title) ?? true}
                className="size-5 accent-(--inv-button)"
              />
              {title}
            </label>
          ))}
        </fieldset>
      ) : null}
      <button type="submit" disabled={pending || !status} className={BUTTON}>
        {pending ? "Menyimpan…" : rsvp ? "Ubah konfirmasi" : "Kirim konfirmasi"}
      </button>
      <ResultMessage state={state} messageRef={resultRef} />
      <p className="text-center text-xs opacity-70">
        Jawaban bisa diubah kapan saja selama undangan masih aktif.
      </p>
      {afterwards ? (
        <p className="text-center text-sm whitespace-pre-line">{afterwards}</p>
      ) : null}
    </form>
  );
}

export function WishForm({
  accessToken,
  action,
}: {
  readonly accessToken?: string;
  readonly action: GuestResponseAction;
}) {
  const [state, formAction, pending] = useActionState(action, IDLE);
  const [message, setMessage] = useState("");
  const resultRef = useFocusSavedResult(state);
  const messageId = useId();

  useEffect(() => {
    if (state.kind === "saved") setMessage("");
  }, [state]);

  return (
    <form action={formAction} className="relative space-y-3 text-left">
      <Identity accessToken={accessToken} />
      <label htmlFor={messageId} className="block text-sm">
        Tulis ucapan & doa
      </label>
      <textarea
        id={messageId}
        name="message"
        required
        rows={4}
        maxLength={MAX_WISH_LENGTH}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        className={FIELD}
      />
      <div className="flex items-center justify-between gap-3 text-xs opacity-80">
        <span>Maksimal {MAX_WISH_LENGTH} karakter</span>
        <span>
          {message.length}/{MAX_WISH_LENGTH}
        </span>
      </div>
      <button type="submit" disabled={pending} className={BUTTON}>
        {pending ? "Mengirim…" : "Kirim ucapan"}
      </button>
      <ResultMessage state={state} messageRef={resultRef} />
    </form>
  );
}
