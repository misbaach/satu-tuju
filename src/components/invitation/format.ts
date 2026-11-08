import { formatBriefDate } from "@/domain/invitation/apply-brief";

/** Calendar dates are stored without a zone; the domain formatter keeps the day fixed. */
export const formatEventDate = formatBriefDate;

function toClock(time: string): string {
  return time.slice(0, 5).replace(":", ".");
}

export function formatTimeRange(
  startTime: string,
  endTime: string | undefined,
  timeZone: string,
): string {
  const end = endTime ? toClock(endTime) : "selesai";
  return `${toClock(startTime)} – ${end} ${timeZone}`;
}
