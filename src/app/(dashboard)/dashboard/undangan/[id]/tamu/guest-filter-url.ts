import {
  firstSearchParam,
  pageFromSearchParam,
} from "@/app/_shared/search-params";
import { isGuestStatus } from "@/application/guest/guest-repository";
import type { GuestListFilter } from "@/application/guest/guest-service";
import { STATUS_LABELS } from "@/components/sending/guest-status";
import {
  GUEST_CATEGORY_LABELS,
  isGuestCategory,
} from "@/domain/guest/guest-rules";

type SearchParams = Record<string, string | string[] | undefined>;

/** "?cari=…&kategori=vip&status=attending&grup=…&halaman=2". */
export function guestFilterFrom(query: SearchParams): GuestListFilter {
  const category = firstSearchParam(query.kategori) ?? "";
  const status = firstSearchParam(query.status) ?? "";
  return {
    ...(firstSearchParam(query.cari)
      ? { search: firstSearchParam(query.cari) }
      : {}),
    ...(firstSearchParam(query.grup)
      ? { groupName: firstSearchParam(query.grup) }
      : {}),
    ...(isGuestCategory(category) ? { category } : {}),
    ...(isGuestStatus(status) ? { status } : {}),
    page: pageFromSearchParam(query.halaman),
  };
}

export function hasActiveFilter(
  filter: GuestListFilter,
  inGroup: boolean,
): boolean {
  return Boolean(
    filter.search ||
      filter.category ||
      filter.status ||
      (filter.groupName && !inGroup),
  );
}

/** The current filters as a query string, for saved filters and "kirim ke hasil". */
export function filterQueryString(
  filter: GuestListFilter,
  inGroup: boolean,
): string {
  const params = new URLSearchParams();
  if (filter.search) params.set("cari", filter.search);
  if (filter.status) params.set("status", filter.status);
  if (filter.category) params.set("kategori", filter.category);
  if (filter.groupName && !inGroup) params.set("grup", filter.groupName);
  return params.toString();
}

/** "Hadir · VIP · Keluarga", or "Semua tamu" when nothing is filtered. */
export function filterSummary(
  filter: GuestListFilter,
  inGroup: boolean,
): string {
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
export function hrefFor(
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
