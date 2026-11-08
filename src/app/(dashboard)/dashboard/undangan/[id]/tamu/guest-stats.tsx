import type { ReactNode } from "react";
import type {
  EventRsvp,
  GuestStats,
} from "@/application/invitation/invitation-production-service";
import { formatNumber } from "@/components/ui/format";
import { ExternalIcon } from "@/components/ui/icons";
import { RsvpDonut } from "@/components/workspace/rsvp-donut";

function Card({
  title,
  action,
  children,
}: {
  readonly title: string;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <section className="nb-card flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 border-b border-line pb-2">
        <h2 className="font-semibold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Meter({
  label,
  value,
  max,
  caption,
}: {
  readonly label: string;
  readonly value: number;
  readonly max: number;
  readonly caption: string;
}) {
  const share = max > 0 ? Math.min(value / max, 1) * 100 : 0;
  return (
    <div className="space-y-1">
      <p className="text-sm text-ink">{label}</p>
      <div className="relative h-6 overflow-hidden rounded-md border-2 border-ink bg-muted">
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 bg-gold"
          style={{ width: `${share}%` }}
        />
        <span className="relative flex h-full items-center justify-center text-xs font-bold text-ink tabular-nums">
          {caption}
        </span>
      </div>
    </div>
  );
}

/** "5 Pax / 3 undangan", as the couple counts a table. */
function EventRow({ event }: { readonly event: EventRsvp }) {
  return (
    <li className="space-y-1">
      <p className="text-sm text-ink">{event.title}</p>
      <p className="rounded-md border border-ink/20 bg-muted px-2 py-1 text-center text-sm text-ink tabular-nums">
        <strong>{formatNumber(event.pax)} orang</strong> /{" "}
        {formatNumber(event.guests)} undangan
      </p>
    </li>
  );
}

/** The three cards above "Semua tamu": RSVP, package quota, RSVP per event. */
export function GuestStatsCards({
  stats,
  events,
  packageName,
  blastQuota,
  helpUrl,
}: {
  readonly stats: GuestStats;
  readonly events: readonly EventRsvp[];
  readonly packageName: string;
  readonly blastQuota: number;
  readonly helpUrl: string | null;
}) {
  const responded = stats.attending + stats.notAttending;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card title="Statistik Tamu">
        <RsvpDonut stats={stats} center="ratio" />
        {helpUrl ? (
          <a
            href={helpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline underline-offset-4"
          >
            Tambah Kuota
            <span className="sr-only"> (WhatsApp, tab baru)</span>
          </a>
        ) : null}
      </Card>

      <Card
        title="Paket Pengantin"
        action={
          helpUrl ? (
            <a
              href={helpUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1 text-sm text-ink underline underline-offset-4"
            >
              Upgrade paket
              <ExternalIcon />
              <span className="sr-only">(WhatsApp, tab baru)</span>
            </a>
          ) : null
        }
      >
        <p className="text-sm text-ink-soft">
          Paket aktif: <strong className="text-ink">{packageName}</strong>
        </p>
        <div className="space-y-3">
          <Meter
            label="Kuota Smart WhatsApp"
            value={stats.total}
            max={blastQuota}
            caption={
              blastQuota > 0
                ? `${formatNumber(stats.total)} / ${formatNumber(blastQuota)}`
                : "Sebar manual"
            }
          />
          <Meter
            label="Kuota WhatsApp Manual"
            value={0}
            max={1}
            caption="Tanpa batas"
          />
          <Meter
            label="Total RSVP"
            value={responded}
            max={stats.total}
            caption={formatNumber(responded)}
          />
        </div>
      </Card>

      <Card title="Statistik RSVP per Acara">
        {events.length === 0 ? (
          <p className="text-sm text-ink-soft">
            Belum ada tamu yang memilih acara. Aktifkan "Tampilkan pilihan
            acara" di Pengaturan RSVP.
          </p>
        ) : (
          <ul className="space-y-2">
            {events.map((event) => (
              <EventRow key={event.title} event={event} />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
