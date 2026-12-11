"use client";

import Form from "next/form";
import Link from "next/link";
import {
  type ReactNode,
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import type { MessageData } from "@/components/customer/message-data";
import {
  FIELD,
  PRIMARY_BUTTON_SM,
  SOFT_BUTTON_SM,
  SOFT_CARD,
} from "@/components/customer/soft-ui";
import { messageFor } from "@/components/customer/whatsapp-preview";
import { buttonClass } from "@/components/ui/button-styles";
import { Dialog } from "@/components/ui/dialog";
import { formatNumber, formatPhoneNumber } from "@/components/ui/format";
import {
  CopyIcon,
  LinkIcon,
  MoreIcon,
  SearchIcon,
  TrashIcon,
  WhatsAppIcon,
} from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { whatsAppUrlFor } from "@/domain/messaging/whatsapp-link";
import { DELIVERY_PARAM, type DeliveryFilter } from "./delivery-filter";

export interface SenderGuest {
  readonly id: string;
  readonly name: string;
  readonly phoneNumber: string | null;
  readonly sent: boolean;
  /** Absolute link: /u/<slug>?to=<nama>. */
  readonly link: string;
}

type Change =
  | { readonly kind: "sent"; readonly ids: readonly string[] }
  | { readonly kind: "removed"; readonly ids: readonly string[] };

function applyChange(
  guests: readonly SenderGuest[],
  change: Change,
): readonly SenderGuest[] {
  const ids = new Set(change.ids);
  return change.kind === "removed"
    ? guests.filter((guest) => !ids.has(guest.id))
    : guests.map((guest) =>
        ids.has(guest.id) ? { ...guest, sent: true } : guest,
      );
}

/** Columns on wider screens: No · Tamu · Status · Aksi. */
const COLUMNS = "md:grid-cols-[2rem_minmax(0,1fr)_7rem_10rem]";

const MENU_ITEM =
  "flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-ink hover:bg-paper disabled:cursor-not-allowed disabled:opacity-50";

/** "⋯": copy the link or the text, or remove the guest. */
function RowMenu({
  guest,
  message,
  blocked,
  onRemove,
}: {
  readonly guest: SenderGuest;
  readonly message: string;
  readonly blocked: boolean;
  readonly onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const copy = async (text: string, notice: string) => {
    setOpen(false);
    try {
      await navigator.clipboard.writeText(text);
      toast(notice);
    } catch {
      toast("Gagal menyalin. Coba lagi.", "error");
    }
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Opsi lain untuk ${guest.name}`}
        className="inline-flex size-9 items-center justify-center rounded-lg text-ink-soft hover:bg-paper hover:text-ink"
      >
        <MoreIcon />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-1 w-48 rounded-xl border border-line bg-surface p-1.5 shadow-[0_12px_32px_rgb(24_20_17/0.14)]"
        >
          <button
            type="button"
            role="menuitem"
            disabled={blocked}
            onClick={() =>
              copy(guest.link, `Link untuk ${guest.name} disalin.`)
            }
            className={MENU_ITEM}
          >
            <LinkIcon size={16} />
            Salin link
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={blocked}
            onClick={() => copy(message, `Pesan untuk ${guest.name} disalin.`)}
            className={MENU_ITEM}
          >
            <CopyIcon size={16} />
            Salin text pesan
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onRemove();
            }}
            className={`${MENU_ITEM} text-danger hover:bg-status-warn-soft`}
          >
            <TrashIcon />
            Hapus tamu
          </button>
        </div>
      ) : null}
    </div>
  );
}

function SendButton({
  guest,
  message,
  blocked,
  onOpened,
  quiet = false,
  children,
}: {
  readonly guest: SenderGuest;
  readonly message: string;
  readonly blocked: boolean;
  readonly onOpened: () => void;
  /** Already sent: a quieter button, so the unsent rows stand out. */
  readonly quiet?: boolean;
  readonly children: ReactNode;
}) {
  const style = `${quiet ? SOFT_BUTTON_SM : PRIMARY_BUTTON_SM} whitespace-nowrap`;
  if (blocked) {
    return (
      <button type="button" disabled className={style}>
        <WhatsAppIcon />
        {children}
      </button>
    );
  }
  return (
    <a
      href={whatsAppUrlFor(guest.phoneNumber, message)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onOpened}
      className={style}
    >
      <WhatsAppIcon />
      {children}
      <span className="sr-only"> lewat WhatsApp (tab baru)</span>
    </a>
  );
}

function AskSent({
  name,
  onAnswer,
}: {
  readonly name: string;
  readonly onAnswer: (sent: boolean) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-brand-soft/70 px-3 py-2 text-sm text-brand-ink col-span-2 md:col-span-4">
      <span className="font-semibold">Sudah terkirim ke {name}?</span>
      <button
        type="button"
        onClick={() => onAnswer(true)}
        className={PRIMARY_BUTTON_SM}
      >
        Ya, terkirim
      </button>
      <button
        type="button"
        onClick={() => onAnswer(false)}
        className={SOFT_BUTTON_SM}
      >
        Belum
      </button>
    </div>
  );
}

function GuestRow({
  number,
  guest,
  message,
  blocked,
  asking,
  onOpened,
  onAnswer,
  onRemove,
}: {
  readonly number: number;
  readonly guest: SenderGuest;
  readonly message: string;
  readonly blocked: boolean;
  readonly asking: boolean;
  readonly onOpened: () => void;
  readonly onAnswer: (sent: boolean) => void;
  readonly onRemove: () => void;
}) {
  return (
    <li
      className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b border-line px-4 py-2.5 last:border-b-0 sm:px-5 md:gap-x-4 ${COLUMNS}`}
    >
      <span className="hidden text-sm text-ink-soft tabular-nums md:block">
        {number}
      </span>
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink">{guest.name}</p>
        <p className="truncate text-xs text-ink-soft">
          {guest.phoneNumber
            ? formatPhoneNumber(guest.phoneNumber)
            : "Tanpa nomor, pilih kontak di WhatsApp"}
        </p>
      </div>
      <span
        className={`col-start-1 w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold md:col-start-auto ${guest.sent ? "bg-status-ok-pale text-success" : "bg-muted text-ink-soft"}`}
      >
        {guest.sent ? "Terkirim" : "Belum dikirim"}
      </span>
      <div className="col-start-2 row-span-2 row-start-1 flex items-center justify-end gap-1 md:col-start-auto md:row-span-1 md:row-start-auto">
        <SendButton
          guest={guest}
          message={message}
          blocked={blocked}
          onOpened={onOpened}
          quiet={guest.sent}
        >
          {guest.sent ? "Kirim lagi" : "Kirim"}
          <span className="sr-only"> ke {guest.name}</span>
        </SendButton>
        <RowMenu
          guest={guest}
          message={message}
          blocked={blocked}
          onRemove={onRemove}
        />
      </div>
      {asking ? <AskSent name={guest.name} onAnswer={onAnswer} /> : null}
    </li>
  );
}

function Toolbar({
  delivery,
  counts,
  search,
  basePath,
}: {
  readonly delivery: DeliveryFilter;
  readonly counts: Readonly<Record<DeliveryFilter, number>>;
  readonly search: string | undefined;
  readonly basePath: string;
}) {
  const hrefFor = (filter: DeliveryFilter) => {
    const params = new URLSearchParams();
    const value = DELIVERY_PARAM[filter];
    if (value) params.set("status", value);
    if (search) params.set("cari", search);
    const query = params.toString();
    return `${basePath}${query ? `?${query}` : ""}`;
  };
  const filters: readonly { key: DeliveryFilter; label: string }[] = [
    { key: "all", label: "Semua" },
    { key: "unsent", label: "Belum" },
    { key: "sent", label: "Terkirim" },
  ];
  const status = DELIVERY_PARAM[delivery];
  return (
    <div className="flex flex-wrap items-center gap-2 px-4 pb-3 sm:px-5">
      <nav aria-label="Saring tamu" className="flex rounded-xl bg-muted p-1">
        {filters.map((filter) => (
          <Link
            key={filter.key}
            href={hrefFor(filter.key)}
            // Three links: each loads its list before the click.
            prefetch
            aria-current={delivery === filter.key ? "page" : undefined}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg px-3 text-sm font-medium text-ink-soft aria-[current=page]:bg-surface aria-[current=page]:font-semibold aria-[current=page]:text-ink aria-[current=page]:shadow-sm"
          >
            {filter.label}
            <span className="tabular-nums">
              {formatNumber(counts[filter.key])}
            </span>
          </Link>
        ))}
      </nav>
      <Form action={basePath} className="min-w-48 flex-1">
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <label className="relative block">
          <span className="sr-only">Cari nama atau nomor</span>
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-soft">
            <SearchIcon />
          </span>
          <input
            type="search"
            name="cari"
            defaultValue={search}
            placeholder="Cari nama atau nomor"
            className={`${FIELD} min-h-11 pl-9`}
          />
        </label>
      </Form>
    </div>
  );
}

/** "Daftar tamu": progress, filter and search, the next guest to send, and each row. */
export function GuestTable({
  guests,
  message,
  data,
  blockedReason,
  counts,
  delivery,
  search,
  basePath,
  offset,
  footer,
  markSent,
  removeGuests,
  adding = [],
}: {
  readonly guests: readonly SenderGuest[];
  readonly message: string;
  readonly data: MessageData;
  readonly blockedReason: string | null;
  readonly counts: Readonly<Record<DeliveryFilter, number>>;
  readonly delivery: DeliveryFilter;
  readonly search: string | undefined;
  readonly basePath: string;
  /** Rows before this page, for the numbering. */
  readonly offset: number;
  readonly footer: ReactNode;
  readonly markSent: (ids: readonly string[]) => Promise<void>;
  readonly removeGuests: (ids: readonly string[]) => Promise<void>;
  /** Names being added right now: shown at once, replaced by the saved rows. */
  readonly adding?: readonly string[];
}) {
  const [shown, change] = useOptimistic(guests, applyChange);
  const { toast } = useToast();
  const [, startTransition] = useTransition();
  const [asking, setAsking] = useState<string | null>(null);
  const [removing, setRemoving] = useState<SenderGuest | null>(null);

  const run = (next: Change, action: () => Promise<void>) =>
    startTransition(async () => {
      change(next);
      await action();
    });

  const messageOf = (guest: SenderGuest) =>
    messageFor(message, { nama: guest.name, link: guest.link, ...data });
  const blocked = blockedReason !== null;
  const answer = (guest: SenderGuest, sent: boolean) => {
    setAsking(null);
    if (!sent) return;
    run({ kind: "sent", ids: [guest.id] }, () => markSent([guest.id]));
    toast(`${guest.name} ditandai terkirim.`);
  };

  // Counted on the page as shown, so a send updates the bar at once.
  const sentNow =
    counts.sent +
    shown.filter((guest) => guest.sent).length -
    guests.filter((guest) => guest.sent).length;
  const percent = counts.all > 0 ? Math.round((sentNow / counts.all) * 100) : 0;
  const next = blocked ? undefined : shown.find((guest) => !guest.sent);

  return (
    <section
      aria-labelledby="guest-table-title"
      className={`${SOFT_CARD} overflow-hidden`}
    >
      <div className="px-4 pt-4 pb-3 sm:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 id="guest-table-title" className="text-base font-bold text-ink">
            Daftar tamu
          </h2>
          <p className="text-sm text-ink-soft tabular-nums">
            <strong className="text-ink">{formatNumber(sentNow)}</strong> dari{" "}
            {formatNumber(counts.all)} undangan terkirim
          </p>
        </div>
        <div
          role="progressbar"
          aria-label="Undangan terkirim"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <Toolbar
        delivery={delivery}
        counts={counts}
        search={search}
        basePath={basePath}
      />

      {blockedReason ? (
        <p className="mx-4 mb-3 rounded-lg bg-brand-soft/70 px-3 py-2 text-sm text-brand-ink sm:mx-5">
          {blockedReason}
        </p>
      ) : null}

      {next ? (
        <div className="mx-4 mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-brand/60 bg-brand-soft/50 px-3 py-2 sm:mx-5">
          <p className="min-w-0 flex-[1_1_15rem] text-sm text-ink">
            <span className="text-xs font-bold tracking-wider text-brand-ink uppercase">
              Kirim berikutnya:
            </span>{" "}
            <strong className="font-semibold">{next.name}</strong>
          </p>
          <SendButton
            guest={next}
            message={messageOf(next)}
            blocked={false}
            onOpened={() => setAsking(next.id)}
          >
            Kirim ke {next.name}
          </SendButton>
        </div>
      ) : null}

      <div
        className={`hidden gap-4 border-y border-line bg-paper px-5 py-2 text-xs font-semibold tracking-wider text-ink-soft uppercase md:grid ${COLUMNS}`}
      >
        <span>No</span>
        <span>Tamu</span>
        <span>Status</span>
        <span className="text-right">Aksi</span>
      </div>

      {adding.length > 0 ? (
        <ul
          aria-label="Sedang ditambahkan"
          className="border-t border-line md:border-t-0"
        >
          {adding.map((name) => (
            <li
              key={`adding-${name}`}
              className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-line bg-paper/60 px-4 py-2.5 sm:px-5 ${COLUMNS}`}
            >
              <span className="hidden md:block" />
              <p className="truncate font-semibold text-ink">{name}</p>
              <span className="w-fit rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-ink-soft">
                Menyimpan…
              </span>
              <span className="hidden md:block" />
            </li>
          ))}
        </ul>
      ) : null}

      {shown.length === 0 && adding.length === 0 ? (
        <p className="border-t border-line px-5 py-8 text-center text-sm text-ink-soft">
          {search || delivery !== "all"
            ? "Tidak ada tamu yang cocok."
            : "Belum ada tamu. Tulis nama di kartu Tambah tamu."}
        </p>
      ) : (
        <ul className="border-t border-line md:border-t-0">
          {shown.map((guest, index) => (
            <GuestRow
              key={guest.id}
              number={offset + index + 1}
              guest={guest}
              message={messageOf(guest)}
              blocked={blocked}
              asking={asking === guest.id}
              onOpened={() => setAsking(guest.id)}
              onAnswer={(sent) => answer(guest, sent)}
              onRemove={() => setRemoving(guest)}
            />
          ))}
        </ul>
      )}

      <div className="border-t border-line px-4 py-3 text-sm text-ink-soft sm:px-5">
        {footer}
      </div>

      {removing ? (
        <Dialog
          title="Hapus tamu?"
          width="sm"
          onClose={() => setRemoving(null)}
          footer={
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setRemoving(null)}
                className={buttonClass("secondary", "md")}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const guest = removing;
                  setRemoving(null);
                  run({ kind: "removed", ids: [guest.id] }, () =>
                    removeGuests([guest.id]),
                  );
                  toast(`${guest.name} dihapus dari daftar.`, "info");
                }}
                className={buttonClass("danger", "md")}
              >
                Ya, hapus
              </button>
            </div>
          }
        >
          <p className="text-sm text-ink">
            {removing.name} dihapus dari daftar, dan link-nya tidak lagi
            tercatat di sini.
          </p>
        </Dialog>
      ) : null}
    </section>
  );
}
