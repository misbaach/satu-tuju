import type { BlockProps } from "@/domain/invitation/block-schemas";
import { Section, SectionTitle } from "../section";

export function TextBlock({ props }: { readonly props: BlockProps<"text"> }) {
  const paragraphs = props.body.split(/\n{2,}/);
  const isQuote = props.variant === "quote";
  return (
    <Section align={props.align}>
      {props.title ? <SectionTitle>{props.title}</SectionTitle> : null}
      <div
        data-part={isQuote ? "quote" : undefined}
        className={
          isQuote
            ? "space-y-3 border-y border-(--inv-secondary)/40 py-6 inv-heading italic"
            : "space-y-3"
        }
      >
        {paragraphs.map((paragraph, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static content, never reordered at runtime
          <p key={index} className="whitespace-pre-line leading-relaxed">
            {paragraph}
          </p>
        ))}
      </div>
    </Section>
  );
}
