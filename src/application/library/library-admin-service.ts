import {
  type FieldErrors,
  toFieldErrors,
} from "@/application/shared/validation";
import { assertAdmin, type Profile } from "@/domain/account/profile";
import { libraryComponentIssue } from "@/domain/editor/library";
import { normalizeVariantTypes } from "@/domain/editor/variants";
import { parseLayout } from "@/domain/invitation/layout";
import { isValidSlug, toSlug } from "@/domain/invitation/slug";
import type { Theme } from "@/domain/invitation/theme";
import { parseThemeLook } from "@/domain/invitation/theme-look";
import type {
  LibraryAdminRepository,
  LibraryItemFields,
  LibraryItemRecord,
  LibraryKind,
} from "./library-admin-ports";
import {
  type LibraryItemField,
  type LibraryItemForm,
  libraryItemInputSchema,
} from "./library-input";

export type LibraryItemProblem =
  | "unknown_code"
  | "invalid_props_schema"
  | "invalid_template";

export interface LibraryItemSummary {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly sortOrder: number;
  readonly isActive: boolean;
  readonly availableToCustomers: boolean;
  readonly problem: LibraryItemProblem | null;
  readonly updatedAt: string;
  /** Themes only: what the gallery thumbnail shows. */
  readonly preview: {
    readonly theme: Theme;
    readonly coverTitle: string;
  } | null;
}

function themePreview(
  record: LibraryItemRecord,
): LibraryItemSummary["preview"] {
  if (record.kind !== "theme") return null;
  const { theme, coverTitle } = parseThemeLook(
    record.layoutTemplate,
    record.name,
  );
  return { theme, coverTitle };
}

export type SaveLibraryItemOutcome =
  | {
      readonly kind: "saved";
      readonly id: string;
      /** True when an unknown component code forced the row inactive. */
      readonly deactivated: boolean;
    }
  | { readonly kind: "not_found" }
  | {
      readonly kind: "invalid";
      readonly fieldErrors: FieldErrors<LibraryItemField>;
    };

export type SaveAsThemeOutcome =
  | { readonly kind: "created"; readonly code: string }
  | { readonly kind: "rejected"; readonly message: string };

const CODE_TAKEN = "Kode tema ini sudah dipakai.";
const ACTION = "mengelola perpustakaan komponen";

function hasValidEnvelope(layout: unknown): boolean {
  return !parseLayout(layout).issues.some(
    (issue) => issue.kind === "invalid_layout",
  );
}

/** Why a row cannot be used by the editor or gallery, or null when it can. */
export function libraryItemProblem(
  record: LibraryItemRecord,
): LibraryItemProblem | null {
  if (record.kind === "theme") {
    return hasValidEnvelope(record.layoutTemplate) ? null : "invalid_template";
  }
  return libraryComponentIssue(record);
}

function invalid(
  field: LibraryItemField,
  message: string,
): SaveLibraryItemOutcome {
  return { kind: "invalid", fieldErrors: { [field]: message } };
}

/** Kind-specific checks either produce the row to store or the reason it was refused. */
type CheckedFields =
  | {
      readonly ok: true;
      readonly fields: Omit<LibraryItemFields, "schemaVersion">;
      readonly deactivated: boolean;
    }
  | { readonly ok: false; readonly outcome: SaveLibraryItemOutcome };

function refuse(field: LibraryItemField, message: string): CheckedFields {
  return { ok: false, outcome: invalid(field, message) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * "Kelola Perpustakaan Komponen": admins add, change, deactivate and reorder components and
 * themes as data, without a deploy. Rows the renderer cannot use are kept but never active.
 */
export class LibraryAdminService {
  constructor(private readonly library: LibraryAdminRepository) {}

  async list(
    actor: Profile,
    kind: LibraryKind,
  ): Promise<readonly LibraryItemSummary[]> {
    assertAdmin(actor, ACTION);
    const records = await this.library.list(kind);
    return records.map((record) => ({
      id: record.id,
      code: record.code,
      name: record.name,
      sortOrder: record.sortOrder,
      isActive: record.isActive,
      availableToCustomers: record.availableToCustomers,
      problem: libraryItemProblem(record),
      updatedAt: record.updatedAt,
      preview: themePreview(record),
    }));
  }

  /**
   * Removes a theme for good (e.g. a test or an abandoned draft). Invitations already made
   * from it are unaffected: they hold their own copy of the layout. Components are only
   * ever deactivated, because published layouts refer to them by code.
   */
  async deleteTheme(actor: Profile, id: string): Promise<boolean> {
    assertAdmin(actor, ACTION);
    return this.library.deleteTheme(id);
  }

  async get(actor: Profile, id: string): Promise<LibraryItemRecord | null> {
    assertAdmin(actor, ACTION);
    return this.library.findById(id);
  }

  /** Creates (id null) or updates a row of the given kind. */
  async save(
    actor: Profile,
    kind: LibraryKind,
    id: string | null,
    input: unknown,
  ): Promise<SaveLibraryItemOutcome> {
    assertAdmin(actor, ACTION);
    const existing = id ? await this.library.findById(id) : null;
    if (id && (!existing || existing.kind !== kind)) {
      return { kind: "not_found" };
    }
    const parsed = libraryItemInputSchema.safeParse(input);
    if (!parsed.success) {
      return { kind: "invalid", fieldErrors: toFieldErrors(parsed.error) };
    }
    const form = parsed.data;

    const checked =
      kind === "theme" ? themeFields(form) : componentFields(form);
    if (!checked.ok) {
      return checked.outcome;
    }
    const fields: LibraryItemFields = {
      ...checked.fields,
      schemaVersion: nextSchemaVersion(existing, checked.fields.propsSchema),
    };

    let savedId: string;
    if (existing) {
      if ((await this.library.update(existing.id, fields)) === "code_taken") {
        return invalid("code", CODE_TAKEN);
      }
      savedId = existing.id;
    } else {
      const inserted = await this.library.insert(kind, fields);
      if (inserted === "code_taken") {
        return invalid("code", CODE_TAKEN);
      }
      savedId = inserted.id;
    }
    return { kind: "saved", id: savedId, deactivated: checked.deactivated };
  }

  /** "Simpan layout sebagai template baru": turns an invitation layout into a theme. */
  async saveLayoutAsTheme(
    actor: Profile,
    name: string,
    layout: unknown,
  ): Promise<SaveAsThemeOutcome> {
    assertAdmin(actor, ACTION);
    const themeName = name.trim();
    const code = toSlug(themeName);
    if (!themeName || !isValidSlug(code)) {
      return {
        kind: "rejected",
        message: "Nama tema minimal 3 huruf atau angka.",
      };
    }
    const template = normalizeVariantTypes(layout);
    if (
      !hasValidEnvelope(template) ||
      parseLayout(template).blocks.length === 0
    ) {
      return { kind: "rejected", message: "Layout kosong atau tidak valid." };
    }
    const result = await this.library.insert("theme", {
      code,
      name: themeName,
      defaultProps: {},
      propsSchema: {},
      layoutTemplate: template,
      isAdvancedMedia: false,
      // New themes start hidden so they can be reviewed before customers see them.
      availableToCustomers: false,
      sortOrder: 999,
      isActive: true,
      schemaVersion: 1,
    });
    return result === "code_taken"
      ? { kind: "rejected", message: CODE_TAKEN }
      : { kind: "created", code };
  }
}

function componentFields(form: LibraryItemForm): CheckedFields {
  if (!isRecord(form.defaultProps)) {
    return refuse(
      "defaultProps",
      "Default props harus berupa objek JSON { … }.",
    );
  }
  const problem = libraryComponentIssue(form);
  if (problem === "invalid_props_schema") {
    return refuse(
      "propsSchema",
      'Skema properti tidak valid. Bentuknya { "fields": { "nama": { "type": "text", "label": "…" } } }.',
    );
  }
  const deactivated = problem === "unknown_code" && form.isActive;
  return {
    ok: true,
    fields: {
      code: form.code,
      name: form.name,
      defaultProps: form.defaultProps,
      propsSchema: form.propsSchema,
      layoutTemplate: null,
      isAdvancedMedia: form.isAdvancedMedia,
      availableToCustomers: form.availableToCustomers,
      sortOrder: form.sortOrder,
      isActive: problem === "unknown_code" ? false : form.isActive,
    },
    deactivated,
  };
}

function themeFields(form: LibraryItemForm): CheckedFields {
  if (!isValidSlug(form.code)) {
    return refuse(
      "code",
      "Kode tema dipakai di URL: minimal 3 karakter, huruf kecil, angka, dan tanda hubung.",
    );
  }
  const template = normalizeVariantTypes(form.layoutTemplate);
  if (!hasValidEnvelope(template)) {
    return refuse(
      "layoutTemplate",
      'Template tidak valid. Bentuknya { "root": { "props": { … } }, "content": [ … ] }.',
    );
  }
  return {
    ok: true,
    fields: {
      code: form.code,
      name: form.name,
      defaultProps: {},
      propsSchema: {},
      layoutTemplate: template,
      isAdvancedMedia: false,
      availableToCustomers: form.availableToCustomers,
      sortOrder: form.sortOrder,
      isActive: form.isActive,
    },
    deactivated: false,
  };
}

/** `versi` increases whenever the editable fields change (PRD: schema compatibility). */
function nextSchemaVersion(
  existing: LibraryItemRecord | null,
  propsSchema: unknown,
): number {
  if (!existing) {
    return 1;
  }
  return JSON.stringify(existing.propsSchema) === JSON.stringify(propsSchema)
    ? existing.schemaVersion
    : existing.schemaVersion + 1;
}
