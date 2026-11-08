import type { ProfileRepository } from "@/application/account/profile-repository";
import type { Profile } from "@/domain/account/profile";
import type { Database } from "./database.types";
import type { AppSupabaseClient } from "./server-client";

type ProfileRow = Pick<
  Database["public"]["Tables"]["profiles"]["Row"],
  "id" | "email" | "full_name" | "role"
>;

const PROFILE_COLUMNS = "id, email, full_name, role";

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
  };
}

export class SupabaseProfileRepository implements ProfileRepository {
  constructor(private readonly supabase: AppSupabaseClient) {}

  async findById(id: string): Promise<Profile | null> {
    return this.findOne("id", id);
  }

  /** Supabase Auth stores emails in lower case, so an exact match is enough. */
  async findByEmail(email: string): Promise<Profile | null> {
    return this.findOne("email", email.toLowerCase());
  }

  private async findOne(
    column: "id" | "email",
    value: string,
  ): Promise<Profile | null> {
    const { data, error } = await this.supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq(column, value)
      .maybeSingle();
    if (error) {
      throw new Error(`Gagal memuat profil (${column}): ${error.message}`, {
        cause: error,
      });
    }
    return data ? toProfile(data) : null;
  }
}
