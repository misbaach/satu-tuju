import Link from "next/link";
import {
  customerBriefPath,
  customerGuestBookPath,
  customerInvitationPath,
} from "@/config/routes";

const TABS = [
  {
    key: "progress",
    label: "Status",
    href: (id: string) => customerInvitationPath(id),
  },
  {
    key: "data",
    label: "Data undangan",
    href: (id: string) => customerBriefPath(id),
  },
  {
    key: "guests",
    label: "Daftar tamu",
    href: (id: string) => customerGuestBookPath(id),
  },
] as const;

export type CustomerTab = (typeof TABS)[number]["key"];

export function CustomerInvitationNav({
  invitationId,
  current,
}: {
  readonly invitationId: string;
  readonly current: CustomerTab;
}) {
  return (
    <nav aria-label="Undangan saya" className="-mx-4 px-4">
      <ul className="flex flex-wrap gap-1 border-b-2 border-ink">
        {TABS.map((tab) => (
          <li key={tab.key}>
            <Link
              href={tab.href(invitationId)}
              prefetch
              aria-current={tab.key === current ? "page" : undefined}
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
