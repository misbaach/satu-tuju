import type {
  AssetStorage,
  EditorInvitationRecord,
  EditorLibraryRepository,
  EditorThemeRecord,
  ImageUpload,
  InvitationEditorRepository,
} from "@/application/editor/editor-ports";
import { packageScope } from "@/domain/catalog/package-scope";
import type { LibraryComponentRecord } from "@/domain/editor/library";
import type { Database, Json } from "./database.types";
import { failure } from "./failure";
import type { AppSupabaseClient } from "./server-client";

const UNIQUE_VIOLATION = "23505";
const INVITATION_MEDIA_BUCKET = "invitation-media";
const IMAGE_EXTENSIONS: Readonly<Record<string, string>> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

// The package and add-ons decide what the editor allows; one round trip.
const EDITOR_SELECT = `
  id, slug, link_mode, owner_id, production_status, draft_layout, published_layout, published_at,
  theme_id,
  order:orders!invitations_order_owner_fkey (
    package:packages!orders_package_id_fkey (
      includes_full_editor, includes_photos, includes_countdown, includes_advanced_media,
      max_photos, includes_full_motion, feature_keys
    ),
    order_addons (type)
  )
`;

type InvitationUpdate = Pick<
  Database["public"]["Tables"]["invitations"]["Update"],
  "draft_layout" | "theme_id" | "published_layout" | "published_at" | "status"
>;

/** Layouts are validated by the domain (an object envelope) before they get here. */
function asJson(layout: unknown): NonNullable<Json> {
  return layout as NonNullable<Json>;
}

export class SupabaseInvitationEditorRepository
  implements InvitationEditorRepository
{
  constructor(private readonly supabase: AppSupabaseClient) {}

  async findForEditor(id: string): Promise<EditorInvitationRecord | null> {
    const { data, error } = await this.supabase
      .from("invitations")
      .select(EDITOR_SELECT)
      .eq("id", id)
      .maybeSingle();
    if (error) {
      throw failure(`memuat undangan ${id}`, error.message, error);
    }
    if (!data) {
      return null;
    }
    const { package: pkg, order_addons: addons } = data.order;
    return {
      id: data.id,
      slug: data.slug,
      linkMode: data.link_mode,
      ownerId: data.owner_id,
      status: data.production_status,
      draftLayout: data.draft_layout,
      publishedLayout: data.published_layout,
      publishedAt: data.published_at,
      themeId: data.theme_id,
      package: {
        includesFullEditor: pkg.includes_full_editor,
        includesPhotos: pkg.includes_photos,
        includesCountdown: pkg.includes_countdown,
        includesAdvancedMedia: pkg.includes_advanced_media,
        includesLoveStory: packageScope(pkg.feature_keys).loveStory,
        maxPhotos: pkg.max_photos,
        includesFullMotion: pkg.includes_full_motion,
        hasCustomizationAddon: addons.some(
          (addon) => addon.type === "customization",
        ),
      },
    };
  }

  async saveDraft(id: string, layout: unknown): Promise<void> {
    await this.update(id, { draft_layout: asJson(layout) }, "menyimpan draft");
  }

  async applyTheme(
    id: string,
    themeId: string,
    layout: unknown,
  ): Promise<void> {
    await this.update(
      id,
      { draft_layout: asJson(layout), theme_id: themeId },
      "memakai tema",
    );
  }

  async publish(id: string, layout: unknown): Promise<void> {
    await this.update(
      id,
      {
        draft_layout: asJson(layout),
        published_layout: asJson(layout),
        published_at: new Date().toISOString(),
        status: "active",
      },
      "mempublikasikan undangan",
    );
  }

  async updateSlug(id: string, slug: string): Promise<"updated" | "taken"> {
    const { error } = await this.supabase
      .from("invitations")
      .update({ slug })
      .eq("id", id);
    if (error?.code === UNIQUE_VIOLATION) {
      return "taken";
    }
    if (error) {
      throw failure("mengubah link undangan", error.message, error);
    }
    return "updated";
  }

  private async update(
    id: string,
    values: InvitationUpdate,
    action: string,
  ): Promise<void> {
    const { error } = await this.supabase
      .from("invitations")
      .update(values)
      .eq("id", id);
    if (error) {
      throw failure(action, error.message, error);
    }
  }
}

export class SupabaseEditorLibraryRepository
  implements EditorLibraryRepository
{
  constructor(private readonly supabase: AppSupabaseClient) {}

  async listComponents(): Promise<readonly LibraryComponentRecord[]> {
    // RLS hides admin-only rows from customers.
    const { data, error } = await this.supabase
      .from("library_items")
      .select(
        "id, code, name, default_props, props_schema, is_advanced_media, available_to_customers",
      )
      .eq("kind", "component")
      .eq("is_active", true)
      .order("sort_order");
    if (error) {
      throw failure("memuat komponen", error.message, error);
    }
    return data.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      defaultProps: row.default_props,
      propsSchema: row.props_schema,
      isAdvancedMedia: row.is_advanced_media,
      availableToCustomers: row.available_to_customers,
    }));
  }

  async listThemes(): Promise<readonly EditorThemeRecord[]> {
    const { data, error } = await this.supabase
      .from("library_items")
      .select("id, code, name, layout_template")
      .eq("kind", "theme")
      .eq("is_active", true)
      .order("sort_order");
    if (error) {
      throw failure("memuat tema", error.message, error);
    }
    return data.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      layoutTemplate: row.layout_template,
    }));
  }
}

export class SupabaseAssetStorage implements AssetStorage {
  constructor(private readonly supabase: AppSupabaseClient) {}

  async uploadInvitationImage(
    invitationId: string,
    image: ImageUpload,
  ): Promise<string> {
    // Random object name: the bucket is public, the name is what keeps it private.
    const extension = IMAGE_EXTENSIONS[image.contentType] ?? "bin";
    const objectName = `${invitationId}/${crypto.randomUUID()}.${extension}`;
    const { error } = await this.supabase.storage
      .from(INVITATION_MEDIA_BUCKET)
      .upload(objectName, image.bytes, {
        contentType: image.contentType,
        cacheControl: "31536000",
        upsert: false,
      });
    if (error) {
      throw failure("mengunggah gambar", error.message, error);
    }
    return `${INVITATION_MEDIA_BUCKET}/${objectName}`;
  }
}
