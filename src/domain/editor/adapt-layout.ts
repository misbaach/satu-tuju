import { type BlockType, isBlockType } from "@/domain/invitation/block-schemas";
import { type EditorEntitlements, isComponentAllowed } from "./entitlements";

type RawProps = Record<string, unknown>;
type RawItem = { type: unknown; props: unknown };

function isRecord(value: unknown): value is RawProps {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Removes every photo a component can hold (mirrors detectLayoutFeatures). */
function stripPhotos(type: string, props: RawProps): RawProps {
  if (type === "cover") {
    const { backgroundImage: _removed, ...rest } = props;
    return rest;
  }
  if (type === "couple" && Array.isArray(props.partners)) {
    return {
      ...props,
      partners: props.partners.map((partner: unknown) => {
        if (!isRecord(partner)) return partner;
        const { photo: _removed, ...rest } = partner;
        return rest;
      }),
    };
  }
  if (type === "story" && Array.isArray(props.chapters)) {
    return {
      ...props,
      chapters: props.chapters.map((chapter: unknown) => {
        if (!isRecord(chapter)) return chapter;
        const { photo: _removed, ...rest } = chapter;
        return rest;
      }),
    };
  }
  return props;
}

function isAllowedItem(
  item: RawItem,
  entitlements: EditorEntitlements,
): boolean {
  return (
    typeof item.type !== "string" ||
    !isBlockType(item.type) ||
    isComponentAllowed(item.type, entitlements)
  );
}

/**
 * Fits a stored (possibly incomplete) layout to what the package includes, so a theme with
 * a countdown or photos never leaves a Basic customer stuck: they could neither publish it
 * nor remove what they are not allowed to see. Works on raw data so half-filled components
 * survive; unknown component types are left for the renderer to skip.
 */
export function adaptLayoutToEntitlements(
  layout: unknown,
  entitlements: EditorEntitlements,
): unknown {
  if (!isRecord(layout) || !Array.isArray(layout.content)) {
    return layout;
  }
  const root =
    !entitlements.fullMotion &&
    isRecord(layout.root) &&
    isRecord(layout.root.props) &&
    layout.root.props.motion === "full"
      ? { ...layout.root, props: { ...layout.root.props, motion: "standard" } }
      : layout.root;
  const content = (layout.content as unknown[])
    .filter((item): item is RawItem => isRecord(item))
    .filter((item) => isAllowedItem(item, entitlements))
    .map((item) =>
      entitlements.photos ||
      typeof item.type !== "string" ||
      !isRecord(item.props)
        ? item
        : { ...item, props: stripPhotos(item.type, item.props) },
    );
  return { ...layout, ...(root === undefined ? {} : { root }), content };
}

/**
 * Component types the layout has but the package does not include, in layout order: what
 * adaptLayoutToEntitlements leaves out. The editor names them, so nothing disappears silently.
 */
export function excludedComponentTypes(
  layout: unknown,
  entitlements: EditorEntitlements,
): BlockType[] {
  if (!isRecord(layout) || !Array.isArray(layout.content)) return [];
  const excluded = new Set<BlockType>();
  for (const item of layout.content) {
    if (
      isRecord(item) &&
      typeof item.type === "string" &&
      isBlockType(item.type) &&
      !isComponentAllowed(item.type, entitlements)
    ) {
      excluded.add(item.type);
    }
  }
  return [...excluded];
}

/**
 * A theme picked for a Full Motion order starts with motion on; the team can still switch
 * it back to Standard in "Tampilan".
 */
export function startWithFullMotion(layout: unknown): unknown {
  if (!isRecord(layout)) return layout;
  const root = isRecord(layout.root) ? layout.root : {};
  const props = isRecord(root.props) ? root.props : {};
  return { ...layout, root: { ...root, props: { ...props, motion: "full" } } };
}
