import dynamic from "next/dynamic";
import type { BlockProps } from "@/domain/invitation/block-schemas";
import { rsvpSummary } from "../format";
import type { RenderContext } from "../render-context";
import { Section, SectionTitle } from "../section";

const RsvpForm = dynamic(
  () => import("../guest-response-forms").then((module) => module.RsvpForm),
  {
    loading: () => (
      <div className="h-40 animate-pulse rounded-2xl bg-white/40" />
    ),
  },
);

export function RsvpBlock({
  props,
  context,
}: {
  readonly props: BlockProps<"rsvp">;
  readonly context: RenderContext;
}) {
  const { guest } = context;
  return (
    <Section className="space-y-4">
      <SectionTitle>{props.title}</SectionTitle>
      {props.intro ? (
        <p className="whitespace-pre-line leading-relaxed">{props.intro}</p>
      ) : null}
      {guest ? (
        <>
          {guest.rsvp ? (
            <p className="text-sm font-semibold">{rsvpSummary(guest.rsvp)}</p>
          ) : null}
          <RsvpForm
            {...(guest.accessToken ? { accessToken: guest.accessToken } : {})}
            rsvp={guest.rsvp}
            action={guest.submitRsvp}
            wording={{
              question: props.question,
              attendLabel: props.attendLabel,
              declineLabel: props.declineLabel,
              paxQuestion: props.paxQuestion,
              attendMessage: props.attendMessage,
              declineMessage: props.declineMessage,
            }}
            maxPax={props.maxPax}
            events={
              props.eventChoice === "show" ? (context.eventTitles ?? []) : []
            }
          />
        </>
      ) : (
        <p className="text-sm italic">
          Konfirmasi kehadiran khusus untuk tamu undangan.
        </p>
      )}
    </Section>
  );
}
