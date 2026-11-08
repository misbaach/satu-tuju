/** Mirrors the `library_item_kind` enum in the database. */
export type LibraryKind = "component" | "theme";

export interface LibraryItemFields {
  readonly code: string;
  readonly name: string;
  readonly defaultProps: unknown;
  readonly propsSchema: unknown;
  /** Themes only; null for components (enforced by a database check). */
  readonly layoutTemplate: unknown;
  readonly isAdvancedMedia: boolean;
  readonly availableToCustomers: boolean;
  readonly sortOrder: number;
  readonly isActive: boolean;
  readonly schemaVersion: number;
}

export interface LibraryItemRecord extends LibraryItemFields {
  readonly id: string;
  readonly kind: LibraryKind;
  readonly updatedAt: string;
}

export interface LibraryAdminRepository {
  /** All rows of a kind, including inactive and admin-only ones. */
  list(kind: LibraryKind): Promise<readonly LibraryItemRecord[]>;
  findById(id: string): Promise<LibraryItemRecord | null>;
  /** "code_taken" when a theme with this code already exists. */
  insert(
    kind: LibraryKind,
    fields: LibraryItemFields,
  ): Promise<{ readonly id: string } | "code_taken">;
  update(
    id: string,
    fields: LibraryItemFields,
  ): Promise<"updated" | "code_taken">;
  /** Themes only; invitations made from it keep their own copy of the layout. */
  deleteTheme(id: string): Promise<boolean>;
}
