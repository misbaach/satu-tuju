import { DomainError } from "@/domain/shared/domain-error";

/** Mirrors the `app_role` enum in the database. */
export const ROLES = ["customer", "admin"] as const;
export type Role = (typeof ROLES)[number];

export interface Profile {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly role: Role;
}

export function isAdmin(profile: Profile): boolean {
  return profile.role === "admin";
}

export class ForbiddenError extends DomainError {
  constructor(action: string) {
    super("FORBIDDEN", `Akun ini tidak berhak ${action}.`);
  }
}

export function assertAdmin(profile: Profile, action: string): void {
  if (!isAdmin(profile)) {
    throw new ForbiddenError(action);
  }
}
