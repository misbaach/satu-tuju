import type { BlockProps } from "@/domain/invitation/block-schemas";
import type { RenderContext } from "../render-context";
import { Section, SectionTitle } from "../section";
import { StorageImage } from "../storage-image";

export function StoryBlock({
  props,
  context,
}: {
  readonly props: BlockProps<"story">;
  readonly context: RenderContext;
}) {
  return (
    <Section>
      <SectionTitle>{props.title}</SectionTitle>
      <ol className="space-y-10">
        {props.chapters.map((chapter) => (
          <li key={chapter.title} className="space-y-3">
            {chapter.photo ? (
              <StorageImage
                image={chapter.photo}
                assetBaseUrl={context.assetBaseUrl}
                className="aspect-[4/3] w-full rounded-2xl object-cover"
              />
            ) : null}
            <h3 className="inv-heading text-xl text-(--inv-primary)">
              {chapter.title}
            </h3>
            <p className="whitespace-pre-line leading-relaxed">
              {chapter.body}
            </p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
