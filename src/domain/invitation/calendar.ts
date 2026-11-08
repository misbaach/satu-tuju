import { TIME_ZONE_OFFSETS, type TimeZone } from "./brief-limits";

export interface CalendarEvent {
  readonly title: string;
  /** "2026-12-12". */
  readonly date: string;
  /** "08:00". */
  readonly startTime: string;
  /** Empty: two hours after the start. */
  readonly endTime?: string | undefined;
  readonly timeZone: TimeZone;
  readonly location: string;
  readonly details?: string;
}

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

/** "20261212T010000Z", the UTC form Google Calendar reads. */
function utcStamp(time: number): string {
  return new Date(time).toISOString().replace(/[-:]/g, "").replace(".000", "");
}

function instant(date: string, time: string, timeZone: TimeZone): number {
  return Date.parse(
    `${date}T${time.slice(0, 5)}:00${TIME_ZONE_OFFSETS[timeZone]}`,
  );
}

/**
 * "Simpan ke kalender": a Google Calendar link that opens with the event filled in. Null
 * when the date or time cannot be read.
 */
export function googleCalendarUrl(event: CalendarEvent): string | null {
  const start = instant(event.date, event.startTime, event.timeZone);
  if (Number.isNaN(start)) return null;
  const parsedEnd = event.endTime
    ? instant(event.date, event.endTime, event.timeZone)
    : Number.NaN;
  // An end before the start (e.g. "selesai") falls back to two hours.
  const end = parsedEnd > start ? parsedEnd : start + TWO_HOURS_MS;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${utcStamp(start)}/${utcStamp(end)}`,
    location: event.location,
  });
  if (event.details) params.set("details", event.details);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
