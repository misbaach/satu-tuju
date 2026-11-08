"use client";

import { FieldLabel } from "@puckeditor/core";

const INPUT_CLASSES =
  "w-full rounded border border-line-strong bg-surface px-2 py-1.5 text-sm";

/** Offsets for Indonesian time zones; countdown targets are stored with an offset. */
const ZONE_OFFSETS = { WIB: "+07:00", WITA: "+08:00", WIT: "+09:00" } as const;
type Zone = keyof typeof ZONE_OFFSETS;
const ZONES_BY_OFFSET: Readonly<Record<string, Zone>> = {
  "+07:00": "WIB",
  "+08:00": "WITA",
  "+09:00": "WIT",
};
const ZONED_DATE_TIME =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::\d{2})?([+-]\d{2}:\d{2})$/;

function splitDateTime(value: string | undefined): {
  local: string;
  zone: Zone;
} {
  const [, local = "", offset = ""] = value?.match(ZONED_DATE_TIME) ?? [];
  return { local, zone: ZONES_BY_OFFSET[offset] ?? "WIB" };
}

export function PlainDateTimeField({
  type,
  label,
  value,
  onChange,
}: {
  readonly type: "date" | "time";
  readonly label: string;
  readonly value: string | undefined;
  readonly onChange: (value: string) => void;
}) {
  return (
    <FieldLabel label={label}>
      <input
        type={type}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        className={INPUT_CLASSES}
      />
    </FieldLabel>
  );
}

/** Date + time + zone, stored as ISO 8601 with offset, e.g. 2026-12-12T09:00:00+07:00. */
export function ZonedDateTimeField({
  label,
  value,
  onChange,
}: {
  readonly label: string;
  readonly value: string | undefined;
  readonly onChange: (value: string) => void;
}) {
  const { local, zone } = splitDateTime(value);
  const emit = (nextLocal: string, nextZone: Zone) => {
    if (nextLocal) {
      onChange(`${nextLocal}:00${ZONE_OFFSETS[nextZone]}`);
    }
  };
  return (
    <FieldLabel label={label} el="div">
      <div className="flex gap-2">
        <input
          type="datetime-local"
          aria-label={label}
          value={local}
          onChange={(event) => emit(event.target.value, zone)}
          className={INPUT_CLASSES}
        />
        <select
          aria-label="Zona waktu"
          value={zone}
          onChange={(event) => emit(local, event.target.value as Zone)}
          className="rounded-lg border border-line-strong bg-surface px-2 text-sm"
        >
          {Object.keys(ZONE_OFFSETS).map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </div>
    </FieldLabel>
  );
}
