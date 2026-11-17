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
    <nav aria-label={label}>
      <ul className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((tab) => (
          <li key={tab.href} className="shrink-0">
            <Link
              href={tab.href}
              prefetch
              aria-current={tab.href === current ? "page" : undefined}
              className="-mb-px inline-flex min-h-12 items-center border-b-2 border-transparent px-1 text-[15px] font-medium whitespace-nowrap text-ink-soft hover:text-ink aria-[current=page]:border-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink sm:mr-6"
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
