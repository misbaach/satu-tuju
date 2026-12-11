import Link from "next/link";
import { formatNumber } from "@/components/ui/format";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarIcon,
  EyeIcon,
  LinkIcon,
  MapPinIcon,
} from "@/components/ui/icons";
import { customerStatusLabel } from "@/components/workspace/production-status-badge";
import {
  customerGuestBookPath,
  customerInvitationPath,
  customerResponsesPath,
  ROUTES,
} from "@/config/routes";
import type { ProductionStatus } from "@/domain/invitation/production";
import { CopyLinkButton } from "./copy-link-button";
import { PRIMARY_BUTTON, SOFT_BUTTON } from "./soft-ui";

export type InvitationTab = "summary" | "guests" | "responses";

const STATUS_TONE: Readonly<Record<ProductionStatus, string>> = {
  awaiting_brief: "bg-brand-soft text-brand-ink",
  in_production: "bg-status-warn-soft text-[#8a5a00]",
  revision_requested: "bg-status-move-soft text-[#5b3fb3]",
  awaiting_approval: "bg-status-info-soft text-info",
  approved: "bg-status-ok-pale text-success",
};

export function StatusPill({
  status,
  live,
}: {
  readonly status: ProductionStatus;
  /** Published: "Tayang", whatever the production status says. */
  readonly live?: boolean;
}) {
  const tone = live ? STATUS_TONE.approved : STATUS_TONE[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap ${tone}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {live ? "Tayang" : customerStatusLabel(status)}
    </span>
  );
}

export interface HeaderEvent {
  readonly shortDate: string;
  readonly venue: string;
  readonly daysLeft: number;
}

/**
 * Top of every invitation page in the customer area (see the mockups): the couple, the
 * status, the facts, the main actions once live, and the tabs.
 */
export function InvitationHeader({
  slug,
  title,
  status,
  live,
  packageName,
  activeUntilText,
  event,
  guestCount,
  responseCount,
  publicUrl,
  canSend,
  current,
}: {
  readonly slug: string;
  readonly title: string;
  readonly status: ProductionStatus;
  readonly live: boolean;
  readonly packageName: string;
  /** "14 Feb 2027", or null when the masa aktif starts later. */
  readonly activeUntilText: string | null;
  readonly event: HeaderEvent | null;
  readonly guestCount: number;
  /** RSVP answers and wishes, for the tab's count. */
  readonly responseCount: number;
  /** Absolute shared link, once live. */
  readonly publicUrl: string | null;
  /** Basic: the customer sends ("Kirim ke tamu"). */
  readonly canSend: boolean;
  readonly current: InvitationTab;
}) {
  const tabs = [
    { key: "summary", label: "Ringkasan", href: customerInvitationPath(slug) },
    {
      key: "guests",
      label: "Tamu",
      href: customerGuestBookPath(slug),
      count: guestCount,
    },
    {
      key: "responses",
      label: "RSVP & ucapan",
      href: customerResponsesPath(slug),
      count: responseCount,
    },
  ] as const;

  return (
    <header className="space-y-4">
      <Link
        href={ROUTES.customer}
        className="inline-flex min-h-9 items-center gap-2 text-sm text-ink-soft hover:text-ink"
      >
        <ArrowLeftIcon />
        Undangan saya
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl leading-tight text-ink sm:text-4xl">
              {title}
            </h1>
            <StatusPill status={status} live={live} />
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-ink-soft">
            {event ? (
              <li className="inline-flex items-center gap-1.5">
                <CalendarIcon />
                {event.shortDate}
                {event.daysLeft >= 0 ? (
                  <>
                    {" · "}
                    <strong className="font-semibold text-ink">
                      {event.daysLeft === 0
                        ? "hari ini"
                        : `${formatNumber(event.daysLeft)} hari lagi`}
                    </strong>
                  </>
                ) : null}
              </li>
            ) : null}
            {event?.venue ? (
              <li className="inline-flex items-center gap-1.5">
                <MapPinIcon />
                {event.venue}
              </li>
            ) : null}
            <li>
              {packageName}
              {activeUntilText ? ` · aktif s/d ${activeUntilText}` : ""}
            </li>
          </ul>
        </div>
        {live && publicUrl ? (
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/u/${slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-[15px] font-semibold text-ink hover:bg-surface"
            >
              <EyeIcon size={18} />
              Buka undangan
              <span className="sr-only"> (tab baru)</span>
            </a>
            <CopyLinkButton
              value={publicUrl}
              notice="Link umum disalin."
              className={SOFT_BUTTON}
            >
              <LinkIcon />
              Salin link umum
            </CopyLinkButton>
            {canSend && current !== "guests" ? (
              <Link
                href={customerGuestBookPath(slug)}
                className={PRIMARY_BUTTON}
              >
                Kirim ke tamu
                <ArrowRightIcon />
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
      <nav aria-label="Bagian undangan" className="border-b border-line">
        <ul className="no-scrollbar -mb-px flex gap-1 overflow-x-auto">
          {tabs.map((tab) => (
            <li key={tab.key}>
              <Link
                href={tab.href}
                prefetch
                aria-current={tab.key === current ? "page" : undefined}
                className="inline-flex min-h-11 items-center gap-2 border-b-2 border-transparent px-3 text-sm font-medium whitespace-nowrap text-ink-soft transition-colors hover:text-ink aria-[current=page]:border-brand aria-[current=page]:font-semibold aria-[current=page]:text-ink sm:px-4 sm:text-[15px]"
              >
                {tab.label}
                {"count" in tab ? (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-ink tabular-nums">
                    {formatNumber(tab.count)}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
