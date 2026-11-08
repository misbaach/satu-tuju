import type { Profile } from "@/domain/account/profile";

export interface ProfileRepository {
  findById(id: string): Promise<Profile | null>;
  /** Admin lookup when recording an order (customers register first). */
  findByEmail(email: string): Promise<Profile | null>;
}
