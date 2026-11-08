/**
 * Component variants: several library rows may share one renderer `code` (e.g. two cover
 * styles with different defaults). The editor needs a unique key per row, so later rows are
 * keyed "<code>~<row id>". Stored layouts always use the plain code, so the renderer and the
 * guest page never see variant keys.
 */
const VARIANT_SEPARATOR = "~";

export function variantKey(code: string, rowId: string): string {
  return `${code}${VARIANT_SEPARATOR}${rowId}`;
}

export function rendererCode(key: string): string {
  return key.split(VARIANT_SEPARATOR, 1)[0] ?? key;
}

/** Rewrites variant keys in a layout back to renderer codes before it is stored. */
export function normalizeVariantTypes(layout: unknown): unknown {
  if (
    typeof layout !== "object" ||
    layout === null ||
    !("content" in layout) ||
    !Array.isArray(layout.content)
  ) {
    return layout;
  }
  return {
    ...layout,
    content: layout.content.map((item: unknown) =>
      typeof item === "object" &&
      item !== null &&
      "type" in item &&
      typeof item.type === "string"
        ? { ...item, type: rendererCode(item.type) }
        : item,
    ),
  };
}
