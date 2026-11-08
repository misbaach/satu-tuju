import type { BlockProps } from "@/domain/invitation/block-schemas";
import { InstagramIcon } from "../icons";
import type { RenderContext } from "../render-context";
import { Section } from "../section";
import { StorageImage } from "../storage-image";

type Person = BlockProps<"couple">["partners"][number];

function PersonCard({
  person,
  assetBaseUrl,
  showPhoto,
}: {
  readonly person: Person;
  readonly assetBaseUrl: string;
  readonly showPhoto: boolean;
}) {
  return (
    <div data-part="person" className="space-y-2">
      {showPhoto && person.photo ? (
        <StorageImage
          image={person.photo}
          assetBaseUrl={assetBaseUrl}
          className="mx-auto mb-4 size-36 rounded-full border-4 border-(--inv-secondary)/40 object-cover"
        />
      ) : null}
      <h3 className="inv-accent text-5xl leading-tight text-(--inv-primary)">
        {person.name}
      </h3>
      {person.fullName ? (
        <p data-part="full-name" className="inv-heading text-2xl">
          {person.fullName}
        </p>
      ) : null}
      {person.parents && person.parentsShown === "show" ? (
        <p className="text-sm">{person.parents}</p>
      ) : null}
      {person.bio ? (
        <p className="mx-auto max-w-sm text-sm whitespace-pre-line opacity-80">
          {person.bio}
        </p>
      ) : null}
      {person.instagram ? (
        <a
          href={`https://instagram.com/${person.instagram}`}
          target="_blank"
          rel="noopener noreferrer"
          data-part="instagram"
          aria-label={`Instagram ${person.instagram}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-(--inv-primary)"
        >
          <InstagramIcon className="size-5" />
          <span>{person.instagram}</span>
        </a>
      ) : null}
    </div>
  );
}

export function CoupleBlock({
  props,
  context,
}: {
  readonly props: BlockProps<"couple">;
  readonly context: RenderContext;
}) {
  const [groom, bride] = props.partners;
  const [first, second] =
    props.order === "bride_first" ? [bride, groom] : [groom, bride];
  const showPhoto = props.photos === "show";
  return (
    <Section className="space-y-8">
      {props.title || props.intro ? (
        <div className="space-y-2">
          {props.title ? (
            <h2 className="inv-heading text-2xl text-(--inv-primary)">
              {props.title}
            </h2>
          ) : null}
          {props.intro ? (
            <p className="mx-auto max-w-md text-sm whitespace-pre-line">
              {props.intro}
            </p>
          ) : null}
        </div>
      ) : null}
      <PersonCard
        person={first}
        assetBaseUrl={context.assetBaseUrl}
        showPhoto={showPhoto}
      />
      <p
        aria-hidden="true"
        data-part="separator"
        className="inv-accent text-5xl text-(--inv-secondary)"
      >
        {props.separator}
      </p>
      <PersonCard
        person={second}
        assetBaseUrl={context.assetBaseUrl}
        showPhoto={showPhoto}
      />
    </Section>
  );
}
