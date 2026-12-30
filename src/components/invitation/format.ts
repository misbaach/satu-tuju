import type { GuestRsvp } from "@/domain/guest/guest-response";
import { formatBriefDate } from "@/domain/invitation/apply-brief";

/** Calendar dates are stored without a zone; the domain formatter keeps the day fixed. */
export const formatEventDate = formatBriefDate;

function toClock(time: string): string {
  return time.slice(0, 5).replace(":", ".");
}

/** "14.00 WIB" when there is no end time, as on printed cards. */
export function formatTimeOrRange(
  startTime: string,
  endTime: string | undefined,
  timeZone: string,
): string {
  return endTime
    ? formatTimeRange(startTime, endTime, timeZone)
    : `${toClock(startTime)} ${timeZone}`;
}

export function formatTimeRange(
  startTime: string,
  endTime: string | undefined,
  timeZone: string,
): string {
  const end = endTime ? toClock(endTime) : "selesai";
  return `${toClock(startTime)} – ${end} ${timeZone}`;
}

/** The answer a guest already gave, shown above the RSVP form. */
export function rsvpSummary(rsvp: GuestRsvp): string {
  if (rsvp.status !== "attending") return "Kamu berhalangan hadir.";
  const events = rsvp.events.length > 0 ? ` di ${rsvp.events.join(", ")}` : "";
  return `Kamu akan hadir (${rsvp.pax ?? 1} orang)${events}.`;
}
