import { type BlockType, isBlockType } from "@/domain/invitation/block-schemas";
import { type EditorFieldMap, parseEditorFields } from "./editor-fields";
import { type EditorEntitlements, isComponentAllowed } from "./entitlements";
import { variantKey } from "./variants";

export interface LibraryComponentRecord {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly defaultProps: unknown;
  readonly propsSchema: unknown;
  readonly isAdvancedMedia: boolean;
  readonly availableToCustomers: boolean;
}

export interface LibraryComponent {
  /** Unique editor key: the code for the first row, a variant key for later rows. */
  readonly key: string;
  /** Renderer code stored in layouts. */
  readonly type: BlockType;
  readonly label: string;
  readonly defaultProps: Readonly<Record<string, unknown>>;
  readonly fields: EditorFieldMap;
}

export type LibraryIssue = {
  readonly code: string;
  readonly reason: "unknown_code" | "invalid_props_schema";
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Why a component row cannot be used by the editor, or null when it can. */
export function libraryComponentIssue(
  record: Pick<LibraryComponentRecord, "code" | "propsSchema">,
): LibraryIssue["reason"] | null {
  if (!isBlockType(record.code)) {
    return "unknown_code";
  }
  return parseEditorFields(record.propsSchema) ? null : "invalid_props_schema";
}

function isVisible(
  record: LibraryComponentRecord & { code: BlockType },
  entitlements: EditorEntitlements,
): boolean {
  return (
    (record.availableToCustomers || entitlements.includeAdminOnlyComponents) &&
    (!record.isAdvancedMedia || entitlements.advancedMedia) &&
    isComponentAllowed(record.code, entitlements)
  );
}

/**
 * Turns database rows into the components the editor offers. Rows whose `code` has no
 * renderer, or whose field definitions are malformed, are reported and left out rather
 * than breaking the editor. Rows arrive in display order; the first row of a code is its
 * primary entry (used for existing blocks), later rows are insertable variants.
 */
export function buildComponentLibrary(
  records: readonly LibraryComponentRecord[],
  entitlements: EditorEntitlements,
): { components: LibraryComponent[]; issues: LibraryIssue[] } {
  const components: LibraryComponent[] = [];
  const issues: LibraryIssue[] = [];
  const primaryCodes = new Set<string>();

  for (const record of records) {
    if (!isBlockType(record.code)) {
      issues.push({ code: record.code, reason: "unknown_code" });
      continue;
    }
    const fields = parseEditorFields(record.propsSchema);
    if (!fields) {
      issues.push({ code: record.code, reason: "invalid_props_schema" });
      continue;
    }
    if (!isVisible({ ...record, code: record.code }, entitlements)) {
      continue;
    }
    const isPrimary = !primaryCodes.has(record.code);
    primaryCodes.add(record.code);
    components.push({
      key: isPrimary ? record.code : variantKey(record.code, record.id),
      type: record.code,
      label: record.name,
      defaultProps: isRecord(record.defaultProps) ? record.defaultProps : {},
      fields,
    });
  }
  return { components, issues };
}
