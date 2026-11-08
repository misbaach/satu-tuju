import Link from "next/link";
import {
  guestGroupsPath,
  guestListPath,
  messageSchedulePath,
  messageTemplatesPath,
  sharePath,
} from "@/config/routes";

export interface WorkspaceTab {
  readonly href: string;
  readonly label: string;
}

/** Pages within one step of the team's work, as tabs under the page title. */
export function WorkspaceTabs({
  label,
  tabs,
  current,
}: {
  readonly label: string;
  readonly tabs: readonly WorkspaceTab[];
  /** The href of the page being shown. */
  readonly current: string;
}) {
  return (
    <nav aria-label={label} className="-mx-4 px-4">
      <ul className="flex flex-wrap gap-1 border-b-2 border-ink">
        {tabs.map((tab) => (
          <li key={tab.href}>
            <Link
              href={tab.href}
              aria-current={tab.href === current ? "page" : undefined}
              className="-mb-0.5 inline-flex min-h-11 items-center border-b-4 border-transparent px-4 text-sm font-semibold whitespace-nowrap text-ink-soft hover:text-ink aria-[current=page]:border-gold aria-[current=page]:text-ink"
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** "Daftar tamu": the guests and their groups. */
export function guestBookTabs(invitationId: string): WorkspaceTab[] {
  return [
    { href: guestListPath(invitationId), label: "Semua tamu" },
    { href: guestGroupsPath(invitationId), label: "Grup tamu" },
  ];
}

/** "Kirim & pengingat": sending the invitation, reminders, and the messages. */
export function sendingTabs(invitationId: string): WorkspaceTab[] {
  return [
    { href: sharePath(invitationId), label: "Kirim undangan" },
    {
      href: messageSchedulePath(invitationId),
      label: "Reminder & terima kasih",
    },
    { href: messageTemplatesPath(invitationId), label: "Template pesan" },
  ];
}
