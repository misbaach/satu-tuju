import Form from "next/form";
import Link from "next/link";
import {
  GUEST_STATUSES,
  type GuestStatus,
} from "@/application/guest/guest-repository";
import {
  GUESTS_PAGE_SIZE,
  type GuestListFilter,
} from "@/application/guest/guest-service";
import { IntentLink } from "@/components/app/intent-link";
import { STATUS_LABELS } from "@/components/sending/guest-status";
import { buttonClass } from "@/components/ui/button-styles";
import { formatNumber } from "@/components/ui/format";
import { ChevronDownIcon, SearchIcon } from "@/components/ui/icons";
import { Pagination, pageCountFor } from "@/components/ui/pagination";
import { SavedFilters } from "@/components/workspace/saved-filters";
import { guestExportPath, sharePath } from "@/config/routes";
import {
  GUEST_CATEGORIES,
  GUEST_CATEGORY_LABELS,
} from "@/domain/guest/guest-rules";
import { GuestBook } from "./guest-book";
import type { GuestBookData } from "./guest-book-data";

const SELECT =
  "min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink";

function hasActiveFilter(filter: GuestListFilter, inGroup: boolean): boolean {
  return Boolean(
    filter.search ||
      filter.category ||
      filter.status ||
      (filter.groupName && !inGroup),
  );
}

/** The current filters as a query string, for saved filters and "kirim ke hasil". */
function filterQueryString(filter: GuestListFilter, inGroup: boolean): string {
  const params = new URLSearchParams();
  if (filter.search) params.set("cari", filter.search);
  if (filter.status) params.set("status", filter.status);
  if (filter.category) params.set("kategori", filter.category);
  if (filter.groupName && !inGroup) params.set("grup", filter.groupName);
  return params.toString();
}

/** "Hadir · VIP · Keluarga", or "Semua tamu" when nothing is filtered. */
function filterSummary(filter: GuestListFilter, inGroup: boolean): string {
  return (
    [
      filter.search ? `"${filter.search}"` : null,
      filter.status ? STATUS_LABELS[filter.status] : null,
      filter.category ? GUEST_CATEGORY_LABELS[filter.category] : null,
      filter.groupName && !inGroup ? filter.groupName : null,
    ]
      .filter(Boolean)
      .join(" · ") || "Semua tamu"
  );
}

/** The page's URL with these filters; on a group's page the group is in the path. */
function hrefFor(
  path: string,
  filter: GuestListFilter,
  inGroup: boolean,
  page = 1,
): string {
  const params = new URLSearchParams();
  if (filter.search) params.set("cari", filter.search);
  if (filter.status) params.set("status", filter.status);
  if (filter.category) params.set("kategori", filter.category);
  if (filter.groupName && !inGroup) params.set("grup", filter.groupName);
  if (page > 1) params.set("halaman", String(page));
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** One click per status, each with its count: "Belum dikirim 3", "Hadir 0"… */
function StatusChips({
  path,
  filter,
  inGroup,
  counts,
  total,
}: {
  readonly path: string;
  readonly filter: GuestListFilter;
  readonly inGroup: boolean;
  /** Per status for the whole invitation; missing on a group's page. */
  readonly counts: Readonly<Record<GuestStatus, number>> | undefined;
  readonly total: number | undefined;
}) {
  const chips: readonly {
    status: GuestStatus | undefined;
    label: string;
    count: number | undefined;
  }[] = [
    { status: undefined, label: "Semua", count: total },
    ...GUEST_STATUSES.map((status) => ({
      status,
      label: STATUS_LABELS[status],
      count: counts?.[status],
    })),
  ];
  return (
    <nav aria-label="Saring status">
      <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {chips.map((chip) => {
          const { status: _status, ...rest } = filter;
          const target = chip.status ? { ...rest, status: chip.status } : rest;
          return (
            <li key={chip.label} className="shrink-0">
              {/* Six chips each load a whole guest page: prefetching them all at once
                  floods the database, so each one loads on hover, focus or touch. */}
              <IntentLink
                href={hrefFor(path, target, inGroup)}
                aria-current={
                  filter.status === chip.status ? "page" : undefined
                }
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[15px] whitespace-nowrap text-ink hover:bg-paper aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:font-semibold aria-[current=page]:text-white"
              >
                {chip.label}
                {chip.count !== undefined ? (
                  <span className="tabular-nums">
                    {formatNumber(chip.count)}
                  </span>
                ) : null}
              </IntentLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Search, then "Filter ▾" (group, category) and "Filter tersimpan ▾". Plain GET form. */
function Filters({
  path,
  data,
  inGroup,
  savedQuery,
  savedLabel,
}: {
  readonly path: string;
  readonly data: GuestBookData;
  readonly inGroup: boolean;
  readonly savedQuery: string;
  readonly savedLabel: string;
}) {
  const { filter, list } = data;
  const extra =
    (filter.category ? 1 : 0) + (filter.groupName && !inGroup ? 1 : 0);
  return (
    <Form action={path}>
      {filter.status ? (
        <input type="hidden" name="status" value={filter.status} />
      ) : null}
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-60 flex-1">
          <label htmlFor="guest-search" className="sr-only">
            Cari nama, nomor undangan, atau WhatsApp
          </label>
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-soft">
            <SearchIcon />
          </span>
          <input
            id="guest-search"
            name="cari"
            type="search"
            defaultValue={filter.search}
            placeholder="Cari nama, nomor undangan, WhatsApp"
            className="min-h-11 w-full rounded-xl border border-line bg-surface pr-3 pl-10 text-[15px] text-ink outline-none placeholder:text-ink-soft focus:border-ink focus:ring-2 focus:ring-gold/40"
          />
        </div>
        <details className="group relative">
          <summary
            className={`inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl border px-4 text-sm font-medium text-ink [&::-webkit-details-marker]:hidden ${extra > 0 ? "border-ink bg-gold-soft" : "border-line bg-surface hover:bg-paper"}`}
          >
            Filter
            {extra > 0 ? ` (${extra})` : ""}
            <span className="transition-transform group-open:rotate-180">
              <ChevronDownIcon />
            </span>
          </summary>
          <div className="absolute right-0 z-30 mt-2 w-64 space-y-2 rounded-2xl border border-line bg-surface p-3 shadow-[0_12px_32px_rgb(24_20_17/0.14)]">
            {inGroup ? null : (
              <select
                name="grup"
                defaultValue={filter.groupName ?? ""}
                aria-label="Grup"
                className={SELECT}
              >
                <option value="">Semua grup</option>
                {list.groups.map((group) => (
                  <option key={group.id} value={group.name}>
                    {group.name} ({formatNumber(group.guestCount)})
                  </option>
                ))}
              </select>
            )}
            <select
              name="kategori"
              defaultValue={filter.category ?? ""}
              aria-label="Kategori"
              className={SELECT}
            >
              <option value="">Semua kategori</option>
              {GUEST_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {GUEST_CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className={`${buttonClass("primary")} w-full`}
            >
              Terapkan filter
            </button>
          </div>
        </details>
        <SavedFilters path={path} query={savedQuery} label={savedLabel} />
      </div>
    </Form>
  );
}

/**
 * The guest list with its filters and pages; on a group's page (`groupName`) the list is
 * that group's and new or imported guests join it.
 */
export function GuestListPanel({
  invitationId,
  path,
  data,
  groupName,
}: {
  readonly invitationId: string;
  readonly path: string;
  readonly data: GuestBookData;
  readonly groupName?: string;
}) {
  const { filter, list } = data;
  const { guests, total } = list.page;
  const inGroup = Boolean(groupName);
  const filtered = hasActiveFilter(filter, inGroup);
  const counts = inGroup ? undefined : list.statusCounts;
  const allGuests = counts
    ? Object.values(counts).reduce((sum, count) => sum + count, 0)
    : undefined;
  return (
    <div className="space-y-3">
      <GuestBook
        invitationId={invitationId}
        guests={guests}
        groups={data.groupOptions}
        events={data.events}
        exportHref={guestExportPath(invitationId, groupName)}
        sending={data.sending}
        scope={data.scope}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {formatNumber(guests.length)} dari {formatNumber(total)} tamu
              {filtered ? " (difilter)" : ""}
            </span>
            <span className="flex flex-wrap items-center gap-3">
              {filtered && total > 0 ? (
                <Link
                  href={hrefFor(
                    sharePath(invitationId),
                    groupName ? { ...filter, groupName } : filter,
                    false,
                  )}
                  className="font-medium text-ink underline underline-offset-4"
                >
                  Kirim ke hasil filter
                </Link>
              ) : null}
              {filtered ? (
                <Link
                  href={path}
                  className="text-ink underline underline-offset-4"
                >
                  Hapus filter
                </Link>
              ) : null}
            </span>
          </div>
        }
        {...(groupName ? { groupName } : {})}
      >
        <Filters
          path={path}
          data={data}
          inGroup={inGroup}
          savedQuery={filterQueryString(filter, inGroup)}
          savedLabel={filterSummary(filter, inGroup)}
        />
        <StatusChips
          path={path}
          filter={filter}
          inGroup={inGroup}
          counts={counts}
          total={allGuests}
        />
      </GuestBook>
      <Pagination
        page={filter.page}
        pageCount={pageCountFor(total, GUESTS_PAGE_SIZE)}
        hrefForPage={(page) => hrefFor(path, filter, inGroup, page)}
      />
    </div>
  );
}
