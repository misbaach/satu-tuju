import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CustomerInvitationNav } from "@/components/workspace/customer-invitation-nav";
import { requireCustomer } from "@/composition/auth";
import { getInvitationHelpChatUrl } from "@/composition/catalog";
import { getProductionService } from "@/composition/production";
import { toSiteUrl } from "@/composition/site";
import { AutoRefresh } from "./auto-refresh";
import { CustomerProgress } from "./customer-progress";

export const metadata: Metadata = { title: "Status undangan" };

/** Blocking render: the loading shell carries the navigation; this page waits for its data. */
export const instant = false;

type Props = PageProps<"/akun/undangan/[id]">;

export default async function CustomerInvitationPage({ params }: Props) {
  const customer = await requireCustomer();
  const { id } = await params;
  const production = await getProductionService("render");
  const data = await production.getWithGuestCount(customer, id);
  if (!data) {
    notFound();
  }
  const { invitation, guestCount } = data;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <AutoRefresh />
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-ink">Status undangan</h1>
        <p className="text-sm text-ink-soft">
          {invitation.brief
            ? `${invitation.brief.groom.nickname} & ${invitation.brief.bride.nickname}`
            : `/${invitation.slug}`}{" "}
          · Paket {invitation.order.packageName}
        </p>
      </div>

      <CustomerInvitationNav invitationId={invitation.id} current="progress" />

      <CustomerProgress
        invitation={invitation}
        guestCount={guestCount}
        publicUrl={
          invitation.linkMode === "public"
            ? toSiteUrl(`/u/${invitation.slug}`)
            : undefined
        }
        helpHref={getInvitationHelpChatUrl(invitation.slug) ?? undefined}
      />
    </div>
  );
}
