import type { EventIcon } from "@/domain/invitation/brief-limits";

/** Line drawings for "Kustom ikon acara"; they take the theme's primary colour. */
const PATHS: Readonly<Record<Exclude<EventIcon, "none">, readonly string[]>> = {
  rings: [
    "M9 20a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z",
    "M15 20a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z",
    "M10 6l2-3 2 3-2 2z",
  ],
  mosque: [
    "M4 21V12a8 8 0 0 1 16 0v9z",
    "M12 4V2M10 21v-5a2 2 0 0 1 4 0v5",
    "M2 21h20",
  ],
  church: [
    "M12 2v4M10 4h4",
    "M5 21V11l7-5 7 5v10z",
    "M10 21v-4a2 2 0 0 1 4 0v4",
  ],
  cheers: [
    "M8 3h4l-1 7a2 2 0 0 1-2 0z",
    "M12 3h4l1 7a2 2 0 0 1-2 0z",
    "M9 10v8M15 10v8M6 21h6M12 21h6",
  ],
  flower: [
    "M12 7a3 3 0 1 1 3 3 3 3 0 1 1-3 3 3 3 0 1 1-3-3 3 3 0 1 1 3-3Z",
    "M12 13v8M12 17c-2-1-4-1-5 0M12 19c2-1 4-1 5 0",
  ],
};

export const EVENT_ICON_LABELS: Readonly<Record<EventIcon, string>> = {
  none: "Tanpa ikon",
  rings: "Cincin",
  mosque: "Masjid",
  church: "Gereja",
  cheers: "Bersulang",
  flower: "Bunga",
};

export function EventIconImage({
  icon,
  className = "size-10",
}: {
  readonly icon: EventIcon;
  readonly className?: string;
}) {
  if (icon === "none") return null;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {PATHS[icon].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
