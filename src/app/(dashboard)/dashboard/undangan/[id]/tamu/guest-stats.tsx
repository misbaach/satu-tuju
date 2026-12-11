import type { ReactNode } from "react";
import type {
  EventRsvp,
  GuestStats,
} from "@/application/invitation/invitation-production-service";
import { formatNumber } from "@/components/ui/format";
import { ExternalIcon } from "@/components/ui/icons";
import type { PackageScope } from "@/domain/catalog/package-scope";

const CARD = "rounded-2xl border border-line bg-surface p-5 sm:p-6";

function Stat({
  label,
  value,
  dot,
}: {
  readonly label: string;
  readonly value: number;
  readonly dot: string;
}) {
  return (
    <div>
      <p className="flex items-center gap-2 text-[15px] text-ink-soft">
        <span aria-hidden="true" className={`size-2 rounded-full ${dot}`} />
        {label}
      </p>
      <p className="mt-1 text-3xl font-bold text-ink tabular-nums">
        {formatNumber(value)}
      </p>
    </div>
  );
}

/** "Kehadiran tamu": who answered, as one split bar and four numbers. */
function AttendanceCard({
  stats,
  events,
}: {
  readonly stats: GuestStats;
  readonly events: readonly EventRsvp[];
}) {
  const pending = Math.max(
    stats.total - stats.attending - stats.notAttending,
    0,
  );
  const share = (value: number) =>
    stats.total > 0 ? `${(value / stats.total) * 100}%` : "0%";
  return (
    <section aria-labelledby="attendance-title" className={CARD}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="attendance-title" className="text-lg font-bold text-ink">
          Kehadiran tamu
        </h2>
        <p className="text-[15px] text-ink-soft tabular-nums">
          {formatNumber(stats.attending)} dari {formatNumber(stats.total)} tamu
          hadir
        </p>
      </div>
      <div
        aria-hidden="true"
        className="mt-4 flex h-2 overflow-hidden rounded-full bg-muted"
      >
        <span
          className="bg-status-info"
          style={{ width: share(stats.attending) }}
        />
        <span
          className="bg-[#e4572e]"
          style={{ width: share(stats.notAttending) }}
        />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Hadir" value={stats.attending} dot="bg-status-info" />
        <Stat
          label="Tidak hadir"
          value={stats.notAttending}
          dot="bg-[#e4572e]"
        />
        <Stat label="Belum konfirmasi" value={pending} dot="bg-ink-soft/60" />
        <Stat label="Tamu tambahan" value={stats.extraPax} dot="bg-brand" />
      </div>
      {events.length === 0 ? (
        <p className="mt-5 text-sm text-ink-soft">
          Statistik per acara muncul setelah tamu memilih acara. Aktifkan
          "Tampilkan pilihan acara" di Pengaturan RSVP.
        </p>
      ) : (
        <ul className="mt-5 grid gap-2 border-t border-line pt-4 sm:grid-cols-2">
          {events.map((event) => (
            <li
              key={event.title}
              className="flex items-baseline justify-between gap-3 rounded-xl bg-paper px-3 py-2 text-sm"
            >
              <span className="text-ink">{event.title}</span>
              <span className="text-ink-soft tabular-nums">
                <strong className="text-ink">
                  {formatNumber(event.pax)} orang
                </strong>{" "}
                / {formatNumber(event.guests)} undangan
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Row({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 text-[15px]">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="text-right font-semibold text-ink">{children}</dd>
    </div>
  );
}

/** Above "Semua tamu": attendance, then the package and its WhatsApp quota. */
export function GuestStatsCards({
  stats,
  events,
  packageName,
  blastQuota,
  helpUrl,
  scope,
}: {
  readonly scope: PackageScope;
  readonly stats: GuestStats;
  readonly events: readonly EventRsvp[];
  readonly packageName: string;
  readonly blastQuota: number;
  readonly helpUrl: string | null;
}) {
  const responded = stats.attending + stats.notAttending;
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <AttendanceCard stats={stats} events={events} />
      <section aria-labelledby="package-title" className={CARD}>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="package-title" className="text-lg font-bold text-ink">
            Paket {packageName}
          </h2>
          {helpUrl ? (
            <a
              href={helpUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[15px] font-medium text-ink underline underline-offset-4"
            >
              {scope.waBlast ? "Tambah kuota" : "Upgrade paket"}
              <ExternalIcon />
              <span className="sr-only"> (WhatsApp, tab baru)</span>
            </a>
          ) : null}
        </div>
        <dl>
          <Row label="Kuota Smart WhatsApp">
            {scope.waBlast ? (
              blastQuota > 0 ? (
                <span className="tabular-nums">
                  {formatNumber(stats.total)} / {formatNumber(blastQuota)}
                </span>
              ) : (
                "Sebar manual"
              )
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-sm font-medium text-ink">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-current"
                />
                Tidak termasuk paket ini
              </span>
            )}
          </Row>
          <Row label="Kuota WhatsApp manual">Tanpa batas</Row>
          <Row label="Total RSVP">
            <span className="tabular-nums">{formatNumber(responded)}</span>
          </Row>
        </dl>
      </section>
    </div>
  );
}
