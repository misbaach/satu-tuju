import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  firstSearchParam,
  pageFromSearchParam,
} from "@/app/_shared/search-params";
import type { GuestView } from "@/application/guest/guest-repository";
import {
  GUESTS_PAGE_SIZE,
  type GuestList as GuestListData,
} from "@/application/guest/guest-service";
import { CustomerHelpLink } from "@/components/customer/customer-help-link";
import { formatNumber, formatPhoneNumber } from "@/components/ui/format";
import { Pagination, pageCountFor } from "@/components/ui/pagination";
import { CustomerInvitationNav } from "@/components/workspace/customer-invitation-nav";
import { requireCustomer } from "@/composition/auth";
import { getInvitationHelpChatUrl } from "@/composition/catalog";
import { getGuestService } from "@/composition/guests";
import { getProductionService } from "@/composition/production";
import { customerGuestBookPath } from "@/config/routes";
import type { Profile } from "@/domain/account/profile";
import { opensWithoutGuestToken } from "@/domain/invitation/invitation-link";
import { messageBaseFrom } from "@/domain/messaging/message-values";
import { AutoRefresh } from "../auto-refresh";
import { CustomerImport } from "./customer-import";
import { GuestSearch } from "./guest-search";
import { SelfSendGuestBook } from "./self-send-guest-book";

export const metadata: Metadata = { title: "Daftar tamu" };

/** Blocking render: the loading shell carries the navigation; this page waits for its data. */
export const instant = false;

type Props = PageProps<"/akun/undangan/[id]/tamu">;

function rsvpLabel(status: string | undefined): string {
  if (status === "attending") return "Hadir";
  if (status === "not_attending") return "Tidak hadir";
  return "Belum konfirmasi";
}

function GuestBookAction({
  invitationId,
  published,
  helpUrl,
}: {
  readonly invitationId: string;
  readonly published: boolean;
  readonly helpUrl: string | null;
}) {
  if (published) {
    return helpUrl ? (
      <CustomerHelpLink href={helpUrl} label="Chat admin untuk mengubah tamu" />
    ) : null;
  }
  return <CustomerImport invitationId={invitationId} />;
}

function GuestEmpty({
  search,
  published,
  helpUrl,
}: {
  readonly search: string | undefined;
  readonly published: boolean;
  readonly helpUrl: string | null;
}) {
  return (
    <div className="space-y-2 border-t border-line p-4 text-sm text-ink-soft sm:p-5">
      {search ? (
        <p>Tidak ada tamu yang cocok dengan pencarian.</p>
      ) : published ? (
        <>
          <p>
            Belum ada tamu. Hubungi admin untuk menambah atau mengubah daftar
            tamu.
          </p>
          {helpUrl ? (
            <CustomerHelpLink
              href={helpUrl}
              label="Chat admin untuk daftar tamu"
            />
          ) : null}
        </>
      ) : (
        <p>
          Belum ada tamu. Gunakan tombol{" "}
          <strong className="text-ink">
            Unduh template & unggah daftar tamu
          </strong>{" "}
          di atas untuk mulai mengisi.
        </p>
      )}
    </div>
  );
}

function GuestRows({ guests }: { readonly guests: readonly GuestView[] }) {
  return (
    <>
      <ul className="divide-y divide-line border-t border-line md:hidden">
        {guests.map((guest) => (
          <li key={guest.id} className="space-y-1.5 p-4 text-sm">
            <p className="font-semibold text-ink">{guest.name}</p>
            <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-ink-soft">
              <dt>Grup</dt>
              <dd className="text-ink">{guest.groupName ?? "—"}</dd>
              <dt>WhatsApp</dt>
              <dd className="text-ink">
                {guest.phoneNumber ? formatPhoneNumber(guest.phoneNumber) : "—"}
              </dd>
              <dt>RSVP</dt>
              <dd className="text-ink">{rsvpLabel(guest.rsvp?.status)}</dd>
            </dl>
          </li>
        ))}
      </ul>

      <table className="hidden w-full text-left text-sm text-ink md:table">
        <thead className="bg-paper">
          <tr>
            <th scope="col" className="px-5 py-3 font-semibold">
              Nama
            </th>
            <th scope="col" className="px-5 py-3 font-semibold">
              Grup
            </th>
            <th scope="col" className="px-5 py-3 font-semibold">
              WhatsApp
            </th>
            <th scope="col" className="px-5 py-3 font-semibold">
              RSVP
            </th>
          </tr>
        </thead>
        <tbody>
          {guests.map((guest) => (
            <tr key={guest.id} className="border-t border-line">
              <td className="px-5 py-3 font-medium">{guest.name}</td>
              <td className="px-5 py-3 text-ink-soft">
                {guest.groupName ?? "—"}
              </td>
              <td className="px-5 py-3 text-ink-soft">
                {guest.phoneNumber ? formatPhoneNumber(guest.phoneNumber) : "—"}
              </td>
              <td className="px-5 py-3">{rsvpLabel(guest.rsvp?.status)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function GuestList({
  guests,
  search,
  published,
  helpUrl,
}: {
  readonly guests: readonly GuestView[];
  readonly search: string | undefined;
  readonly published: boolean;
  readonly helpUrl: string | null;
}) {
  if (guests.length === 0) {
    return (
      <GuestEmpty search={search} published={published} helpUrl={helpUrl} />
    );
  }
  return <GuestRows guests={guests} />;
}
async function SelfSendPage({
  customer,
  list,
  search,
  page,
}: {
  readonly customer: Profile;
  readonly list: GuestListData;
  readonly search: string | undefined;
  readonly page: number;
}) {
  const [service, production] = await Promise.all([
    getGuestService("render"),
    getProductionService("render"),
  ]);
  const [record, sentCount] = await Promise.all([
    production.get(customer, list.invitation.id),
    service.countSent(customer, list.invitation.id),
  ]);
  const activeUntil = record?.activeUntil ?? null;
  return (
    <SelfSendGuestBook
      list={list}
      search={search}
      page={page}
      sentCount={sentCount ?? 0}
      messageBase={
        record
          ? messageBaseFrom(record.briefInput).base
          : { nama_kedua_mempelai: "", tanggal: "", jam: "", lokasi: "" }
      }
      expired={activeUntil !== null && Date.parse(activeUntil) <= Date.now()}
    />
  );
}

export default async function CustomerGuestBookPage({
  params,
  searchParams,
}: Props) {
  const customer = await requireCustomer();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const page = pageFromSearchParam(firstSearchParam(query.halaman));
  const search = firstSearchParam(query.cari)?.trim() || undefined;
  const service = await getGuestService("render");
  const data = await service.getGuestList(customer, id, {
    page,
    ...(search ? { search } : {}),
  });
  if (!data) {
    notFound();
  }
  // Basic (shared link): the customer writes the names and sends the invitations.
  if (opensWithoutGuestToken(data.invitation.linkMode)) {
    return (
      <SelfSendPage
        customer={customer}
        list={data}
        search={search}
        page={page}
      />
    );
  }
  const guests = data.page.guests;
  const total = data.page.total;
  const helpUrl = getInvitationHelpChatUrl(data.invitation.slug);
  const published = data.invitation.publishedAt !== null;
  const statusCopy = published
    ? "Undangan sudah tayang. Daftar tamu dikelola tim; hubungi admin untuk perubahan."
    : total > 0
      ? data.invitation.linkMode === "per_guest"
        ? "Daftar tamu siap. Tim memakai data ini untuk membuat link personal dan mengirim undangan."
        : "Daftar tamu siap. Tim memakai data ini untuk memantau kehadiran tamu."
      : "Belum ada tamu. Mulai dari template di atas; hanya kolom Nama yang wajib.";

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <AutoRefresh seconds={20} />
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-ink">Daftar tamu</h1>
        <p className="text-sm text-ink-soft">
          {published
            ? "Daftar tamu dikelola tim agar link dan data tetap konsisten."
            : "Unduh template, isi di Excel, lalu unggah kembali. Data tamu yang sudah ada tidak akan terduplikasi."}
        </p>
      </div>
      <CustomerInvitationNav invitationId={id} current="guests" />

      <GuestSearch invitationId={id} search={search} />
      <section className="nb-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4 sm:p-5">
          <div>
            <p className="text-sm text-ink-soft">Total tamu</p>
            <p className="text-2xl font-bold text-ink tabular-nums">
              {formatNumber(total)}
            </p>
          </div>
          <GuestBookAction
            invitationId={id}
            published={published}
            helpUrl={helpUrl}
          />
        </div>

        <div className="space-y-2 p-4 text-sm sm:p-5">
          <p className="text-ink">{statusCopy}</p>
          <details className="rounded-lg border-2 border-line bg-paper px-3 py-2">
            <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 font-medium text-ink [&::-webkit-details-marker]:hidden">
              Kolom template & bantuan
              <span className="text-xs text-ink-soft">Buka</span>
            </summary>
            <div className="space-y-2 border-t border-line pt-2 text-ink-soft">
              <p>
                Kolom: Nomor urut, Nama, Deskripsi, Kategori (Regular/VIP/
                VVIP), Email, Nomor WhatsApp, Grup. Hanya Nama yang wajib.
              </p>
              {helpUrl ? (
                <CustomerHelpLink
                  href={helpUrl}
                  label="Perlu mengubah atau menghapus satu tamu? Chat admin"
                />
              ) : null}
            </div>
          </details>
        </div>

        <GuestList
          guests={guests}
          search={search}
          published={published}
          helpUrl={helpUrl}
        />
      </section>

      <Pagination
        page={page}
        pageCount={pageCountFor(total, GUESTS_PAGE_SIZE)}
        hrefForPage={(target) => {
          const params = new URLSearchParams();
          if (search) params.set("cari", search);
          if (target > 1) params.set("halaman", String(target));
          const query = params.toString();
          return `${customerGuestBookPath(id)}${query ? `?${query}` : ""}`;
        }}
      />
      {total > 0 ? (
        <p className="text-sm text-ink-soft">
          Menampilkan {formatNumber(guests.length)} dari {formatNumber(total)}{" "}
          tamu.
        </p>
      ) : null}
    </div>
  );
}
