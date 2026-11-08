import type {
  LibraryAdminRepository,
  LibraryItemFields,
  LibraryItemRecord,
  LibraryKind,
} from "@/application/library/library-admin-ports";
import type { Database, Json } from "./database.types";
import { failure } from "./failure";
import type { AppSupabaseClient } from "./server-client";

const UNIQUE_VIOLATION = "23505";
const LIBRARY_COLUMNS =
  "id, kind, code, name, default_props, props_schema, layout_template, is_advanced_media, available_to_customers, sort_order, is_active, schema_version, updated_at";

type LibraryRow = Pick<
  Database["public"]["Tables"]["library_items"]["Row"],
  | "id"
  | "kind"
  | "code"
  | "name"
  | "default_props"
  | "props_schema"
  | "layout_template"
  | "is_advanced_media"
  | "available_to_customers"
  | "sort_order"
  | "is_active"
  | "schema_version"
  | "updated_at"
>;

function toRecord(row: LibraryRow): LibraryItemRecord {
  return {
    id: row.id,
    kind: row.kind,
    code: row.code,
    name: row.name,
    defaultProps: row.default_props,
    propsSchema: row.props_schema,
    layoutTemplate: row.layout_template,
    isAdvancedMedia: row.is_advanced_media,
    availableToCustomers: row.available_to_customers,
    sortOrder: row.sort_order,
    isActive: row.is_active,
    schemaVersion: row.schema_version,
    updatedAt: row.updated_at,
  };
}

/** JSON columns hold data the application layer already validated. */
function toRow(fields: LibraryItemFields) {
  return {
    code: fields.code,
    name: fields.name,
    default_props: fields.defaultProps as NonNullable<Json>,
    props_schema: fields.propsSchema as NonNullable<Json>,
    layout_template: (fields.layoutTemplate ?? null) as Json | null,
    is_advanced_media: fields.isAdvancedMedia,
    available_to_customers: fields.availableToCustomers,
    sort_order: fields.sortOrder,
    is_active: fields.isActive,
    schema_version: fields.schemaVersion,
  };
}

export class SupabaseLibraryAdminRepository implements LibraryAdminRepository {
  constructor(private readonly supabase: AppSupabaseClient) {}

  async list(kind: LibraryKind): Promise<readonly LibraryItemRecord[]> {
    const { data, error } = await this.supabase
      .from("library_items")
      .select(LIBRARY_COLUMNS)
      .eq("kind", kind)
      .order("sort_order")
      .order("created_at");
    if (error) {
      throw failure("memuat perpustakaan", error.message, error);
    }
    return data.map(toRecord);
  }

  async findById(id: string): Promise<LibraryItemRecord | null> {
    const { data, error } = await this.supabase
      .from("library_items")
      .select(LIBRARY_COLUMNS)
      .eq("id", id)
      .maybeSingle();
    if (error) {
      throw failure(`memuat item perpustakaan ${id}`, error.message, error);
    }
    return data ? toRecord(data) : null;
  }

  async insert(
    kind: LibraryKind,
    fields: LibraryItemFields,
  ): Promise<{ readonly id: string } | "code_taken"> {
    const { data: auth } = await this.supabase.auth.getClaims();
    const { data, error } = await this.supabase
      .from("library_items")
      .insert({ ...toRow(fields), kind, created_by: auth?.claims.sub ?? null })
      .select("id")
      .single();
    if (error?.code === UNIQUE_VIOLATION) {
      return "code_taken";
    }
    if (error) {
      throw failure("menambah item perpustakaan", error.message, error);
    }
    return { id: data.id };
  }

  async update(
    id: string,
    fields: LibraryItemFields,
  ): Promise<"updated" | "code_taken"> {
    const { error } = await this.supabase
      .from("library_items")
      .update(toRow(fields))
      .eq("id", id);
    if (error?.code === UNIQUE_VIOLATION) {
      return "code_taken";
    }
    if (error) {
      throw failure("mengubah item perpustakaan", error.message, error);
    }
    return "updated";
  }

  async deleteTheme(id: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from("library_items")
      .delete()
      .eq("id", id)
      .eq("kind", "theme")
      .select("id");
    if (error) {
      throw failure("menghapus tema", error.message, error);
    }
    return data.length > 0;
  }
}
