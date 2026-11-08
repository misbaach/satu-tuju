import type { GuestStats } from "@/application/invitation/invitation-production-service";
import {
  DONUT_CIRCUMFERENCE,
  DONUT_RADIUS,
  donutSegmentLength,
} from "@/components/ui/donut-geometry";
import { formatNumber } from "@/components/ui/format";

/**
 * Validated with the dataviz palette checks (CVD ΔE 31, contrast ≥ 3:1 on white).
 * "Belum konfirmasi" is the remainder, drawn as the neutral track, not a series colour.
 */
const ATTENDING = "#2563eb";
const NOT_ATTENDING = "#ea580c";
const TRACK = "#e5dccb";

const STROKE = 14;

function Segment({
  value,
  total,
  offset,
  color,
  label,
}: {
  readonly value: number;
  readonly total: number;
  readonly offset: number;
  readonly color: string;
  readonly label: string;
}) {
  if (value === 0) return null;
  const length = donutSegmentLength(value, total);
  return (
    <circle
      cx="50"
      cy="50"
      r={DONUT_RADIUS}
      fill="none"
      stroke={color}
      strokeWidth={STROKE}
      strokeDasharray={`${length} ${DONUT_CIRCUMFERENCE - length}`}
      strokeDashoffset={-offset}
      className="transition-opacity duration-150 hover:opacity-80"
    >
      <title>{label}</title>
    </circle>
  );
}

function Row({
  swatch,
  label,
  value,
}: {
  readonly swatch: string | null;
  readonly label: string;
  readonly value: number;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-1.5 text-sm last:border-b-0">
      <dt className="flex items-center gap-2 text-ink">
        <span
          aria-hidden="true"
          className="size-2.5 shrink-0 rounded-sm border border-ink"
          style={{ backgroundColor: swatch ?? "transparent" }}
        />
        {label}
      </dt>
      <dd className="font-semibold text-ink tabular-nums">
        {formatNumber(value)}
      </dd>
    </div>
  );
}

/** RSVP at a glance: who is coming, who is not, who has not answered yet. */
export function RsvpDonut({
  stats,
  center = "total",
}: {
  readonly stats: GuestStats;
  /** "ratio" shows attending/total in the middle, like the admin summary. */
  readonly center?: "total" | "ratio";
}) {
  const pending = Math.max(
    stats.total - stats.attending - stats.notAttending,
    0,
  );
  const total = Math.max(stats.total, 1);
  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg
        viewBox="0 0 100 100"
        role="img"
        aria-label={`${formatNumber(stats.total)} tamu: ${formatNumber(stats.attending)} hadir, ${formatNumber(stats.notAttending)} tidak hadir, ${formatNumber(pending)} belum konfirmasi`}
        className="size-28 shrink-0 -rotate-90"
      >
        <circle
          cx="50"
          cy="50"
          r={DONUT_RADIUS}
          fill="none"
          stroke={TRACK}
          strokeWidth={STROKE}
        >
          <title>{`Belum konfirmasi: ${formatNumber(pending)}`}</title>
        </circle>
        <Segment
          value={stats.attending}
          total={total}
          offset={0}
          color={ATTENDING}
          label={`Hadir: ${formatNumber(stats.attending)}`}
        />
        <Segment
          value={stats.notAttending}
          total={total}
          offset={(stats.attending / total) * DONUT_CIRCUMFERENCE}
          color={NOT_ATTENDING}
          label={`Tidak hadir: ${formatNumber(stats.notAttending)}`}
        />
        <text
          x="50"
          y="48"
          textAnchor="middle"
          className={`rotate-90 fill-ink font-bold ${
            center === "ratio" ? "text-[13px]" : "text-[18px]"
          }`}
          style={{ transformOrigin: "50px 50px" }}
        >
          {center === "ratio"
            ? `${formatNumber(stats.attending)}/${formatNumber(stats.total)}`
            : formatNumber(stats.total)}
        </text>
        <text
          x="50"
          y="61"
          textAnchor="middle"
          className="rotate-90 fill-ink-soft text-[9px]"
          style={{ transformOrigin: "50px 50px" }}
        >
          {center === "ratio" ? "Tamu" : "tamu"}
        </text>
      </svg>
      <dl className="min-w-40 flex-1">
        <Row swatch={ATTENDING} label="Hadir" value={stats.attending} />
        <Row
          swatch={NOT_ATTENDING}
          label="Tidak hadir"
          value={stats.notAttending}
        />
        <Row swatch={TRACK} label="Belum konfirmasi" value={pending} />
        <Row swatch={null} label="Tamu tambahan" value={stats.extraPax} />
      </dl>
    </div>
  );
}
