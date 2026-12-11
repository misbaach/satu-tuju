"use client";

import { type ReactNode, useEffect, useState } from "react";
import {
  type MessageValues,
  renderMessage,
} from "@/domain/messaging/message-template";

/** What fills the placeholders; null when the team has not filled that data in yet. */
export interface PreviewValues {
  readonly nama: string;
  readonly link: string;
  readonly mempelai: string | null;
  readonly tanggal: string | null;
  readonly jam: string | null;
  readonly lokasi: string | null;
}

type DataKey = "mempelai" | "tanggal" | "jam" | "lokasi";

const DATA_LABELS: Readonly<Record<DataKey, string>> = {
  mempelai: "Nama mempelai",
  tanggal: "Tanggal",
  jam: "Jam",
  lokasi: "Lokasi",
};

const MISSING_TEXT: Readonly<Record<DataKey, string>> = {
  mempelai: "[nama mempelai belum diisi]",
  tanggal: "[tanggal belum diisi]",
  jam: "[jam belum diisi]",
  lokasi: "[lokasi belum diisi]",
};

const TOKEN =
  /\[(nama|mempelai|tanggal|jam|lokasi|link-undangan)\]|\{\{\s*([a-z_]+)\s*\}\}/g;

const KEY_OF: Readonly<Record<string, keyof PreviewValues | "judul">> = {
  nama: "nama",
  mempelai: "mempelai",
  nama_kedua_mempelai: "mempelai",
  tanggal: "tanggal",
  jam: "jam",
  lokasi: "lokasi",
  "link-undangan": "link",
  link_undangan: "link",
  judul: "judul",
};

// Private-use characters mark missing data between filling and formatting.
const OPEN = "";
const CLOSE = "";

function isDataKey(key: string): key is DataKey {
  return key in DATA_LABELS;
}

/** The exact text one guest receives (sent and copied as is). */
export function messageFor(text: string, values: PreviewValues): string {
  const message: MessageValues = {
    judul: "Undangan Pernikahan",
    nama: values.nama,
    link_undangan: values.link,
    nama_kedua_mempelai: values.mempelai ?? "",
    tanggal: values.tanggal ?? "",
    jam: values.jam ?? "",
    lokasi: values.lokasi ?? "",
  };
  return renderMessage(text, message).trim();
}

/** Placeholders filled in; missing data wrapped in markers for highlighting. */
function fill(text: string, values: PreviewValues): string {
  return text.replace(TOKEN, (match, bracket?: string, brace?: string) => {
    const key = KEY_OF[bracket ?? brace ?? ""];
    if (!key) return match;
    if (key === "judul") return "Undangan Pernikahan";
    const value = values[key];
    if (value) return value;
    return isDataKey(key) ? `${OPEN}${MISSING_TEXT[key]}${CLOSE}` : match;
  });
}

const INLINE = /(\*[^*\n]+?\*)|([^]*)|(https?:\/\/[^\s]+)/g;

/** WhatsApp formatting the guest will see: *bold*, links, and missing data. */
function inline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(INLINE)) {
    const start = match.index ?? 0;
    if (start > last) nodes.push(text.slice(last, start));
    const key = `${keyPrefix}-${index++}`;
    if (match[1]) {
      nodes.push(
        <strong key={key} className="font-bold">
          {inline(match[1].slice(1, -1), key)}
        </strong>,
      );
    } else if (match[2] !== undefined) {
      nodes.push(
        <mark
          key={key}
          className="rounded bg-brand-soft px-1 font-medium text-brand-ink"
        >
          {match[2]}
        </mark>,
      );
    } else if (match[3]) {
      nodes.push(
        <span key={key} className="break-all text-info underline">
          {match[3]}
        </span>,
      );
    }
    last = start + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

const TIME = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
});

/** One message as it lands in WhatsApp, for the guest in `values`. */
export function WhatsAppBubble({
  text,
  values,
  compact = false,
}: {
  readonly text: string;
  readonly values: PreviewValues;
  readonly compact?: boolean;
}) {
  const [time, setTime] = useState("");
  useEffect(() => setTime(TIME.format(new Date())), []);
  return (
    <div
      className={`rounded-2xl rounded-tl-md bg-surface shadow-[0_1px_2px_rgb(24_20_17/0.08)] ${compact ? "p-3.5 text-sm" : "p-5 text-[15px]"}`}
    >
      <p className="leading-relaxed break-words whitespace-pre-wrap text-ink">
        {inline(fill(text.trim(), values), "m")}
      </p>
      <p aria-hidden="true" className="mt-1 text-right text-xs text-ink-soft">
        {time}
      </p>
    </div>
  );
}
