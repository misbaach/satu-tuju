import type { ReactNode } from "react";
import type { Block } from "@/domain/invitation/layout";
import {
  CalendarIcon,
  CoupleIcon,
  EnvelopeIcon,
  MessageIcon,
  PhotoIcon,
} from "./icons";

const DESTINATIONS: readonly {
  readonly label: string;
  readonly icon: ReactNode;
  readonly types: readonly Block["type"][];
}[] = [
  { label: "Sampul", icon: <EnvelopeIcon />, types: ["cover"] },
  { label: "Mempelai", icon: <CoupleIcon />, types: ["couple"] },
  { label: "Acara", icon: <CalendarIcon />, types: ["event"] },
  {
    label: "Galeri & cerita",
    icon: <PhotoIcon />,
    types: ["gallery", "story"],
  },
  { label: "Ucapan & RSVP", icon: <MessageIcon />, types: ["wishes", "rsvp"] },
];

/** Fixed bottom menu: one icon per main section the layout actually has. */
export function InvitationNav({
  blocks,
}: {
  readonly blocks: readonly Block[];
}) {
  const links = DESTINATIONS.flatMap((destination) => {
    const target = blocks.find((block) =>
      destination.types.includes(block.type),
    );
    return target ? [{ ...destination, id: target.props.id }] : [];
  });
  if (links.length === 0) {
    return null;
  }
  return (
    <nav
      aria-label="Menu undangan"
      data-part="nav"
      className="fixed inset-x-2 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-[3] mx-auto flex max-w-md justify-around rounded-2xl bg-(--inv-primary) px-2 py-1 text-(--inv-background) shadow-lg"
    >
      {links.map((link) => (
        <a
          key={link.id}
          href={`#${link.id}`}
          aria-label={link.label}
          className="flex size-12 items-center justify-center"
        >
          {link.icon}
        </a>
      ))}
    </nav>
  );
}
