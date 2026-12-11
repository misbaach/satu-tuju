import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Form from "next/form";
import Link from "next/link";
import {
  firstSearchParam,
  pageFromSearchParam,
} from "@/app/_shared/search-params";
import {
  PRODUCTION_PAGE_SIZE,
  type ProductionView,
} from "@/application/invitation/invitation-production-service";
import { IntentLink } from "@/components/app/intent-link";
import { formatDateTime, formatNumber } from "@/components/ui/format";
import { ChevronRightIcon, SearchIcon } from "@/components/ui/icons";
import { Pagination, pageCountFor } from "@/components/ui/pagination";
import {
  PRODUCTION_STATUS_DOT,
  PRODUCTION_STATUS_LABELS,
  ProductionStatusBadge,
} from "@/components/workspace/production-status-badge";
import { SavedFilters } from "@/components/workspace/saved-filters";
import { getProfileInPrivateCache, requireAdmin } from "@/composition/auth";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { getProductionService } from "@/composition/production";
import { adminInvitationPath, ROUTES } from "@/config/routes";
import { isAdmin } from "@/domain/account/profile";
import {
  isProductionStatus,
  type ProductionStatus,
} from "@/domain/invitation/production";
import { AdminPageHeader, Panel } from "../admin-ui";

export const metadata: Metadata = { title: "Undangan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

/** "Semua" first, then the team's work, then what is finished. */
const TABS: readonly (ProductionStatus | undefined)[] = [
  undefined,
  "in_production",
  "revision_requested",
  "awaiting_approval",
  "awaiting_brief",
  "approved",
];

/** Statuses where the team has to act next. */
const NEEDS_TEAM: readonly ProductionStatus[] = [
  "in_production",
  "revision_requested",
];

function listHref(
  status: ProductionStatus | undefined,
  search?: string,
  page = 1,
): string {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (search) params.set("q", search);
  if (page > 1) params.set("halaman", String(page));
  const query = params.toString();
  return query
    ? `${ROUTES.adminInvitations}?${query}`
    : ROUTES.adminInvitations;
}

/** Since when it has been waiting in its current status. */
function waitingSince(invitation: ProductionView): string {
  const since: Readonly<Record<ProductionStatus, string | null>> = {
    awaiting_brief: invitation.createdAt,
    in_production: invitation.briefSubmittedAt,
    revision_requested: invitation.reviewRequestedAt,
    awaiting_approval: invitation.reviewRequestedAt,
    approved: invitation.approvedAt,
  };
  return formatDateTime(since[invitation.status] ?? invitation.createdAt);
}

/** Undangan · Customer · Paket & tema · Sejak · Status (header and rows share it). */
const ROW_GRID =
  "md:grid md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_minmax(0,1fr)_150px_minmax(170px,1fr)_16px] md:items-center md:gap-4";

function InvitationTable({
  invitations,
  empty,
}: {
  readonly invitations: readonly ProductionView[];
  readonly empty: string;
}) {
  if (invitations.length === 0) {
    return (
      <div className="px-4 py-10 text-center text-sm text-ink-soft">
        {empty}
      </div>
    );
  }
  return (
    <div>
      <div
        aria-hidden="true"
        className={`hidden border-b-2 border-ink px-4 py-2 text-xs font-semibold tracking-wide text-ink-soft uppercase ${ROW_GRID}`}
      >
        <span>Undangan</span>
        <span>Customer</span>
        <span>Paket · Tema</span>
        <span>Sejak</span>
        <span>Status</span>
        <span />
      </div>
      <ul aria-label="Daftar undangan" className="divide-y divide-line">
        {invitations.map((invitation) => {
          const title = invitation.brief
            ? `${invitation.brief.groom.nickname} & ${invitation.brief.bride.nickname}`
            : (invitation.coverTitle ?? "Belum ada data");
          const customer =
            invitation.order.customer.fullName ||
            invitation.order.customer.email;
          return (
            <li key={invitation.id}>
              <IntentLink
                href={adminInvitationPath(invitation.id)}
                aria-label={`Undangan ${title}, /${invitation.slug}, customer ${customer}, paket ${invitation.order.packageName}${invitation.order.themeCode ? `, tema ${invitation.order.themeCode}` : ""}, status ${PRODUCTION_STATUS_LABELS[invitation.status]}`}
                className={`group flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 transition-colors duration-150 hover:bg-brand-soft ${ROW_GRID}`}
              >
                <span className="min-w-0 flex-1 max-md:order-1">
                  <span className="block truncate text-sm font-semibold text-ink">
                    {invitation.brief
                      ? `${invitation.brief.groom.nickname} & ${invitation.brief.bride.nickname}`
                      : (invitation.coverTitle ?? "Belum ada data")}
                  </span>
                  <span className="block truncate font-mono text-xs text-ink-soft">
                    /{invitation.slug}
                  </span>
                </span>
                <span className="min-w-0 max-md:order-3 max-md:basis-full">
                  <span className="block truncate text-sm text-ink">
                    {invitation.order.customer.fullName ||
                      invitation.order.customer.email}
                  </span>
                  <span className="block truncate text-xs text-ink-soft">
                    {invitation.order.customer.email}
                  </span>
                </span>
                <span className="min-w-0 text-sm text-ink max-md:order-3">
                  {invitation.order.packageName}
                  {invitation.order.themeCode ? (
                    <span className="block truncate text-xs text-ink-soft">
                      {invitation.order.themeCode}
                    </span>
                  ) : null}
                </span>
                <span className="whitespace-nowrap text-xs text-ink-soft max-md:order-3">
                  {waitingSince(invitation)}
                </span>
                <span className="max-md:order-1">
                  <ProductionStatusBadge status={invitation.status} />
                </span>
                <span className="text-ink-soft transition-transform duration-150 group-hover:translate-x-0.5 max-md:hidden">
                  <ChevronRightIcon />
                </span>
              </IntentLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function AdminInvitationsPage({
  searchParams,
}: PageProps<"/admin/undangan">) {
  return (
    <>
      <AdminPageHeader
        title="Undangan"
        description="Tim menyusun undangan di editor, mempublikasikannya, lalu mengelola tamu dari Kelola daftar tamu."
      />
      <InvitationQueue searchParams={searchParams} />
    </>
  );
}

/**
 * Cached per session ("use cache: private") so the sidebar link can load it before the
 * click; at most 30 seconds old, and cleared by any save. Null when the session is not an
 * admin's (the page then redirects).
 */
async function loadInvitationQueue(
  status: ProductionStatus | undefined,
  search: string | undefined,
  page: number,
) {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const admin = await getProfileInPrivateCache();
  if (!admin || !isAdmin(admin)) return null;
  const service = await getProductionService("prefetch");
  const [queue, counts] = await Promise.all([
    service.list(admin, {
      ...(status ? { status } : {}),
      search,
      page,
    }),
    service.countByStatus(admin),
  ]);
  return { queue, counts };
}

async function InvitationQueue({
  searchParams,
}: Pick<PageProps<"/admin/undangan">, "searchParams">) {
  const query = await searchParams;
  const rawStatus = firstSearchParam(query.status);
  const status =
    rawStatus && isProductionStatus(rawStatus) ? rawStatus : undefined;
  const search = firstSearchParam(query.q)?.trim() || undefined;
  const page = pageFromSearchParam(query.halaman);

  const data = await loadInvitationQueue(status, search, page);
  if (!data) {
    await requireAdmin();
    return null;
  }
  const { queue, counts } = data;
  const { invitations, total } = queue;
  const totalAll = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const viewParams = new URLSearchParams();
  if (status) viewParams.set("status", status);
  if (search) viewParams.set("q", search);
  const viewLabel = [
    status ? PRODUCTION_STATUS_LABELS[status] : "Semua undangan",
    search ? `"${search}"` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filter status" className="flex flex-wrap gap-1.5">
          {TABS.map((tab) => {
            const count = tab ? counts[tab] : totalAll;
            const urgent =
              tab !== undefined && NEEDS_TEAM.includes(tab) && count > 0;
            return (
              <Link
                key={tab ?? "all"}
                href={listHref(tab, search)}
                aria-current={tab === status ? "page" : undefined}
                className={`inline-flex min-h-11 items-center gap-2 rounded-lg border-2 px-3 text-sm font-medium transition-colors duration-150 aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-white ${urgent ? "border-ink bg-brand-soft text-ink hover:bg-brand" : "border-transparent text-ink-soft hover:border-ink hover:bg-surface hover:text-ink"}`}
              >
                {tab ? (
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-full ${PRODUCTION_STATUS_DOT[tab]}`}
                  />
                ) : null}
                {tab ? PRODUCTION_STATUS_LABELS[tab] : "Semua"}
                <span className="rounded-full bg-surface/80 px-1.5 text-xs font-semibold text-ink tabular-nums ring-1 ring-ink/20">
                  {formatNumber(count)}
                </span>
              </Link>
            );
          })}
        </nav>
        <Form
          action={ROUTES.adminInvitations}
          className="flex w-full items-center gap-2 sm:w-auto"
        >
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <label className="flex min-h-11 flex-1 items-center gap-2 rounded-lg border-2 border-ink bg-surface px-3 text-ink-soft focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
            <SearchIcon />
            <span className="sr-only">Cari customer atau link</span>
            <input
              type="search"
              name="q"
              defaultValue={search}
              placeholder="Cari customer / link"
              className="min-h-11 w-full bg-transparent text-sm text-ink outline-none"
            />
          </label>
          <button
            type="submit"
            className="min-h-11 shrink-0 rounded-lg border-2 border-ink bg-surface px-4 text-sm font-semibold text-ink hover:bg-muted"
          >
            Cari
          </button>
        </Form>
      </div>

      <SavedFilters
        path={ROUTES.adminInvitations}
        query={viewParams.toString()}
        label={viewLabel}
      />

      <Panel flush>
        <InvitationTable
          invitations={invitations}
          empty={`Tidak ada undangan ${status ? `"${PRODUCTION_STATUS_LABELS[status]}"` : ""}${search ? ` untuk "${search}"` : ""}.`}
        />
      </Panel>
      <Pagination
        page={page}
        pageCount={pageCountFor(total, PRODUCTION_PAGE_SIZE)}
        hrefForPage={(target) => listHref(status, search, target)}
      />
    </div>
  );
}
