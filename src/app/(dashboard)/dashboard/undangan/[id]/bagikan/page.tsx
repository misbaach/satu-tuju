import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ComponentProps } from "react";
import { firstSearchParam } from "@/app/_shared/search-params";
import { guestStatusOf } from "@/application/guest/guest-repository";
import {
  GUESTS_PAGE_SIZE,
  type GuestListFilter,
} from "@/application/guest/guest-service";
import {
  type ShareGuest,
  type ShareTemplate,
  ShareWorkspace,
} from "@/components/sending/share-workspace";
import { CopyTextButton } from "@/components/ui/copy-text-button";
import { FormAlert } from "@/components/ui/form-alert";
import { formatNumber } from "@/components/ui/format";
import { Pagination, pageCountFor } from "@/components/ui/pagination";
import { PackageNotice } from "@/components/workspace/package-notice";
import {
  sendingTabs,
  WorkspaceTabs,
} from "@/components/workspace/workspace-tabs";
import { getProfileInPrivateCache, requireAdmin } from "@/composition/auth";
import { getConsultationChatUrl } from "@/composition/catalog";
import { getGuestService } from "@/composition/guests";
import { getMessagingService } from "@/composition/messaging";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { getProductionService } from "@/composition/production";
import { toSiteUrl } from "@/composition/site";
import {
  editorPath,
  guestListPath,
  messageSchedulePath,
  sharePath,
} from "@/config/routes";
import { isAdmin } from "@/domain/account/profile";
import { packageScope } from "@/domain/catalog/package-scope";
import {
  buildGuestInvitationPath,
  buildInvitationPath,
  opensWithoutGuestToken,
} from "@/domain/invitation/invitation-link";
import {
  BUILTIN_TEMPLATES,
  DEFAULT_SHARE_MESSAGE,
} from "@/domain/messaging/message-template";
import {
  type MessageBase,
  messageBaseFrom,
} from "@/domain/messaging/message-values";
import { WorkspaceShell } from "../../../_shell/workspace-shell";
import { guestFilterFrom } from "../tamu/guest-filter-url";
import { markInvitationsSentAction } from "../tamu/send-actions";
import { saveShareMessageAction } from "./actions";

export const metadata: Metadata = { title: "Bagikan Undangan" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

type Props = PageProps<"/dashboard/undangan/[id]/bagikan">;

export default function SharePage(props: Props) {
  return <Share {...props} />;
}

/**
 * Cached per session ("use cache: private") so the step link can prepare the page before
 * the click; at most 30 seconds old, and cleared by any save.
 */
async function loadShare(id: string, guestFilter: GuestListFilter) {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const actor = await getProfileInPrivateCache();
  // Guests and sending are handled by the team.
  if (!actor || !isAdmin(actor)) return null;
  const [service, messaging, production] = await Promise.all([
    getGuestService("prefetch"),
    getMessagingService("prefetch"),
    getProductionService("prefetch"),
  ]);
  const [list, templates, found, sentCount] = await Promise.all([
    service.getGuestList(actor, id, guestFilter, undefined, {
      withGroups: false,
    }),
    messaging.listTemplates(actor, id),
    production.getWithRsvpSummary(actor, id),
    service.countSent(actor, id),
  ]);
  return { list, templates, found, sentCount };
}

/** "?tamu=id1,id2": the guests ticked on the list, sent from here. */
function guestIdsFrom(value: string | string[] | undefined): string[] {
  return (firstSearchParam(value) ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

async function Share({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const filter = guestFilterFrom(query);
  const page = filter.page;
  const search = filter.search;
  const ids = guestIdsFrom(query.tamu);
  const guestFilter = ids.length > 0 ? { ...filter, ids } : filter;
  const loaded = await loadShare(id, guestFilter);
  if (!loaded) {
    await requireAdmin();
    notFound();
  }
  const { list, templates, found, sentCount } = loaded;
  const brief = found?.invitation ?? null;
  const rsvpSummary = found ? { stats: found.stats } : null;
  if (!list) {
    notFound();
  }
  const { invitation } = list;
  // Basic: the customer writes the guests and sends; the team sends on Medium and Pro.
  if (!packageScope(invitation.featureKeys).teamGuestEntry) {
    return (
      <WorkspaceShell invitationId={invitation.id} current="share">
        <h1 className="text-2xl font-bold text-ink">Kirim undangan</h1>
        <WorkspaceTabs
          label="Kirim dan pengingat"
          tabs={sendingTabs(invitation.id)}
          current={sharePath(invitation.id)}
        />
        <PackageNotice
          title="Customer mengirim sendiri di paket Basic"
          body="Di paket Basic, customer menulis daftar tamu dan mengirim undangan sendiri dari akunnya (Daftar tamu). Pengisian dan pengiriman oleh tim termasuk paket Medium dan Pro."
          backHref={guestListPath(invitation.id)}
          backLabel="Lihat daftar tamu"
        />
      </WorkspaceShell>
    );
  }
  const messageBase = brief
    ? messageBaseFrom(brief.briefInput).base
    : { nama_kedua_mempelai: "", tanggal: "", jam: "", lokasi: "" };
  const isShared = opensWithoutGuestToken(invitation.linkMode);
  // Personal-link invitations have no shared link (building one would throw).
  const sharedLink = isShared
    ? toSiteUrl(buildInvitationPath(invitation.slug, invitation.linkMode))
    : null;
  const consultationUrl = getConsultationChatUrl();
  const pageHref = (target: number) =>
    sharePageHref(invitation.id, filter, ids, search, target);

  const shareTemplates: ShareTemplate[] = [
    ...(templates ?? [])
      .filter((template) => template.kind === "invitation")
      .map(({ id: key, title, body }) => ({ key, title, body })),
    ...BUILTIN_TEMPLATES.filter((template) => template.kind === "invitation"),
  ];
  const guests: ShareGuest[] = list.page.guests.map((guest) => ({
    id: guest.id,
    name: guest.name,
    phoneNumber: guest.phoneNumber,
    status: guestStatusOf(guest),
    link: toSiteUrl(
      buildGuestInvitationPath(invitation.slug, invitation.linkMode, guest),
    ),
  }));

  return (
    <WorkspaceShell invitationId={invitation.id} current="share">
      <ShareHeader
        invitationId={invitation.id}
        isShared={isShared}
        ids={ids}
        total={list.page.total}
      />
      <WorkspaceTabs
        label="Kirim dan pengingat"
        tabs={sendingTabs(invitation.id)}
        current={sharePath(invitation.id)}
      />

      <SendFunnel
        total={rsvpSummary?.stats.total ?? list.page.total}
        sent={sentCount ?? 0}
        opened={rsvpSummary?.stats.opened ?? 0}
        attending={rsvpSummary?.stats.attending ?? 0}
        notAttending={rsvpSummary?.stats.notAttending ?? 0}
      />

      <SendGuide invitationId={invitation.id} />
      <UnpublishedNotice invitation={invitation} />
      <SharedLinkCard sharedLink={sharedLink} />

      <GuestSendArea
        invitationId={invitation.id}
        search={search}
        page={page}
        total={list.page.total}
        pageHref={pageHref}
        filter={filter}
        ids={ids}
        savedMessage={invitation.shareMessage ?? DEFAULT_SHARE_MESSAGE}
        templates={shareTemplates}
        base={messageBase}
        saveAction={saveShareMessageAction.bind(null, invitation.id)}
        markSent={markInvitationsSentAction.bind(null, invitation.id)}
        guests={guests}
      />

      <AutomationNote consultationUrl={consultationUrl} />
    </WorkspaceShell>
  );
}

function sharePageHref(
  invitationId: string,
  filter: GuestListFilter,
  ids: readonly string[],
  search: string | undefined,
  target: number,
): string {
  const params = new URLSearchParams();
  if (search) params.set("cari", search);
  if (filter.status) params.set("status", filter.status);
  if (filter.category) params.set("kategori", filter.category);
  if (filter.groupName) params.set("grup", filter.groupName);
  if (ids.length > 0) params.set("tamu", ids.join(","));
  if (target > 1) params.set("halaman", String(target));
  const queryString = params.toString();
  return `${sharePath(invitationId)}${queryString ? `?${queryString}` : ""}`;
}

function ShareHeader({
  invitationId,
  isShared,
  ids,
  total,
}: {
  readonly invitationId: string;
  readonly isShared: boolean;
  readonly ids: readonly string[];
  readonly total: number;
}) {
  return (
    <div className="space-y-1">
      <h1 className="text-2xl font-bold text-ink">Kirim undangan</h1>
      <p className="text-sm text-ink-soft">
        Kirim undangan satu per satu lewat WhatsApp.{" "}
        {isShared
          ? "Nama tamu ditambahkan ke link, jadi undangan dibuka dengan namanya."
          : "Setiap tamu menerima link personal yang hanya berlaku untuknya."}
      </p>
      {ids.length > 0 ? (
        <p className="text-sm font-medium text-ink">
          Menampilkan {formatNumber(total)} tamu pilihan.{" "}
          <Link
            href={sharePath(invitationId)}
            className="underline underline-offset-4"
          >
            Hapus pilihan
          </Link>
        </p>
      ) : null}
    </div>
  );
}

function UnpublishedNotice({
  invitation,
}: {
  readonly invitation: {
    readonly id: string;
    readonly publishedAt: string | null;
  };
}) {
  if (invitation.publishedAt) {
    return null;
  }
  return (
    <FormAlert tone="error">
      Undangan belum tayang, jadi link belum bisa dibuka tamu. Kirim ke customer
      dari{" "}
      <Link
        href={editorPath(invitation.id)}
        className="font-medium underline underline-offset-4"
      >
        editor
      </Link>{" "}
      dan tunggu persetujuannya.
    </FormAlert>
  );
}

function SharedLinkCard({
  sharedLink,
}: {
  readonly sharedLink: string | null;
}) {
  if (!sharedLink) {
    return null;
  }
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 nb-card p-5">
      <div className="min-w-0">
        <h2 className="font-semibold text-ink">Link umum</h2>
        <p className="break-all text-sm text-ink-soft">{sharedLink}</p>
      </div>
      <CopyTextButton text={sharedLink} label="Salin link" />
    </section>
  );
}

function GuestSendArea({
  invitationId,
  search,
  page,
  total,
  pageHref,
  filter,
  ids,
  savedMessage,
  templates,
  base,
  saveAction,
  markSent,
  guests,
}: {
  readonly invitationId: string;
  readonly search: string | undefined;
  readonly page: number;
  readonly total: number;
  readonly pageHref: (target: number) => string;
  readonly filter: GuestListFilter;
  readonly ids: readonly string[];
  readonly savedMessage: string;
  readonly templates: readonly ShareTemplate[];
  readonly base: MessageBase;
  readonly saveAction: ComponentProps<typeof ShareWorkspace>["saveAction"];
  readonly markSent: ComponentProps<typeof ShareWorkspace>["markSent"];
  readonly guests: readonly ShareGuest[];
}) {
  return (
    <>
      {total === 0 && !search ? (
        <p className="nb-card p-6 text-center text-ink-soft">
          Belum ada tamu.{" "}
          <Link
            href={guestListPath(invitationId)}
            className="text-ink underline underline-offset-4"
          >
            Tambahkan di daftar tamu
          </Link>{" "}
          untuk mengirim undangan dengan nama masing-masing.
        </p>
      ) : (
        <ShareWorkspace
          savedMessage={savedMessage}
          templates={templates}
          base={base}
          saveAction={saveAction}
          markSent={markSent}
          guestToolbar={
            <ShareSearchForm
              invitationId={invitationId}
              search={search}
              filter={filter}
              ids={ids}
            />
          }
          empty={
            <p className="nb-card p-6 text-center text-ink-soft">
              Tidak ada tamu yang cocok.
            </p>
          }
          guests={guests}
        />
      )}

      <Pagination
        page={page}
        pageCount={pageCountFor(total, GUESTS_PAGE_SIZE)}
        hrefForPage={pageHref}
      />
    </>
  );
}

function ShareSearchForm({
  invitationId,
  search,
  filter,
  ids,
}: {
  readonly invitationId: string;
  readonly search: string | undefined;
  readonly filter: GuestListFilter;
  readonly ids: readonly string[];
}) {
  return (
    <Form
      action={sharePath(invitationId)}
      className="flex flex-wrap items-center gap-2"
    >
      {filter.status ? (
        <input type="hidden" name="status" value={filter.status} />
      ) : null}
      {filter.category ? (
        <input type="hidden" name="kategori" value={filter.category} />
      ) : null}
      {filter.groupName ? (
        <input type="hidden" name="grup" value={filter.groupName} />
      ) : null}
      {ids.length > 0 ? (
        <input type="hidden" name="tamu" value={ids.join(",")} />
      ) : null}
      <label htmlFor="share-search" className="sr-only">
        Cari tamu
      </label>
      <input
        id="share-search"
        name="cari"
        type="search"
        defaultValue={search}
        placeholder="Cari nama / no HP"
        className="min-h-11 w-56 rounded-lg border-2 border-ink bg-surface px-3 text-sm outline-none focus:border-ink"
      />
      <button
        type="submit"
        className="min-h-11 rounded-lg border-2 border-ink bg-surface px-4 text-sm text-ink hover:bg-paper"
      >
        Cari
      </button>
    </Form>
  );
}

function AutomationNote({
  consultationUrl,
}: {
  readonly consultationUrl: string | null;
}) {
  return (
    <section className="space-y-1 rounded-xl border-2 border-dashed border-ink bg-muted p-5 text-sm text-ink-soft">
      <h2 className="font-semibold text-ink">Ingin dikirim otomatis?</h2>
      <p>
        Blast WhatsApp dari tim kami mengirim ke semua tamu sekaligus, tersedia
        sebagai add-on.
        {consultationUrl ? (
          <>
            {" "}
            <a
              href={consultationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink underline underline-offset-4"
            >
              Tanya admin
            </a>
          </>
        ) : null}
      </p>
    </section>
  );
}

function SendFunnel({
  total,
  sent,
  opened,
  attending,
  notAttending,
}: {
  readonly total: number;
  readonly sent: number;
  readonly opened: number;
  readonly attending: number;
  readonly notAttending: number;
}) {
  const responded = attending + notAttending;
  const items = [
    { label: "Total tamu", value: total, hint: "seluruh undangan" },
    { label: "Terkirim", value: sent, hint: "tombol Tandai terkirim ditekan" },
    { label: "Dibuka", value: opened, hint: "link pernah dibuka" },
    {
      label: "RSVP",
      value: responded,
      hint: `${formatNumber(attending)} hadir · ${formatNumber(notAttending)} tidak`,
    },
  ] as const;
  return (
    <section
      aria-label="Ringkasan pengiriman"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {items.map((item) => (
        <div key={item.label} className="nb-card p-4">
          <p className="text-sm text-ink-soft">{item.label}</p>
          <p className="text-2xl font-bold text-ink tabular-nums">
            {formatNumber(item.value)}
          </p>
          <p className="text-xs text-ink-soft">{item.hint}</p>
        </div>
      ))}
    </section>
  );
}

const SEND_STEPS = [
  {
    title: "Siapkan pesan",
    body: "Pilih contoh, rapikan teks, lalu simpan. Pratinjau di bawah memakai nama tamu.",
  },
  {
    title: "Pilih tamu",
    body: "Cari, filter grup/status, atau kirim ke tamu yang dipilih dari daftar tamu.",
  },
  {
    title: "Kirim via WhatsApp",
    body: "Buka WhatsApp per tamu, lalu tandai Terkirim setelah pesan terkirim.",
  },
  {
    title: "Pantau",
    body: "Lihat Terkirim, Dibuka, dan RSVP di ringkasan atas.",
  },
] as const;

function SendGuide({ invitationId }: { readonly invitationId: string }) {
  return (
    <section className="nb-card overflow-hidden">
      <div className="border-b-2 border-ink bg-brand-soft px-4 py-3">
        <h2 className="font-semibold text-ink">Alur pengiriman</h2>
        <p className="text-sm text-ink-soft">
          Empat langkah yang sama setiap kali mengirim undangan.{" "}
          <Link
            href={messageSchedulePath(invitationId)}
            className="font-medium text-ink underline underline-offset-4"
          >
            Atur pengingat
          </Link>
        </p>
      </div>
      <ol className="grid gap-px bg-line sm:grid-cols-4">
        {SEND_STEPS.map((step, index) => (
          <li key={step.title} className="bg-surface p-4">
            <p className="text-xs font-semibold tracking-wide text-brand-ink uppercase">
              Langkah {index + 1}
            </p>
            <p className="font-semibold text-ink">{step.title}</p>
            <p className="text-sm text-ink-soft">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
