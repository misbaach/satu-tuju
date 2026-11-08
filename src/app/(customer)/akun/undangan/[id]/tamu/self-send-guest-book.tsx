import { guestStatusOf } from "@/application/guest/guest-repository";
import {
  GUESTS_PAGE_SIZE,
  type GuestList,
} from "@/application/guest/guest-service";
import {
  type ShareGuest,
  ShareWorkspace,
} from "@/components/sending/share-workspace";
import { CopyTextButton } from "@/components/ui/copy-text-button";
import { formatNumber } from "@/components/ui/format";
import { Pagination, pageCountFor } from "@/components/ui/pagination";
import { CustomerInvitationNav } from "@/components/workspace/customer-invitation-nav";
import { toSiteUrl } from "@/composition/site";
import { customerGuestBookPath } from "@/config/routes";
import {
  buildGuestInvitationPath,
  buildInvitationPath,
} from "@/domain/invitation/invitation-link";
import {
  BUILTIN_TEMPLATES,
  DEFAULT_SHARE_MESSAGE,
} from "@/domain/messaging/message-template";
import type { MessageBase } from "@/domain/messaging/message-values";
import { AutoRefresh } from "../auto-refresh";
import {
  addGuestNamesAction,
  markCustomerSentAction,
  removeCustomerGuestsAction,
  saveCustomerShareMessageAction,
} from "./actions";
import { AddGuestNamesForm } from "./add-guest-names-form";
import { CustomerImport } from "./customer-import";
import { GuestSearch } from "./guest-search";

const SHARE_TEMPLATES = BUILTIN_TEMPLATES.filter(
  (template) => template.kind === "invitation",
);

/** Why the send buttons are off: not live yet, or past its masa aktif. */
function blockedReasonFor(
  publishedAt: string | null,
  expired: boolean,
): string | null {
  if (!publishedAt) {
    return "Undangan belum tayang. Kamu sudah bisa menulis nama tamu dan menyiapkan pesan; tombol kirim aktif setelah undangan tayang.";
  }
  if (expired) {
    return "Masa aktif undangan sudah berakhir, link tidak bisa dibuka lagi.";
  }
  return null;
}

function StepTitle({
  step,
  title,
  hint,
}: {
  readonly step: number;
  readonly title: string;
  readonly hint: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-gold text-sm font-bold text-ink"
      >
        {step}
      </span>
      <div>
        <h2 className="font-semibold text-ink">
          <span className="sr-only">Langkah {step}: </span>
          {title}
        </h2>
        <p className="text-sm text-ink-soft">{hint}</p>
      </div>
    </div>
  );
}

function Stats({
  total,
  sent,
}: {
  readonly total: number;
  readonly sent: number;
}) {
  const items = [
    { label: "Total tamu", value: total },
    { label: "Sudah dikirim", value: sent },
    { label: "Belum dikirim", value: Math.max(total - sent, 0) },
  ] as const;
  return (
    <section
      aria-label="Ringkasan pengiriman"
      className="grid grid-cols-3 gap-3"
    >
      {items.map((item) => (
        <div key={item.label} className="nb-card p-3 sm:p-4">
          <p className="text-xs text-ink-soft sm:text-sm">{item.label}</p>
          <p className="text-xl font-bold text-ink tabular-nums sm:text-2xl">
            {formatNumber(item.value)}
          </p>
        </div>
      ))}
    </section>
  );
}

/**
 * Basic: the customer writes the guest names and sends each guest their own link
 * (/u/<slug>?to=<nama>) through WhatsApp, like a self-service "kirim undangan" tool.
 */
export function SelfSendGuestBook({
  list,
  search,
  page,
  sentCount,
  messageBase,
  expired,
}: {
  readonly list: GuestList;
  readonly search: string | undefined;
  readonly page: number;
  readonly sentCount: number;
  readonly messageBase: MessageBase;
  readonly expired: boolean;
}) {
  const { invitation } = list;
  const total = list.page.total;
  const blockedReason = blockedReasonFor(invitation.publishedAt, expired);
  const sharedLink = toSiteUrl(
    buildInvitationPath(invitation.slug, invitation.linkMode),
  );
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
    <div className="mx-auto max-w-5xl space-y-5">
      <AutoRefresh seconds={30} />
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-ink">Tamu & kirim undangan</h1>
        <p className="text-sm text-ink-soft">
          Satu tamu, satu undangan: setiap nama mendapat link sendiri, dan
          undangan terbuka dengan nama tamu tersebut.
        </p>
      </div>
      <CustomerInvitationNav invitationId={invitation.id} current="guests" />

      <Stats total={total} sent={sentCount} />

      <section className="space-y-4 nb-card p-4 sm:p-5">
        <StepTitle
          step={1}
          title="Tulis nama tamu"
          hint="Ketik atau tempel daftar nama, lalu tambahkan."
        />
        <AddGuestNamesForm
          action={addGuestNamesAction.bind(null, invitation.id)}
        />
        <details className="rounded-lg border-2 border-line bg-paper px-3 py-2 text-sm">
          <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 font-medium text-ink [&::-webkit-details-marker]:hidden">
            Punya daftar tamu di Excel?
            <span className="text-xs text-ink-soft">Buka</span>
          </summary>
          <div className="space-y-2 border-t border-line pt-3">
            <p className="text-ink-soft">
              Unduh template, isi kolom Nama (nomor WhatsApp boleh diisi supaya
              chat langsung terbuka), lalu unggah kembali.
            </p>
            <CustomerImport invitationId={invitation.id} />
          </div>
        </details>
      </section>

      <section className="space-y-4">
        <div className="px-1">
          <StepTitle
            step={2}
            title="Siapkan pesan, lalu kirim ke setiap tamu"
            hint="Pilih kata pengantar, sesuaikan, lalu tekan Buka WhatsApp di samping nama tamu. Tamu otomatis ditandai Terkirim."
          />
        </div>
        {total === 0 && !search ? (
          <p className="nb-card p-6 text-center text-sm text-ink-soft">
            Belum ada tamu. Tulis nama tamu di langkah 1 untuk mulai mengirim.
          </p>
        ) : (
          <ShareWorkspace
            savedMessage={invitation.shareMessage ?? DEFAULT_SHARE_MESSAGE}
            templates={SHARE_TEMPLATES}
            base={messageBase}
            saveAction={saveCustomerShareMessageAction.bind(
              null,
              invitation.id,
            )}
            markSent={markCustomerSentAction.bind(null, invitation.id)}
            removeGuests={removeCustomerGuestsAction.bind(null, invitation.id)}
            markOnOpen
            blockedReason={blockedReason}
            guestToolbar={
              <GuestSearch invitationId={invitation.id} search={search} />
            }
            empty={
              <p className="nb-card p-6 text-center text-sm text-ink-soft">
                Tidak ada tamu yang cocok dengan pencarian.
              </p>
            }
            guests={guests}
          />
        )}
        <Pagination
          page={page}
          pageCount={pageCountFor(total, GUESTS_PAGE_SIZE)}
          hrefForPage={(target) => {
            const params = new URLSearchParams();
            if (search) params.set("cari", search);
            if (target > 1) params.set("halaman", String(target));
            const query = params.toString();
            return `${customerGuestBookPath(invitation.id)}${query ? `?${query}` : ""}`;
          }}
        />
      </section>

      {blockedReason ? null : (
        <section className="flex flex-wrap items-center justify-between gap-3 nb-card p-4 sm:p-5">
          <div className="min-w-0">
            <h2 className="font-semibold text-ink">Link umum</h2>
            <p className="text-sm text-ink-soft">
              Tanpa nama tamu, misalnya untuk status atau grup WhatsApp.
            </p>
            <p className="break-all text-sm text-ink">{sharedLink}</p>
          </div>
          <CopyTextButton text={sharedLink} label="Salin link umum" />
        </section>
      )}
    </div>
  );
}
