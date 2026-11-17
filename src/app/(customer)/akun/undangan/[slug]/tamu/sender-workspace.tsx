"use client";

import { type ReactNode, useId, useOptimistic, useState } from "react";
import type { MessageData } from "@/components/customer/message-data";
import { SOFT_CARD } from "@/components/customer/soft-ui";
import type { ShareMessageState } from "@/components/sending/share-message-state";
import type { AddNamesState } from "../add-names-state";
import type { DeliveryFilter } from "./delivery-filter";
import { GuestTable, type SenderGuest } from "./guest-table";
import { MessagePanel } from "./message-panel";
import { NamesPanel } from "./names-panel";

type Panel = "names" | "message";

const PANELS: readonly { key: Panel; label: string }[] = [
  { key: "names", label: "Tambah tamu" },
  { key: "message", label: "Pesan WhatsApp" },
];

/**
 * Basic "kirim undangan": the guest list on the left; adding names and the WhatsApp
 * message on the right. The message is shared state: the table sends what the panel shows.
 */
export function SenderWorkspace({
  invitationId,
  savedMessage,
  data,
  guests,
  sampleLink,
  blockedReason,
  counts,
  delivery,
  search,
  basePath,
  offset,
  tableFooter,
  addNames,
  saveMessage,
  markSent,
  removeGuests,
}: {
  readonly invitationId: string;
  readonly savedMessage: string;
  readonly data: MessageData;
  readonly guests: readonly SenderGuest[];
  readonly sampleLink: string;
  readonly blockedReason: string | null;
  readonly counts: Readonly<Record<DeliveryFilter, number>>;
  readonly delivery: DeliveryFilter;
  readonly search: string | undefined;
  readonly basePath: string;
  readonly offset: number;
  readonly tableFooter: ReactNode;
  readonly addNames: (
    state: AddNamesState,
    formData: FormData,
  ) => Promise<AddNamesState>;
  readonly saveMessage: (
    state: ShareMessageState,
    formData: FormData,
  ) => Promise<ShareMessageState>;
  readonly markSent: (ids: readonly string[]) => Promise<void>;
  readonly removeGuests: (ids: readonly string[]) => Promise<void>;
}) {
  const [message, setMessage] = useState(savedMessage);
  const [panel, setPanel] = useState<Panel>("names");
  // Names on their way to the server: in the table until the saved rows arrive.
  const [adding, addAdding] = useOptimistic<
    readonly string[],
    readonly string[]
  >([], (current, names) => [...current, ...names]);
  const ids = useId();
  const first = guests[0];
  const previewValues = {
    nama: first?.name ?? "Nama Tamu",
    link: first?.link ?? sampleLink,
    ...data,
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <GuestTable
        guests={guests}
        message={message}
        data={data}
        blockedReason={blockedReason}
        counts={counts}
        delivery={delivery}
        search={search}
        basePath={basePath}
        offset={offset}
        footer={tableFooter}
        markSent={markSent}
        removeGuests={removeGuests}
        adding={adding}
      />
      <section className={`${SOFT_CARD} lg:sticky lg:top-24`}>
        <div
          role="tablist"
          aria-label="Tambah tamu atau atur pesan"
          className="m-3 mb-0 grid grid-cols-2 rounded-xl bg-muted p-1"
        >
          {PANELS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              id={`${ids}-${item.key}-tab`}
              aria-selected={panel === item.key}
              aria-controls={`${ids}-${item.key}`}
              onClick={() => setPanel(item.key)}
              className="min-h-9 rounded-lg text-sm font-medium text-ink-soft aria-selected:bg-surface aria-selected:font-semibold aria-selected:text-ink aria-selected:shadow-sm"
            >
              {item.label}
            </button>
          ))}
        </div>
        {/* Both stay mounted: the typed names and the autosave survive a switch. */}
        <div
          role="tabpanel"
          id={`${ids}-names`}
          aria-labelledby={`${ids}-names-tab`}
          hidden={panel !== "names"}
          className="p-4"
        >
          <NamesPanel
            invitationId={invitationId}
            action={addNames}
            onAdding={addAdding}
          />
        </div>
        <div
          role="tabpanel"
          id={`${ids}-message`}
          aria-labelledby={`${ids}-message-tab`}
          hidden={panel !== "message"}
          className="p-4"
        >
          <MessagePanel
            text={message}
            onTextChange={setMessage}
            savedMessage={savedMessage}
            previewValues={previewValues}
            saveAction={saveMessage}
          />
        </div>
      </section>
    </div>
  );
}
