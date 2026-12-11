import Link from "next/link";
import type { ReactNode } from "react";
import type { ProductionView } from "@/application/invitation/invitation-production-service";
import { BriefSummary } from "@/components/customer/brief-summary";
import {
  PRIMARY_BUTTON,
  SOFT_BUTTON_SM,
  SOFT_CARD,
} from "@/components/customer/soft-ui";
import {
  formatDateTime,
  formatNumber,
  formatShortDate,
} from "@/components/ui/format";
import {
  ChatIcon,
  CheckIcon,
  ExternalIcon,
  LinkIcon,
  LockIcon,
} from "@/components/ui/icons";
import { DATA_DETAILS_ID } from "./launch-checklist";
import type { EventFacts, InvitationOverview } from "./overview";

const CARD_TITLE = "text-base font-bold text-ink";

function Bar({
  percent,
  label,
}: {
  readonly percent: number;
  readonly label: string;
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
    >
      <div
        className="h-full rounded-full bg-brand"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

function Stat({
  label,
  value,
  detail,
  children,
}: {
  readonly label: string;
  readonly value: ReactNode;
  readonly detail?: string;
  readonly children?: ReactNode;
}) {
  return (
    <div className={`${SOFT_CARD} px-4 py-3`}>
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-0.5 text-2xl font-bold text-ink tabular-nums">{value}</p>
      {detail ? <p className="text-xs text-ink-soft">{detail}</p> : null}
      {children}
    </div>
  );
}

/** The four numbers at the top of "Ringkasan". */
export function SummaryStats({
  overview,
  event,
  basic,
}: {
  readonly overview: InvitationOverview;
  readonly event: EventFacts | null;
  /** Basic: the customer sends, so "terkirim"; otherwise the team sends, so "dibuka". */
  readonly basic: boolean;
}) {
  const { stats, sentCount, wishCount } = overview;
  const reached = basic ? sentCount : stats.opened;
  const percent =
    stats.total > 0 ? Math.round((reached / stats.total) * 100) : 0;
  let countdown = "—";
  if (event) {
    countdown =
      event.daysLeft > 0
        ? `${formatNumber(event.daysLeft)} hari`
        : event.daysLeft === 0
          ? "Hari ini"
          : "Selesai";
  }
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat
        label="Menuju hari H"
        value={countdown}
        detail={event ? event.shortDate : "Tanggal diisi tim"}
      />
      <Stat
        label={basic ? "Undangan terkirim" : "Undangan dibuka"}
        value={
          <>
            {formatNumber(reached)}
            <span className="text-base font-medium text-ink-soft">
              {" "}
              dari {formatNumber(stats.total)}
            </span>
          </>
        }
      >
        <Bar
          percent={percent}
          label={basic ? "Undangan terkirim" : "Undangan dibuka"}
        />
      </Stat>
      <Stat
        label="Konfirmasi hadir"
        value={formatNumber(stats.attending)}
        detail={`${formatNumber(stats.notAttending)} tidak hadir`}
      />
      <Stat
        label="Ucapan masuk"
        value={formatNumber(wishCount)}
        detail="dari tamu undangan"
      />
    </div>
  );
}

type StepState = "done" | "current" | "todo";

function StepRow({
  number,
  state,
  title,
  detail,
  children,
}: {
  readonly number: number;
  readonly state: StepState;
  readonly title: string;
  readonly detail: string;
  readonly children?: ReactNode;
}) {
  const tone =
    state === "done"
      ? "bg-ink text-white"
      : state === "current"
        ? "border-2 border-ink bg-brand text-ink"
        : "border-2 border-dashed border-ink/25 text-ink-soft";
  return (
    <li
      aria-current={state === "current" ? "step" : undefined}
      className="flex gap-3 border-t border-line px-4 py-3 first:border-t-0 sm:px-5"
    >
      <span
        className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${tone}`}
      >
        {state === "done" ? <CheckIcon size={14} /> : number}
        {state === "done" ? <span className="sr-only">Selesai: </span> : null}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`text-[15px] font-semibold ${state === "todo" ? "text-ink-soft" : "text-ink"}`}
        >
          {title}
        </p>
        <p className="text-sm text-ink-soft">{detail}</p>
        {children ? <div className="mt-3 space-y-3">{children}</div> : null}
      </div>
    </li>
  );
}

/** Before the invitation is live: where it stands, and what the customer still sends. */
export function ProgressSteps({
  invitation,
  checklist,
  dataChatHref,
}: {
  readonly invitation: ProductionView;
  readonly checklist: readonly string[];
  readonly dataChatHref: string | null;
}) {
  const dataAt = invitation.briefSubmittedAt;
  return (
    <section aria-labelledby="progress-title" className={SOFT_CARD}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-4 pb-2 sm:px-5">
        <h2 id="progress-title" className={CARD_TITLE}>
          Progres undangan
        </h2>
        <p className="text-sm text-ink-soft">Langkah {dataAt ? 3 : 2} dari 4</p>
      </div>
      <ol>
        <StepRow
          number={1}
          state="done"
          title="Pembayaran terverifikasi"
          detail="Selesai"
        />
        <StepRow
          number={2}
          state={dataAt ? "done" : "current"}
          title="Kirim data undangan ke admin"
          detail={
            dataAt
              ? `Diterima tim ${formatDateTime(dataAt)}`
              : "Tidak perlu mengisi formulir. Kirim lewat WhatsApp, tim yang menyusun undanganmu."
          }
        >
          {dataAt ? null : (
            <>
              <ul className="grid gap-x-5 gap-y-1.5 rounded-xl bg-brand-soft/70 px-4 py-3 text-sm text-ink sm:grid-cols-2">
                {checklist.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 size-1.5 shrink-0 rounded-full bg-ink/60"
                    />
                    {item}
                  </li>
                ))}
              </ul>
              {dataChatHref ? (
                <a
                  href={dataChatHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={PRIMARY_BUTTON}
                >
                  <ChatIcon size={18} />
                  Kirim data lewat WhatsApp
                  <span className="sr-only"> (tab baru)</span>
                </a>
              ) : null}
            </>
          )}
        </StepRow>
        <StepRow
          number={3}
          state={dataAt ? "current" : "todo"}
          title="Tim menyusun undangan"
          detail={
            dataAt
              ? "Sedang dikerjakan. Halaman ini diperbarui otomatis."
              : "Dimulai setelah datamu diterima"
          }
        />
        <StepRow
          number={4}
          state="todo"
          title="Undangan tayang"
          detail="Link aktif dan undangan siap dikirim ke tamu"
        />
      </ol>
    </section>
  );
}

function Field({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 text-[15px] text-ink">{children}</dd>
    </div>
  );
}

/** "Data undangan": the main facts, the rest behind "Lihat semua data". */
export function DataCard({
  invitation,
  event,
  publicUrl,
  revisionHref,
}: {
  readonly invitation: ProductionView;
  readonly event: EventFacts | null;
  readonly publicUrl: string | null;
  readonly revisionHref: string | null;
}) {
  const brief = invitation.brief;
  return (
    <section aria-labelledby="data-title" className={SOFT_CARD}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 sm:px-5">
        <h2 id="data-title" className={CARD_TITLE}>
          Data undangan
        </h2>
        {revisionHref ? (
          <a
            href={revisionHref}
            target="_blank"
            rel="noopener noreferrer"
            className={SOFT_BUTTON_SM}
          >
            Minta revisi ke admin
            <span className="sr-only"> (WhatsApp, tab baru)</span>
          </a>
        ) : null}
      </div>
      {brief ? (
        <>
          <dl className="grid gap-x-6 gap-y-3 px-4 py-3 sm:grid-cols-2 sm:px-5">
            <Field label="Mempelai">
              {brief.groom.fullName} & {brief.bride.fullName}
            </Field>
            <Field label="Tanggal & waktu">
              {event ? `${event.dateText} · ${event.timeText}` : "—"}
            </Field>
            <Field label="Lokasi">{event?.venue || "—"}</Field>
            <Field label="Link undangan">
              {publicUrl ? (
                <span className="break-all">
                  {publicUrl.replace(/^https?:\/\//, "")}
                </span>
              ) : (
                "Aktif setelah tayang"
              )}
            </Field>
          </dl>
          <details
            id={DATA_DETAILS_ID}
            className="group scroll-mt-24 border-t border-line"
          >
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 px-4 text-sm font-semibold text-ink sm:px-5 [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">Lihat semua data</span>
              <span className="hidden group-open:inline">
                Tutup data lengkap
              </span>
            </summary>
            <div className="border-t border-line px-4 py-4 sm:px-5">
              <BriefSummary brief={brief} />
            </div>
          </details>
        </>
      ) : (
        <p className="px-4 py-4 text-sm text-ink-soft sm:px-5">
          Tim mengisi data dari yang kamu kirim lewat WhatsApp. Setelah terisi,
          kamu bisa mengeceknya di sini.
        </p>
      )}
    </section>
  );
}

export const WISH_TIME = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

/** "RSVP & ucapan terbaru". */
export function RecentResponses({
  wishes,
  allHref,
}: {
  readonly wishes: InvitationOverview["wishes"];
  readonly allHref: string;
}) {
  return (
    <section aria-labelledby="recent-title" className={SOFT_CARD}>
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2 sm:px-5">
        <h2 id="recent-title" className={CARD_TITLE}>
          RSVP & ucapan terbaru
        </h2>
        <Link
          href={allHref}
          prefetch
          className="inline-flex min-h-9 items-center text-sm font-semibold text-ink underline underline-offset-4"
        >
          Lihat semua
        </Link>
      </div>
      {wishes.length === 0 ? (
        <p className="px-4 pb-4 text-sm text-ink-soft sm:px-5">
          Belum ada jawaban. Konfirmasi hadir dan ucapan tamu muncul di sini
          setelah undangan dikirim.
        </p>
      ) : (
        <ul>
          {wishes.slice(0, 3).map((wish) => (
            <li
              key={wish.id}
              className="border-t border-line px-4 py-3 sm:px-5"
            >
              <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-semibold text-ink">{wish.guestName}</span>
                <span className="text-xs text-ink-soft">
                  {WISH_TIME.format(new Date(wish.createdAt))}
                </span>
              </p>
              <p className="line-clamp-2 text-sm text-ink-soft">
                {wish.message}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Right column, top: done, or which step the invitation is at; "Riwayat" lists the dates. */
export function StatusCard({
  invitation,
}: {
  readonly invitation: ProductionView;
}) {
  const liveAt = invitation.publishedAt;
  const history = [
    { label: "Pesanan dibuat", at: invitation.createdAt },
    { label: "Data diterima tim", at: invitation.briefSubmittedAt },
    { label: "Undangan tayang", at: liveAt },
  ].filter((item): item is { label: string; at: string } => item.at !== null);
  return (
    <details className={`group ${SOFT_CARD}`}>
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span
          className={`grid size-9 shrink-0 place-items-center rounded-full ${liveAt ? "bg-status-ok-pale text-success" : "bg-brand-soft text-brand-ink"}`}
        >
          <CheckIcon size={16} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-ink">
            {liveAt ? "Semua tahap selesai" : "Undangan sedang disiapkan"}
          </span>
          <span className="block text-xs text-ink-soft">
            {liveAt
              ? `Tayang sejak ${formatShortDate(liveAt)}`
              : "Kami kabari begitu tayang"}
          </span>
        </span>
        <span className={SOFT_BUTTON_SM}>Riwayat</span>
      </summary>
      <ol className="space-y-1.5 border-t border-line px-4 py-3 text-sm">
        {history.map((item) => (
          <li key={item.label} className="flex justify-between gap-3">
            <span className="text-ink">{item.label}</span>
            <span className="text-ink-soft">{formatDateTime(item.at)}</span>
          </li>
        ))}
      </ol>
    </details>
  );
}

/** How the links work. Basic: one shared link, with or without a name in it. */
export function LinksCard({ basic }: { readonly basic: boolean }) {
  return (
    <section className={`${SOFT_CARD} space-y-3 px-4 py-4`}>
      <h2 className={CARD_TITLE}>
        {basic ? "Dua jenis link" : "Link personal"}
      </h2>
      {basic ? (
        <>
          <div className="flex gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-ink">
              <ChatIcon size={16} />
            </span>
            <p className="text-sm text-ink-soft">
              <strong className="font-semibold text-ink">
                Link dengan nama
              </strong>{" "}
              (…?to=Andi), dikirim dari daftar tamu. Undangan menyapa tamu
              dengan namanya.
            </p>
          </div>
          <div className="flex gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-ink">
              <LinkIcon size={16} />
            </span>
            <p className="text-sm text-ink-soft">
              <strong className="font-semibold text-ink">Link umum</strong>,
              tanpa nama. Cocok untuk grup WhatsApp atau media sosial.
            </p>
          </div>
          <p className="rounded-lg bg-paper px-3 py-2 text-xs text-ink-soft">
            Nama di link bisa diubah oleh siapa pun yang menerimanya, jadi hanya
            untuk sapaan, bukan pengaman.
          </p>
        </>
      ) : (
        <div className="flex gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-info-soft text-info">
            <LockIcon size={16} />
          </span>
          <p className="text-sm text-ink-soft">
            Setiap tamu menerima link unik dari tim. Daftar tamu hanya bisa
            dilihat olehmu dan tim.
          </p>
        </div>
      )}
    </section>
  );
}

export function HelpCard({ helpHref }: { readonly helpHref: string | null }) {
  if (!helpHref) return null;
  return (
    <section className={`${SOFT_CARD} flex items-center gap-3 px-4 py-3`}>
      <div className="min-w-0 flex-1">
        <h2 className="text-[15px] font-semibold text-ink">Butuh bantuan?</h2>
        <p className="text-xs text-ink-soft">
          Ubah isi undangan atau tanya apa saja.
        </p>
      </div>
      <a
        href={helpHref}
        target="_blank"
        rel="noopener noreferrer"
        className={SOFT_BUTTON_SM}
      >
        <ChatIcon size={14} />
        Chat admin
        <ExternalIcon />
        <span className="sr-only"> (WhatsApp, tab baru)</span>
      </a>
    </section>
  );
}
