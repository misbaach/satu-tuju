import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  sendingTabs,
  WorkspaceTabs,
} from "@/components/workspace/workspace-tabs";
import { requireProfile } from "@/composition/auth";
import { getMessagingService } from "@/composition/messaging";
import { messageTemplatesPath } from "@/config/routes";
import { isAdmin } from "@/domain/account/profile";
import { loadMessageData } from "../message-data";
import { TemplateList } from "../template-list";

export const metadata: Metadata = { title: "Template WhatsApp" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

type Props = PageProps<"/dashboard/undangan/[id]/tamu/template">;

export default function MessageTemplatesPage(props: Props) {
  return <MessageTemplates {...props} />;
}

async function MessageTemplates({ params }: Props) {
  const [{ id }, actor, service] = await Promise.all([
    params,
    requireProfile(),
    getMessagingService("render"),
  ]);
  if (!isAdmin(actor)) {
    notFound();
  }
  const [data, templates] = await Promise.all([
    loadMessageData(id),
    service.listTemplates(actor, id),
  ]);
  if (!templates) {
    notFound();
  }

  return (
    <>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-ink">Template pesan</h1>
        <p className="text-sm text-ink-soft">
          Template undangan dipakai di Kirim undangan; template reminder dan
          terima kasih dipakai di tab Reminder & terima kasih. Maksimal 10 baris
          dan 512 karakter, seperti batas template WhatsApp.
        </p>
      </div>
      <WorkspaceTabs
        label="Kirim dan pengingat"
        tabs={sendingTabs(id)}
        current={messageTemplatesPath(id)}
      />
      <TemplateList
        invitationId={id}
        templates={templates}
        base={data.base}
        sender={data.sender}
      />
    </>
  );
}
