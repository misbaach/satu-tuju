import type { Metadata } from "next";
import { formatNumber } from "@/components/ui/format";
import {
  guestBookTabs,
  WorkspaceTabs,
} from "@/components/workspace/workspace-tabs";
import { guestListPath } from "@/config/routes";
import { loadGuestBook } from "./guest-book-data";
import { guestFilterFrom } from "./guest-filter-url";
import { GuestListPanel } from "./guest-list-panel";
import { GuestStatsCards } from "./guest-stats";

export const metadata: Metadata = { title: "Kelola daftar tamu" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

type Props = PageProps<"/dashboard/undangan/[id]/tamu">;

export default function GuestListPage(props: Props) {
  return <GuestManager {...props} />;
}

async function GuestManager({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const data = await loadGuestBook(id, guestFilterFrom(query));
  const { invitation, groups } = data.list;

  return (
    <>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Kelola daftar tamu
        </h1>
        <p className="text-[15px] text-ink-soft">
          Undangan <code className="font-mono text-sm">{invitation.slug}</code>{" "}
          ·{" "}
          {invitation.linkMode === "per_guest"
            ? "setiap tamu mendapat link personal"
            : "1 link umum untuk semua tamu"}{" "}
          · {formatNumber(groups.length)} grup
        </p>
      </div>
      <WorkspaceTabs
        label="Daftar tamu"
        tabs={guestBookTabs(invitation.id)}
        current={guestListPath(invitation.id)}
      />
      <GuestStatsCards
        stats={data.stats}
        events={data.eventStats}
        packageName={data.order.packageName}
        blastQuota={data.order.blastQuota}
        helpUrl={data.helpUrl}
        scope={data.scope}
      />
      <GuestListPanel
        invitationId={invitation.id}
        path={guestListPath(invitation.id)}
        data={data}
      />
    </>
  );
}
