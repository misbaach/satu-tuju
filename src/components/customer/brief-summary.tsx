import type { ReactNode } from "react";
import { formatBriefDate } from "@/domain/invitation/apply-brief";
import type { InvitationBrief } from "@/domain/invitation/brief";

function Block({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold tracking-wider text-ink-soft uppercase">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Person({
  label,
  person,
}: {
  readonly label: string;
  readonly person: InvitationBrief["groom"];
}) {
  return (
    <div className="rounded-xl bg-paper p-4">
      <p className="text-xs text-ink-soft">{label}</p>
      <p className="font-semibold text-ink">
        {person.fullName}{" "}
        <span className="font-normal text-ink-soft">({person.nickname})</span>
      </p>
      {person.parents ? (
        <p className="text-sm text-ink-soft">{person.parents}</p>
      ) : null}
    </div>
  );
}

/** What the team filled in, for the customer to check (names, dates, places). */
export function BriefSummary({ brief }: { readonly brief: InvitationBrief }) {
  return (
    <div className="space-y-6">
      <Block title="Mempelai">
        <div className="grid gap-3 sm:grid-cols-2">
          <Person label="Mempelai pria" person={brief.groom} />
          <Person label="Mempelai wanita" person={brief.bride} />
        </div>
      </Block>

      <Block title="Acara">
        <ul className="space-y-3">
          {brief.events.map((event) => (
            <li
              key={`${event.title}-${event.date}`}
              className="rounded-xl bg-paper p-4"
            >
              <p className="font-semibold text-ink">{event.title}</p>
              <p className="text-sm text-ink">
                {formatBriefDate(event.date)} · {event.startTime}
                {event.endTime ? `–${event.endTime}` : ""} {event.timeZone}
              </p>
              <p className="text-sm text-ink-soft">
                {event.venue}
                {event.address ? ` — ${event.address}` : ""}
              </p>
            </li>
          ))}
        </ul>
      </Block>

      {brief.giftAccounts.length > 0 || brief.giftAddress ? (
        <Block title="Hadiah">
          <div className="space-y-1 rounded-xl bg-paper p-4 text-sm text-ink">
            {brief.giftAccounts.map((account) => (
              <p key={account.number}>
                {account.bank} {account.number} a.n. {account.holder}
              </p>
            ))}
            {brief.giftAddress ? (
              <p className="text-ink-soft">{brief.giftAddress}</p>
            ) : null}
          </div>
        </Block>
      ) : null}
    </div>
  );
}
