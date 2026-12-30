"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { formatShortDate } from "@/components/ui/format";
import {
  type GuestRsvp,
  type GuestWish,
  MAX_RSVP_PAX,
  MAX_WISH_LENGTH,
  type RsvpStatus,
} from "@/domain/guest/guest-rsvp";
import type { BlockProps } from "@/domain/invitation/block-schemas";
import { rsvpSummary } from "../format";
import type { GuestResponseState, GuestSession } from "../render-context";

const IDLE: GuestResponseState = { kind: "idle" };

type RsvpWording = BlockProps<"rsvp">;

/** Shared link: the name the guest types, prefilled from "?to=", and a field only bots fill. */
function NameField({ disabled }: { readonly disabled: boolean }) {
  const id = useId();
  const [name, setName] = useState("");
  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get("to");
    if (fromLink) setName(fromLink.slice(0, 120));
  }, []);
  return (
    <>
      <label htmlFor={id} className="sr-only">
        Nama
      </label>
      <input
        id={id}
        name="name"
        required
        maxLength={120}
        autoComplete="name"
        placeholder="Nama kamu"
        disabled={disabled}
        value={name}
        onChange={(event) => setName(event.target.value)}
        className="sf-field"
      />
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="sf-trap"
      />
    </>
  );
}

/** Personal links send their token (and show the name); the shared link asks for it. */
function Identity({
  guest,
  guestName,
}: {
  readonly guest: GuestSession | undefined;
  readonly guestName: string | undefined;
}) {
  if (!guest) {
    return (
      <>
        <NameField disabled />
        <p className="sf-notice">Mohon maaf, hanya untuk tamu undangan</p>
      </>
    );
  }
  if (!guest.accessToken) return <NameField disabled={false} />;
  return (
    <>
      <input type="hidden" name="accessToken" value={guest.accessToken} />
      {guestName ? (
        <p className="sf-field sf-field-static">{guestName}</p>
      ) : null}
    </>
  );
}

/** What the guest has picked; kept in state because React resets a form after it is sent. */
interface AttendanceChoice {
  readonly status: RsvpStatus | null;
  readonly pax: number;
  readonly events: readonly string[];
}

function savedChoice(
  saved: GuestRsvp | null,
  events: readonly string[],
): AttendanceChoice {
  return {
    status: saved?.status ?? null,
    pax: saved?.pax ?? 1,
    events: saved ? saved.events : events,
  };
}

function Attendance({
  wording,
  choice,
  onChange,
  events,
  disabled,
}: {
  readonly wording: RsvpWording;
  readonly choice: AttendanceChoice;
  readonly onChange: (choice: AttendanceChoice) => void;
  readonly events: readonly string[];
  readonly disabled: boolean;
}) {
  const { status } = choice;
  const paxId = useId();
  const paxOptions = Array.from(
    { length: Math.min(wording.maxPax, MAX_RSVP_PAX) },
    (_, index) => index + 1,
  );
  const attending = status === "attending";
  const choices = wording.eventChoice === "show" && attending ? events : [];
  return (
    <fieldset className="sf-attendance" disabled={disabled}>
      <legend>{wording.question || "Konfirmasi kehadiran"}</legend>
      <div className="sf-attendance-options">
        {(
          [
            ["attending", wording.attendLabel],
            ["not_attending", wording.declineLabel],
          ] as const
        ).map(([value, label]) => (
          <label key={value} className={`sf-choice sf-choice-${value}`}>
            <input
              type="radio"
              name="status"
              value={value}
              checked={status === value}
              onChange={() => onChange({ ...choice, status: value })}
            />
            {label}
          </label>
        ))}
      </div>
      {attending ? (
        <div className="sf-pax">
          <label htmlFor={paxId}>{wording.paxQuestion}</label>
          <select
            id={paxId}
            name="pax"
            value={Math.min(choice.pax, paxOptions.length)}
            onChange={(event) =>
              onChange({ ...choice, pax: Number(event.target.value) })
            }
            className="sf-field"
          >
            {paxOptions.map((count) => (
              <option key={count} value={count}>
                {count} orang
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {choices.map((title) => (
        <label key={title} className="sf-event-choice">
          <input
            type="checkbox"
            name="events"
            value={title}
            checked={choice.events.includes(title)}
            onChange={(event) =>
              onChange({
                ...choice,
                events: event.target.checked
                  ? [...choice.events, title]
                  : choice.events.filter((picked) => picked !== title),
              })
            }
          />
          {title}
        </label>
      ))}
    </fieldset>
  );
}

function WishList({
  wishes,
}: {
  readonly wishes: readonly GuestWish[] | undefined;
}) {
  if (wishes === undefined) {
    return (
      <p className="sf-wishes-empty">Ucapan dari tamu akan tampil di sini.</p>
    );
  }
  if (wishes.length === 0) {
    return (
      <p className="sf-wishes-empty">Jadilah yang pertama memberi ucapan.</p>
    );
  }
  return (
    <ul className="sf-wishes">
      {wishes.map((wish) => (
        <li key={`${wish.guestName}-${wish.createdAt}`}>
          <span aria-hidden="true" className="sf-avatar">
            {wish.guestName.charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="sf-wish-name">{wish.guestName}</p>
            <p className="sf-wish-message">{wish.message}</p>
            <p className="sf-wish-date">{formatShortDate(wish.createdAt)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Sends the RSVP and the wish the guest filled in, each to its own action. */
async function sendResponses(
  guest: GuestSession,
  formData: FormData,
  { rsvp, wish }: { readonly rsvp: boolean; readonly wish: boolean },
): Promise<GuestResponseState> {
  const sendRsvp = rsvp && formData.get("status") !== null;
  const sendWish = wish && String(formData.get("message") ?? "").trim() !== "";
  if (!sendRsvp && !sendWish) {
    return {
      kind: "error",
      message: wish
        ? "Tulis ucapan atau pilih kehadiran terlebih dahulu."
        : "Pilih hadir atau tidak hadir terlebih dahulu.",
    };
  }
  const results: GuestResponseState[] = [];
  if (sendRsvp) results.push(await guest.submitRsvp(IDLE, formData));
  if (sendWish) results.push(await guest.submitWish(IDLE, formData));
  const failed = results.find((result) => result.kind === "error");
  if (failed) return failed;
  return {
    kind: "saved",
    message: results
      .map((result) => (result.kind === "saved" ? result.message : ""))
      .join(" "),
  };
}

function afterwardsMessage(
  wording: RsvpWording | undefined,
  status: RsvpStatus | null,
): string {
  if (!wording || !status) return "";
  return status === "attending"
    ? wording.attendMessage
    : wording.declineMessage;
}

/**
 * The design's single card: name, wish, attendance and one "Kirim". Each answer goes to
 * its own action (RSVP, wish), so either can be sent alone; the wishes list follows.
 */
export function SafirResponses({
  guest,
  guestName,
  rsvp,
  wishes,
  events,
  rsvpOnly = false,
}: {
  readonly guest: GuestSession | undefined;
  /** From a personal link; the shared link asks for it. */
  readonly guestName?: string;
  /** The RSVP block's wording; absent when the invitation has no RSVP. */
  readonly rsvp: RsvpWording | undefined;
  readonly wishes: readonly GuestWish[] | undefined;
  readonly events: readonly string[];
  readonly rsvpOnly?: boolean;
}) {
  const [choice, setChoice] = useState(() =>
    savedChoice(guest?.rsvp ?? null, events),
  );
  // The RSVP is sent again only when changed, so a later wish never overwrites it.
  const [changed, setChanged] = useState(false);
  const [message, setMessage] = useState("");
  const messageId = useId();
  const [state, formAction, pending] = useActionState(
    (_previous: GuestResponseState, formData: FormData) =>
      guest
        ? sendResponses(guest, formData, {
            rsvp: rsvp !== undefined && changed,
            wish: !rsvpOnly,
          })
        : Promise.resolve(IDLE),
    IDLE,
  );

  useEffect(() => {
    if (state.kind !== "saved") return;
    setMessage("");
    setChanged(false);
  }, [state]);

  const closed = !guest;
  const afterwards =
    state.kind === "saved" ? afterwardsMessage(rsvp, choice.status) : "";

  return (
    <div className="sf-responses-body">
      <form action={formAction} className="sf-form">
        {rsvp && guest?.rsvp ? (
          <p className="sf-rsvp-summary">{rsvpSummary(guest.rsvp)}</p>
        ) : null}
        <Identity guest={guest} guestName={guestName} />
        {rsvpOnly ? null : (
          <>
            <label htmlFor={messageId} className="sr-only">
              Tulis ucapan & doa
            </label>
            <textarea
              id={messageId}
              name="message"
              rows={5}
              maxLength={MAX_WISH_LENGTH}
              placeholder="Berikan ucapan dan doa..."
              disabled={closed}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className="sf-field sf-textarea"
            />
          </>
        )}
        {rsvp ? (
          <Attendance
            wording={rsvp}
            choice={choice}
            onChange={(next) => {
              setChoice(next);
              setChanged(true);
            }}
            events={events}
            disabled={closed}
          />
        ) : null}
        <button type="submit" disabled={closed || pending} className="sf-send">
          {pending ? "Mengirim…" : "Kirim"}
        </button>
        {state.kind === "idle" ? null : (
          <p
            role={state.kind === "error" ? "alert" : "status"}
            className={`sf-result sf-result-${state.kind}`}
          >
            {state.message}
          </p>
        )}
        {afterwards ? <p className="sf-result">{afterwards}</p> : null}
      </form>
      {rsvpOnly ? null : <WishList wishes={wishes} />}
    </div>
  );
}
