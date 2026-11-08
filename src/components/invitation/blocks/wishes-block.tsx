import dynamic from "next/dynamic";
import { formatShortDate } from "@/components/ui/format";
import type { BlockProps } from "@/domain/invitation/block-schemas";
import type { RenderContext } from "../render-context";
import { Section, SectionTitle } from "../section";

const WishForm = dynamic(
  () => import("../guest-response-forms").then((module) => module.WishForm),
  {
    loading: () => (
      <div className="h-32 animate-pulse rounded-2xl bg-white/40" />
    ),
  },
);

export function WishesBlock({
  props,
  context,
}: {
  readonly props: BlockProps<"wishes">;
  readonly context: RenderContext;
}) {
  const { guest, wishes } = context;
  return (
    <Section className="space-y-6">
      <SectionTitle>{props.title}</SectionTitle>
      {props.intro ? (
        <p className="whitespace-pre-line leading-relaxed">{props.intro}</p>
      ) : null}
      {guest ? (
        <WishForm
          {...(guest.accessToken ? { accessToken: guest.accessToken } : {})}
          action={guest.submitWish}
        />
      ) : (
        <p className="text-sm italic">
          Ucapan hanya bisa dikirim oleh tamu undangan.
        </p>
      )}
      {wishes === undefined ? (
        <p className="text-sm">Ucapan dari tamu akan tampil di sini.</p>
      ) : (
        <ul className="max-h-[28rem] space-y-3 overflow-y-auto text-left">
          {wishes.map((wish) => (
            <li
              key={`${wish.guestName}-${wish.createdAt}`}
              className="rounded-2xl border border-(--inv-secondary)/30 px-5 py-4"
            >
              <p className="font-semibold">{wish.guestName}</p>
              <p className="whitespace-pre-line text-sm leading-relaxed">
                {wish.message}
              </p>
              <p className="mt-1 text-xs opacity-80">
                {formatShortDate(wish.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
