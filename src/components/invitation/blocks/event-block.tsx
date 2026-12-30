import type { ReactNode } from "react";
import type { BlockProps } from "@/domain/invitation/block-schemas";
import { googleCalendarUrl } from "@/domain/invitation/calendar";
import { EventIconImage } from "../event-icons";
import { formatEventDate, formatTimeRange } from "../format";
import { CalendarIcon, MapIcon } from "../icons";
import type { RenderContext } from "../render-context";
import { Section, SectionTitle } from "../section";

function IconDivider({ children }: { readonly children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-center gap-4 text-(--inv-primary)"
    >
      <span className="h-px w-16 bg-current" />
      {children}
      <span className="h-px w-16 bg-current" />
    </div>
  );
}

/** "Hari Pernikahan" and its intro, above the first event card. */
function EventSectionHeader({
  title,
  intro,
}: {
  readonly title: string;
  readonly intro: string;
}) {
  if (!title && !intro) return null;
  return (
    <div className="space-y-2">
      {title ? (
        <h2 className="inv-heading text-2xl text-(--inv-primary)">{title}</h2>
      ) : null}
      {intro ? (
        <p className="mx-auto max-w-md text-sm whitespace-pre-line">{intro}</p>
      ) : null}
    </div>
  );
}

function Dresscode({
  note,
  colors,
}: {
  readonly note: string;
  readonly colors: BlockProps<"event">["dresscodeColors"];
}) {
  if (!note && colors.length === 0) return null;
  return (
    <div data-part="dresscode" className="space-y-2">
      <p className="text-sm opacity-80">Dresscode</p>
      {colors.length > 0 ? (
        <ul className="flex flex-wrap justify-center gap-3">
          {colors.map(({ color }) => (
            <li
              key={color}
              className="flex w-16 flex-col items-center gap-1 text-center"
            >
              <span
                aria-hidden="true"
                style={{ backgroundColor: color }}
                className="size-8 rounded-full border border-black/10"
              />
              <span className="font-mono text-[10px] tracking-wide break-all opacity-80">
                {color.toUpperCase()}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {note ? <p className="text-sm whitespace-pre-line">{note}</p> : null}
    </div>
  );
}

/** "Simpan ke kalender": Google Calendar opens with the event filled in. */
/** "Simpan ke Kalender" (Google Calendar); a theme may pass its own button look. */
export function CalendarLink({
  props,
  coupleTitle,
  className = "inline-flex min-h-11 items-center gap-2 rounded-full border border-(--inv-button) px-6 text-sm font-medium text-(--inv-button)",
  iconClassName = "size-4",
}: {
  readonly props: BlockProps<"event">;
  readonly coupleTitle: string | undefined;
  readonly className?: string;
  readonly iconClassName?: string;
}) {
  const url = googleCalendarUrl({
    title: coupleTitle ? `${props.title} · ${coupleTitle}` : props.title,
    date: props.date,
    startTime: props.startTime,
    endTime: props.endTime,
    timeZone: props.timeZone,
    location: [props.venue, props.address].filter(Boolean).join(", "),
  });
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      <CalendarIcon className={iconClassName} />
      Simpan ke Kalender
      <span className="sr-only"> (tab baru)</span>
    </a>
  );
}

/** "Hari dan Tanggal | Waktu", then "Lokasi", the layout guests know from printed cards. */
export function EventBlock({
  props,
  context,
}: {
  readonly props: BlockProps<"event">;
  readonly context: RenderContext;
}) {
  return (
    <Section className="space-y-6">
      <EventSectionHeader
        title={props.sectionTitle}
        intro={props.sectionIntro}
      />
      <div
        data-part="event-card"
        className="space-y-6 rounded-2xl border border-(--inv-secondary)/40 px-5 py-8"
      >
        {props.icon !== "none" ? (
          <div className="flex justify-center text-(--inv-primary)">
            <EventIconImage icon={props.icon} className="size-12" />
          </div>
        ) : null}
        <SectionTitle>{props.title}</SectionTitle>
        {props.description ? (
          <p className="text-sm whitespace-pre-line opacity-80">
            {props.description}
          </p>
        ) : null}
        <IconDivider>
          <CalendarIcon />
        </IconDivider>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm opacity-80">Hari dan Tanggal</p>
            <p className="inv-heading text-lg">{formatEventDate(props.date)}</p>
          </div>
          <div>
            <p className="text-sm opacity-80">Waktu</p>
            <p className="inv-heading text-lg">
              {formatTimeRange(props.startTime, props.endTime, props.timeZone)}
            </p>
          </div>
        </div>
        <CalendarLink props={props} coupleTitle={context.coupleTitle} />
        <IconDivider>
          <MapIcon />
        </IconDivider>
        <div className="space-y-1">
          <p className="text-sm opacity-80">Lokasi</p>
          <p className="inv-heading text-2xl text-(--inv-primary)">
            {props.venue}
          </p>
          {props.address ? (
            <p className="whitespace-pre-line">{props.address}</p>
          ) : null}
        </div>
        {props.mapsUrl ? (
          <a
            href={props.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-(--inv-button) px-6 text-sm font-medium text-(--inv-button-text)"
          >
            <MapIcon className="size-4" />
            Lihat Lokasi
            <span className="sr-only"> (tab baru)</span>
          </a>
        ) : null}
        <Dresscode note={props.dresscodeNote} colors={props.dresscodeColors} />
        {props.streamUrl ? (
          <a
            href={props.streamUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block min-h-11 text-sm text-(--inv-primary) underline underline-offset-4"
          >
            Tonton siaran langsung
            <span className="sr-only"> (tab baru)</span>
          </a>
        ) : null}
      </div>
    </Section>
  );
}
