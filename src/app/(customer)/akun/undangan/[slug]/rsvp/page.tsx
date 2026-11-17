import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  firstSearchParam,
  pageFromSearchParam,
} from "@/app/_shared/search-params";
import { GUESTS_PAGE_SIZE } from "@/application/guest/guest-service";
import { InvitationHeader } from "@/components/customer/invitation-header";
import { SOFT_CARD } from "@/components/customer/soft-ui";
import { formatNumber } from "@/components/ui/format";
import { Pagination, pageCountFor } from "@/components/ui/pagination";
import { getCustomerInPrivateCache, requireCustomer } from "@/composition/auth";
import { getGuestService } from "@/composition/guests";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { getProductionService } from "@/composition/production";
import { toSiteUrl } from "@/composition/site";
import { getWishService } from "@/composition/wishes";
import { customerResponsesPath } from "@/config/routes";
import { redirectUnknownInvitation } from "../invitation-link";
import { headerPropsFrom, loadOverview } from "../overview";
import { WISH_TIME } from "../summary";

export const metadata: Metadata = { title: "RSVP & ucapan" };

/** Blocking render: this page waits for its data (prefetched from the tabs). */
export const instant = false;

type Props = PageProps<"/akun/undangan/[slug]/rsvp">;

type Answer = "attending" | "not_attending";

const ANSWER_PARAM: Readonly<Record<Answer, string | null>> = {
  attending: null,
  not_attending: "tidak",
};

/** Cached per session, like the other invitation tabs. */
async function loadResponses(slug: string, answer: Answer, page: number) {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const customer = await getCustomerInPrivateCache();
  if (!customer) return null;
  const [production, guests, wishes] = await Promise.all([
    getProductionService("prefetch"),
    getGuestService("prefetch"),
    getWishService("prefetch"),
  ]);
  const overview = await loadOverview(customer, slug, {
    production,
    guests,
    wishes,
  });
  const list = overview
    ? await guests.getGuestList(
        customer,
        overview.invitation.id,
        { page, status: answer },
        undefined,
        { withGroups: false },
      )
    : null;
  return { overview, list };
}

export default async function CustomerResponsesPage({
  params,
  searchParams,
}: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const answer: Answer =
    firstSearchParam(query.status) === "tidak" ? "not_attending" : "attending";
  const page = pageFromSearchParam(firstSearchParam(query.halaman));
  const loaded = await loadResponses(slug, answer, page);
  if (!loaded) {
    await requireCustomer();
    notFound();
  }
  const { overview, list } = loaded;
  if (!overview || !list) {
    return redirectUnknownInvitation(slug, "/rsvp");
  }
  const { invitation, stats, wishes } = overview;
  const basePath = customerResponsesPath(invitation.slug);
  const hrefFor = (target: Answer, targetPage = 1) => {
    const params = new URLSearchParams();
    const status = ANSWER_PARAM[target];
    if (status) params.set("status", status);
    if (targetPage > 1) params.set("halaman", String(targetPage));
    const queryString = params.toString();
    return `${basePath}${queryString ? `?${queryString}` : ""}`;
  };
  const filters = [
    { key: "attending", label: "Hadir", count: stats.attending },
    { key: "not_attending", label: "Tidak hadir", count: stats.notAttending },
  ] as const;

  return (
    <div className="space-y-5">
      <InvitationHeader
        {...headerPropsFrom(overview, toSiteUrl(`/u/${invitation.slug}`))}
        current="responses"
      />

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <section
          aria-labelledby="rsvp-title"
          className={`${SOFT_CARD} overflow-hidden`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 pb-3 sm:px-5">
            <div>
              <h2 id="rsvp-title" className="text-base font-bold text-ink">
                Konfirmasi kehadiran
              </h2>
              <p className="text-sm text-ink-soft">
                {formatNumber(stats.attending + stats.extraPax)} orang akan
                hadir dari {formatNumber(stats.attending)} tamu
              </p>
            </div>
            <nav
              aria-label="Saring jawaban"
              className="flex rounded-xl bg-muted p-1"
            >
              {filters.map((filter) => (
                <Link
                  key={filter.key}
                  href={hrefFor(filter.key)}
                  prefetch
                  aria-current={answer === filter.key ? "page" : undefined}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg px-3 text-sm font-medium text-ink-soft aria-[current=page]:bg-surface aria-[current=page]:font-semibold aria-[current=page]:text-ink aria-[current=page]:shadow-sm"
                >
                  {filter.label}
                  <span className="tabular-nums">
                    {formatNumber(filter.count)}
                  </span>
                </Link>
              ))}
            </nav>
          </div>
          {list.page.guests.length === 0 ? (
            <p className="border-t border-line px-5 py-8 text-center text-sm text-ink-soft">
              {answer === "attending"
                ? "Belum ada tamu yang konfirmasi hadir."
                : "Belum ada tamu yang menjawab tidak hadir."}
            </p>
          ) : (
            <ul className="border-t border-line">
              {list.page.guests.map((guest) => (
                <li
                  key={guest.id}
                  className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 last:border-b-0 sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">
                      {guest.name}
                    </p>
                    {guest.rsvp?.events.length ? (
                      <p className="truncate text-xs text-ink-soft">
                        {guest.rsvp.events.join(" · ")}
                      </p>
                    ) : null}
                  </div>
                  {guest.rsvp?.status === "attending" ? (
                    <span className="shrink-0 rounded-full bg-status-ok-pale px-2.5 py-0.5 text-xs font-semibold text-success">
                      {formatNumber(guest.rsvp.pax ?? 1)} orang
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-ink">
                      Tidak hadir
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {list.page.total > GUESTS_PAGE_SIZE ? (
            <div className="border-t border-line px-4 py-3 sm:px-5">
              <Pagination
                page={page}
                pageCount={pageCountFor(list.page.total, GUESTS_PAGE_SIZE)}
                hrefForPage={(target) => hrefFor(answer, target)}
              />
            </div>
          ) : null}
        </section>

        <section
          aria-labelledby="wishes-title"
          className={`${SOFT_CARD} overflow-hidden`}
        >
          <div className="px-4 pt-4 pb-3 sm:px-5">
            <h2 id="wishes-title" className="text-base font-bold text-ink">
              Ucapan & doa
            </h2>
            <p className="text-sm text-ink-soft">
              {formatNumber(wishes.length)} ucapan dari tamu, terbaru di atas
            </p>
          </div>
          {wishes.length === 0 ? (
            <p className="border-t border-line px-5 py-8 text-center text-sm text-ink-soft">
              Belum ada ucapan. Ucapan tamu muncul di sini setelah undangan
              dikirim.
            </p>
          ) : (
            <ul className="max-h-[70dvh] overflow-y-auto border-t border-line">
              {wishes.map((wish) => (
                <li
                  key={wish.id}
                  className="border-b border-line px-4 py-3 last:border-b-0 sm:px-5"
                >
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-semibold text-ink">
                      {wish.guestName}
                    </span>
                    <span className="text-xs text-ink-soft">
                      {WISH_TIME.format(new Date(wish.createdAt))}
                      {wish.published ? "" : " · menunggu tinjauan"}
                    </span>
                  </p>
                  <p className="text-sm whitespace-pre-line text-ink-soft">
                    {wish.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
