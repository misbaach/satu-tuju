import type { Data } from "@puckeditor/core";
import type { LibraryComponent } from "@/domain/editor/library";

/**
 * Fills each component's missing props with the library defaults. Puck only applies
 * defaults to newly inserted components, so older drafts would show empty fields while the
 * preview (which applies schema defaults) shows text.
 */
export function withDefaultProps(
  data: Data,
  components: readonly LibraryComponent[],
): Data {
  const defaults = new Map<string, Readonly<Record<string, unknown>>>(
    // Keyed by editor key: stored blocks use the plain code, i.e. the primary row.
    components.map((component) => [component.key, component.defaultProps]),
  );
  return {
    ...data,
    content: data.content.map((item) => ({
      ...item,
      props: { ...defaults.get(item.type), ...item.props },
    })),
  };
}
