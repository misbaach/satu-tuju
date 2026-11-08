import type { BlockProps } from "@/domain/invitation/block-schemas";
import { Section, SectionTitle } from "../section";
import { CountdownTimer } from "./countdown-timer";

export function CountdownBlock({
  props,
}: {
  readonly props: BlockProps<"countdown">;
}) {
  return (
    <Section>
      <SectionTitle>{props.title}</SectionTitle>
      <CountdownTimer target={props.target} />
    </Section>
  );
}
