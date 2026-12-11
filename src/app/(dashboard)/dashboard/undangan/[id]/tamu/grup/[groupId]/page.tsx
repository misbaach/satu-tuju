import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatNumber } from "@/components/ui/format";
import { ArrowLeftIcon, CalendarIcon, UsersIcon } from "@/components/ui/icons";
import {
  guestBookTabs,
  WorkspaceTabs,
} from "@/components/workspace/workspace-tabs";
import { guestGroupPath, guestGroupsPath } from "@/config/routes";
import { GroupActions } from "../../group-controls";
import { loadGuestBook } from "../../guest-book-data";
import { guestFilterFrom } from "../../guest-filter-url";
import { GuestListPanel } from "../../guest-list-panel";

export const metadata: Metadata = { title: "Grup Tamu" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

type Props = PageProps<"/dashboard/undangan/[id]/tamu/grup/[groupId]">;

export default function GuestGroupPage(props: Props) {
  return <GuestGroup {...props} />;
}

async function GuestGroup({ params, searchParams }: Props) {
  const [{ id, groupId }, query] = await Promise.all([params, searchParams]);
  const data = await loadGuestBook(id, guestFilterFrom(query), { groupId });
  const group = data.list.groups.find((item) => item.id === groupId);
  if (!group) {
    notFound();
  }
  const { invitation } = data.list;
  const sessions = group.eventTitles
    ? data.events.filter((event) => group.eventTitles?.includes(event.title))
    : null;

  return (
    <>
      <WorkspaceTabs
        label="Daftar tamu"
        tabs={guestBookTabs(invitation.id)}
        current={guestGroupsPath(invitation.id)}
      />
      <Link
        href={guestGroupsPath(invitation.id)}
        className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-soft hover:text-ink"
      >
        <ArrowLeftIcon />
        Semua grup
      </Link>

      <section className="nb-card space-y-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-brand text-ink shadow-hard-sm">
              <UsersIcon size={24} />
            </span>
            <div className="min-w-0 space-y-1">
              <h1 className="text-2xl font-bold text-ink">{group.name}</h1>
              {group.description ? (
                <p className="text-ink-soft">{group.description}</p>
              ) : null}
              <p className="text-sm text-ink-soft">
                {formatNumber(group.guestCount)} tamu ·{" "}
                {formatNumber(group.attending)} hadir ·{" "}
                {formatNumber(group.notAttending)} tidak hadir
              </p>
            </div>
          </div>
          <GroupActions
            invitationId={invitation.id}
            group={group}
            events={data.events}
            templates={data.sending.templates}
          />
        </div>

        <div className="space-y-2 border-t border-line pt-4">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <CalendarIcon size={18} />
            Sesi acara
          </p>
          {sessions ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {sessions.map((event) => (
                <li
                  key={event.title}
                  className="rounded-lg border-2 border-ink bg-paper px-3 py-2"
                >
                  <p className="font-medium text-ink">{event.title}</p>
                  <p className="text-sm text-ink-soft">{event.when}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-soft">
              Tamu di grup ini melihat semua acara.
            </p>
          )}
        </div>
      </section>

      <GuestListPanel
        invitationId={invitation.id}
        path={guestGroupPath(invitation.id, group.id)}
        data={data}
        groupName={group.name}
      />
    </>
  );
}
