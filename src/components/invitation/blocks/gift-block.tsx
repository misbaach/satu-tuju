import type { BlockProps } from "@/domain/invitation/block-schemas";
import { CopyButton } from "../copy-button";
import { Section, SectionTitle } from "../section";

const CARD =
  "space-y-1 rounded-2xl border border-(--inv-secondary)/40 px-6 py-5";

/** "Amplop Digital": bank / e-wallet accounts with a copy button, and a gift address. */
export function GiftBlock({ props }: { readonly props: BlockProps<"gift"> }) {
  return (
    <Section className="space-y-4">
      <SectionTitle>{props.title}</SectionTitle>
      {props.intro ? (
        <p className="whitespace-pre-line leading-relaxed">{props.intro}</p>
      ) : null}
      {props.accounts.map((account) => (
        <div
          key={`${account.bank}-${account.number}`}
          data-part="gift-card"
          className={CARD}
        >
          <p className="text-sm uppercase tracking-[0.2em] text-(--inv-secondary)">
            {account.bank}
          </p>
          <p className="font-mono text-xl tracking-wider">{account.number}</p>
          <p className="text-sm">a.n. {account.holder}</p>
          <CopyButton
            value={account.number.replace(/[ -]/g, "")}
            label="Salin nomor"
          />
        </div>
      ))}
      {props.address ? (
        <div data-part="gift-card" className={CARD}>
          <h3 className="inv-heading text-xl text-(--inv-primary)">
            Kirim Kado
          </h3>
          {props.recipient ? (
            <p className="font-semibold">{props.recipient}</p>
          ) : null}
          <p className="whitespace-pre-line text-sm">{props.address}</p>
          <CopyButton
            value={[props.recipient, props.address].filter(Boolean).join("\n")}
            label="Salin alamat"
          />
        </div>
      ) : null}
    </Section>
  );
}
