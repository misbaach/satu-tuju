import type { BlockProps } from "@/domain/invitation/block-schemas";
import { GalleryLightbox } from "../gallery-lightbox";
import type { RenderContext } from "../render-context";
import { Section, SectionTitle } from "../section";

export function GalleryBlock({
  props,
  context,
}: {
  readonly props: BlockProps<"gallery">;
  readonly context: RenderContext;
}) {
  return (
    <Section className="space-y-4">
      <SectionTitle>{props.title}</SectionTitle>
      {props.intro ? (
        <p className="mx-auto max-w-md text-sm whitespace-pre-line">
          {props.intro}
        </p>
      ) : null}
      <GalleryLightbox
        photos={props.photos.map(({ photo }) => photo)}
        assetBaseUrl={context.assetBaseUrl}
      />
    </Section>
  );
}
