import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { firstSearchParam } from "@/app/_shared/search-params";
import { formatNumber } from "@/components/ui/format";
import { UsersIcon } from "@/components/ui/icons";
import { RsvpDonut } from "@/components/workspace/rsvp-donut";
import {
  guestBookTabs,
  WorkspaceTabs,
} from "@/components/workspace/workspace-tabs";
import { guestGroupPath, guestGroupsPath } from "@/config/routes";
import { AddGroupCard } from "../group-controls";
import { loadGuestBook } from "../guest-book-data";

export const metadata: Metadata = { title: "Grup Tamu" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

type Props = PageProps<"/dashboard/undangan/[id]/tamu/grup">;

export default function GuestGroupsPage(props: Props) {
  return <GuestGroups {...props} />;
}

async function GuestGroups({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const data = await loadGuestBook(id, { page: 1 });
  const { invitation, groups } = data.list;
  const search = (firstSearchParam(query.cari) ?? "").trim().toLowerCase();
  const shown = search
    ? groups.filter((group) => group.name.toLowerCase().includes(search))
    : groups;

  return (
    <>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-brand text-ink shadow-hard-sm">
            <UsersIcon size={24} />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-ink">Grup Tamu</h1>
            <p className="text-sm text-ink-soft">
              {formatNumber(groups.length)} grup ·{" "}
              {formatNumber(
                groups.reduce((sum, group) => sum + group.guestCount, 0),
              )}{" "}
              tamu
            </p>
          </div>
        </div>
        <Form action={guestGroupsPath(invitation.id)}>
          <label htmlFor="group-search" className="sr-only">
            Cari grup
          </label>
          <input
            id="group-search"
            name="cari"
            type="search"
            defaultValue={search}
            placeholder="Pencarian…"
            className="min-h-11 w-full rounded-lg border-2 border-ink bg-surface px-3 text-sm text-ink"
          />
        </Form>
      </div>

      <WorkspaceTabs
        label="Daftar tamu"
        tabs={guestBookTabs(invitation.id)}
        current={guestGroupsPath(invitation.id)}
      />

      <ul className="grid gap-4 sm:grid-cols-2">
        {shown.map((group) => (
          <li key={group.id}>
            <Link
              href={guestGroupPath(invitation.id, group.id)}
              className="nb-card nb-press block overflow-hidden"
            >
              <div className="p-5">
                <RsvpDonut
                  stats={{
                    total: group.guestCount,
                    opened: 0,
                    attending: group.attending,
                    notAttending: group.notAttending,
                    extraPax: 0,
                  }}
                />
              </div>
              <div className="border-t-2 border-ink bg-brand-soft px-5 py-3">
                <p className="font-semibold text-ink">{group.name}</p>
                <p className="text-sm text-ink-soft">
                  {formatNumber(group.guestCount)} tamu
                  {group.description ? ` · ${group.description}` : ""}
                </p>
              </div>
            </Link>
          </li>
        ))}
        <li>
          <AddGroupCard
            invitationId={invitation.id}
            events={data.events}
            templates={data.sending.templates}
          />
        </li>
      </ul>
      {search && shown.length === 0 ? (
        <p className="text-sm text-ink-soft">Tidak ada grup yang cocok.</p>
      ) : null}
    </>
  );
}
