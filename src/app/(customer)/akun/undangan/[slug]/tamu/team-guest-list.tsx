import type { ReactNode } from "react";
import type { GuestView } from "@/application/guest/guest-repository";
import { SOFT_CARD } from "@/components/customer/soft-ui";
import { formatPhoneNumber } from "@/components/ui/format";
import { ExternalIcon } from "@/components/ui/icons";

function answerOf(
  guest: GuestView,
  full: boolean,
): { label: string; tone: string } {
  if (guest.rsvp?.status === "attending") {
    // "RSVP monitoring penuh" (Pro) also shows how many people are coming.
    return {
      label: `Hadir${full && (guest.rsvp.pax ?? 1) > 1 ? ` · ${guest.rsvp.pax} orang` : ""}`,
      tone: "bg-status-ok-pale text-success",
    };
  }
  if (guest.rsvp?.status === "not_attending") {
    return { label: "Tidak hadir", tone: "bg-muted text-ink" };
  }
  if (guest.openCount > 0) {
    return { label: "Sudah dibuka", tone: "bg-status-info-soft text-info" };
  }
  return { label: "Belum menjawab", tone: "bg-muted text-ink-soft" };
}

/** Medium and Pro: the team keeps the list and sends; the customer follows the answers. */
export function TeamGuestList({
  guests,
  helpUrl,
  footer,
  fullMonitoring,
}: {
  /** "RSVP monitoring penuh" (Pro): how many people, not only who answered. */
  readonly fullMonitoring: boolean;
  readonly guests: readonly GuestView[];
  readonly helpUrl: string | null;
  readonly footer: ReactNode;
}) {
  return (
    <section
      aria-labelledby="team-guests-title"
      className={`${SOFT_CARD} overflow-hidden`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div>
          <h2 id="team-guests-title" className="text-base font-bold text-ink">
            Daftar tamu
          </h2>
          <p className="text-sm text-ink-soft">
            Di paket ini tim yang memasukkan tamu dan mengirim link personalnya.
            Di sini kamu memantau jawabannya.
          </p>
        </div>
        {helpUrl ? (
          <a
            href={helpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink underline underline-offset-4"
          >
            Kirim atau ubah daftar tamu
            <ExternalIcon />
            <span className="sr-only"> (WhatsApp, tab baru)</span>
          </a>
        ) : null}
      </div>
      {guests.length === 0 ? (
        <p className="border-t border-line px-5 py-8 text-center text-sm text-ink-soft">
          Belum ada tamu. Kirim daftar tamumu (nama dan nomor WhatsApp) ke
          admin; tim yang memasukkannya dan membuat link personal untuk setiap
          tamu.
        </p>
      ) : (
        <ul className="border-t border-line">
          {guests.map((guest) => {
            const answer = answerOf(guest, fullMonitoring);
            return (
              <li
                key={guest.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-2.5 last:border-b-0 sm:px-5"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{guest.name}</p>
                  <p className="text-xs text-ink-soft">
                    {guest.phoneNumber
                      ? formatPhoneNumber(guest.phoneNumber)
                      : "Tanpa nomor"}
                    {guest.groupName ? ` · ${guest.groupName}` : ""}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${answer.tone}`}
                >
                  {answer.label}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <div className="border-t border-line px-4 py-3 text-sm text-ink-soft sm:px-5">
        {footer}
      </div>
    </section>
  );
}
