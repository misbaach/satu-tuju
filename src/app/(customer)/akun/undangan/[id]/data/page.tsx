import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BriefDetails } from "@/app/admin/undangan/[id]/brief-details";
import { CustomerHelpLink } from "@/components/customer/customer-help-link";
import { BriefForm } from "@/components/workspace/brief-form";
import { CustomerInvitationNav } from "@/components/workspace/customer-invitation-nav";
import { requireCustomer } from "@/composition/auth";
import { getInvitationHelpChatUrl } from "@/composition/catalog";
import { getProductionService } from "@/composition/production";
import { customerGuestBookPath, customerInvitationPath } from "@/config/routes";
import { saveCustomerBriefAction } from "./actions";

export const metadata: Metadata = { title: "Data Undangan" };

/** Blocking render: the loading shell carries the navigation; this page waits for its data. */
export const instant = false;

type Props = PageProps<"/akun/undangan/[id]/data">;

export default async function CustomerBriefPage({ params }: Props) {
  const customer = await requireCustomer();
  const { id } = await params;
  const service = await getProductionService("render");
  const invitation = await service.get(customer, id);
  if (!invitation) {
    notFound();
  }
  const live = invitation.publishedAt !== null;
  const helpUrl = getInvitationHelpChatUrl(invitation.slug);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-ink">Data undangan</h1>
        <p className="text-sm text-ink-soft">
          Isi data mempelai, acara, dan hadiah. Daftar tamu diunggah terpisah di
          halaman daftar tamu. Kamu bisa menyimpan dulu dan melengkapi kapan
          saja sebelum undangan tayang.
        </p>
      </div>
      <CustomerInvitationNav invitationId={invitation.id} current="data" />

      {live ? (
        <section className="space-y-4">
          <div className="space-y-2 rounded-lg border-2 border-ink bg-status-ok-pale p-4 text-sm text-ink">
            <p>
              Undangan sudah tayang. Perubahan data dilakukan oleh tim; hubungi
              admin jika ada yang perlu diubah.
            </p>
            {helpUrl ? (
              <CustomerHelpLink
                href={helpUrl}
                label="Chat admin untuk perubahan"
              />
            ) : null}
          </div>
          {invitation.brief ? (
            <BriefDetails
              brief={invitation.brief}
              submittedAt={invitation.briefSubmittedAt}
            />
          ) : null}
          <Link
            href={customerInvitationPath(invitation.id)}
            className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline underline-offset-4"
          >
            Kembali ke status
          </Link>
        </section>
      ) : (
        <section className="nb-card p-5">
          <BriefForm
            invitationId={invitation.id}
            brief={invitation.briefInput}
            action={saveCustomerBriefAction}
            submitLabel="Simpan data undangan"
            guestBookHref={customerGuestBookPath(invitation.id)}
          />
        </section>
      )}
    </div>
  );
}
