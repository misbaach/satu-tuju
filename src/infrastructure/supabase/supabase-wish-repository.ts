import type {
  WishAction,
  WishEntry,
  WishRepository,
} from "@/application/guest/wish-repository";
import { MAX_WISHES_LISTED } from "@/application/guest/wish-service";
import { failure } from "./failure";
import type { AppSupabaseClient } from "./server-client";

export class SupabaseWishRepository implements WishRepository {
  constructor(private readonly supabase: AppSupabaseClient) {}

  async list(invitationId: string): Promise<readonly WishEntry[]> {
    const { data, error } = await this.supabase
      .from("guest_wishes")
      .select("id, message, created_at, is_published, guests(name)")
      .eq("invitation_id", invitationId)
      .order("created_at", { ascending: false })
      .limit(MAX_WISHES_LISTED);
    if (error) {
      throw failure("memuat ucapan", error.message, error);
    }
    return data.map((row) => ({
      id: row.id,
      guestName: row.guests?.name ?? "Tamu",
      message: row.message,
      createdAt: row.created_at,
      published: row.is_published,
    }));
  }

  async isModerated(invitationId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from("invitations")
      .select("wishes_moderated")
      .eq("id", invitationId)
      .maybeSingle();
    if (error) {
      throw failure("memuat pengaturan ucapan", error.message, error);
    }
    return data?.wishes_moderated ?? false;
  }

  async setModerated(invitationId: string, moderated: boolean): Promise<void> {
    const { error } = await this.supabase
      .from("invitations")
      .update({ wishes_moderated: moderated })
      .eq("id", invitationId);
    if (error) {
      throw failure("menyimpan pengaturan ucapan", error.message, error);
    }
  }

  async apply(
    invitationId: string,
    action: WishAction,
    ids: readonly string[],
  ): Promise<number> {
    const table = this.supabase.from("guest_wishes");
    const request =
      action === "delete"
        ? table.delete()
        : table.update({ is_published: true });
    const { data, error } = await request
      .eq("invitation_id", invitationId)
      .in("id", [...ids])
      .select("id");
    if (error) {
      throw failure(
        action === "delete" ? "menghapus ucapan" : "menampilkan ucapan",
        error.message,
        error,
      );
    }
    return data.length;
  }
}
