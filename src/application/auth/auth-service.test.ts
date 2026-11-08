import { describe, expect, it, vi } from "vitest";
import type { ProfileRepository } from "@/application/account/profile-repository";
import type { Profile } from "@/domain/account/profile";
import type { AuthGateway } from "./auth-gateway";
import { AuthService } from "./auth-service";

const CALLBACK_URL = "https://undangan.test/auth/callback";
const PASSWORD_RESET_URL =
  "https://undangan.test/auth/callback?next=/masuk/reset-password";

const profile: Profile = {
  id: "user-1",
  email: "andi@example.com",
  fullName: "Andi",
  role: "customer",
};

function createGateway(overrides: Partial<AuthGateway> = {}): AuthGateway {
  return {
    signUpWithPassword: vi.fn(async () => ({
      ok: true as const,
      value: { needsEmailConfirmation: false },
    })),
    signInWithPassword: vi.fn(async () => ({
      ok: true as const,
      value: undefined,
    })),
    requestPasswordReset: vi.fn(async () => ({
      ok: true as const,
      value: undefined,
    })),
    updatePassword: vi.fn(async () => ({
      ok: true as const,
      value: undefined,
    })),
    getGoogleSignInUrl: vi.fn(async () => ({
      ok: true as const,
      value: "https://accounts.google.com/o/oauth2",
    })),
    exchangeCodeForSession: vi.fn(async () => ({
      ok: true as const,
      value: undefined,
    })),
    signOut: vi.fn(async () => ({ ok: true as const, value: undefined })),
    getCurrentIdentity: vi.fn(async () => ({
      id: profile.id,
      email: profile.email,
      fullName: profile.fullName,
      role: null,
    })),
    ...overrides,
  };
}

function createService(gateway: AuthGateway) {
  const profiles: ProfileRepository = {
    findById: vi.fn(async (id: string) => (id === profile.id ? profile : null)),
    findByEmail: vi.fn(async () => null),
  };
  return new AuthService(gateway, profiles, {
    callback: CALLBACK_URL,
    passwordReset: PASSWORD_RESET_URL,
  });
}

describe("AuthService.signIn", () => {
  it("rejects invalid input without calling the provider", async () => {
    const gateway = createGateway();
    const outcome = await createService(gateway).signIn({
      email: "bukan-email",
      password: "",
    });

    expect(outcome).toEqual({
      kind: "invalid",
      fieldErrors: {
        email: "Format email tidak valid.",
        password: "Password wajib diisi.",
      },
    });
    expect(gateway.signInWithPassword).not.toHaveBeenCalled();
  });

  it("normalises the email before signing in", async () => {
    const gateway = createGateway();
    const outcome = await createService(gateway).signIn({
      email: "  Andi@Example.COM ",
      password: "rahasia123",
    });

    expect(outcome).toEqual({ kind: "signed_in" });
    expect(gateway.signInWithPassword).toHaveBeenCalledWith(
      "andi@example.com",
      "rahasia123",
    );
  });

  it("passes provider errors through", async () => {
    const gateway = createGateway({
      signInWithPassword: async () => ({
        ok: false,
        error: "invalid_credentials",
      }),
    });
    const outcome = await createService(gateway).signIn({
      email: "andi@example.com",
      password: "salah",
    });

    expect(outcome).toEqual({ kind: "failed", error: "invalid_credentials" });
  });
});

describe("AuthService.signUp", () => {
  const validInput = {
    fullName: " Andi Wijaya ",
    email: "andi@example.com",
    password: "rahasia123",
  };

  it("rejects a password shorter than the minimum", async () => {
    const gateway = createGateway();
    const outcome = await createService(gateway).signUp({
      ...validInput,
      password: "pendek",
    });

    expect(outcome).toEqual({
      kind: "invalid",
      fieldErrors: { password: "Password minimal 8 karakter." },
    });
    expect(gateway.signUpWithPassword).not.toHaveBeenCalled();
  });

  it("sends trimmed credentials and the callback URL", async () => {
    const gateway = createGateway();
    const outcome = await createService(gateway).signUp(validInput);

    expect(outcome).toEqual({ kind: "signed_in" });
    expect(gateway.signUpWithPassword).toHaveBeenCalledWith(
      { ...validInput, fullName: "Andi Wijaya" },
      CALLBACK_URL,
    );
  });

  it("asks the user to confirm their email when the provider requires it", async () => {
    const gateway = createGateway({
      signUpWithPassword: async () => ({
        ok: true,
        value: { needsEmailConfirmation: true },
      }),
    });

    expect(await createService(gateway).signUp(validInput)).toEqual({
      kind: "confirmation_required",
    });
  });
});

describe("AuthService.getCurrentProfile", () => {
  it("returns the signed-in user's profile", async () => {
    expect(await createService(createGateway()).getCurrentProfile()).toEqual(
      profile,
    );
  });

  it("returns null when nobody is signed in", async () => {
    const gateway = createGateway({ getCurrentIdentity: async () => null });
    expect(await createService(gateway).getCurrentProfile()).toBeNull();
  });
});

describe("AuthService.getCurrentProfile with a role claim", () => {
  it("builds the profile from the token without querying the database", async () => {
    const findById = vi.fn(async () => null);
    const service = new AuthService(
      createGateway({
        getCurrentIdentity: async () => ({
          id: "admin-1",
          email: "admin@contoh.local",
          fullName: "Admin",
          role: "admin",
        }),
      }),
      { findById, findByEmail: async () => null },
      { callback: CALLBACK_URL, passwordReset: PASSWORD_RESET_URL },
    );

    expect(await service.getCurrentProfile()).toEqual({
      id: "admin-1",
      email: "admin@contoh.local",
      fullName: "Admin",
      role: "admin",
    });
    expect(findById).not.toHaveBeenCalled();
  });
});
describe("AuthService.requestPasswordReset", () => {
  it("rejects an invalid email without calling the provider", async () => {
    const gateway = createGateway();
    const outcome = await createService(gateway).requestPasswordReset({
      email: "bukan-email",
    });
    expect(outcome.kind).toBe("invalid");
    expect(gateway.requestPasswordReset).not.toHaveBeenCalled();
  });

  it("uses the password-reset redirect URL", async () => {
    const gateway = createGateway();
    const outcome = await createService(gateway).requestPasswordReset({
      email: "andi@example.com",
    });
    expect(outcome).toEqual({ kind: "sent" });
    expect(gateway.requestPasswordReset).toHaveBeenCalledWith(
      "andi@example.com",
      PASSWORD_RESET_URL,
    );
  });

  it("passes a rate-limit failure through", async () => {
    const gateway = createGateway({
      requestPasswordReset: vi.fn(async () => ({
        ok: false as const,
        error: "rate_limited" as const,
      })),
    });
    const outcome = await createService(gateway).requestPasswordReset({
      email: "andi@example.com",
    });
    expect(outcome).toEqual({ kind: "failed", error: "rate_limited" });
  });
});

describe("AuthService.updatePassword", () => {
  it("rejects a short password", async () => {
    const gateway = createGateway();
    const outcome = await createService(gateway).updatePassword({
      password: "pendek",
    });
    expect(outcome.kind).toBe("invalid");
    expect(gateway.updatePassword).not.toHaveBeenCalled();
  });

  it("sets the new password through the gateway", async () => {
    const gateway = createGateway();
    const outcome = await createService(gateway).updatePassword({
      password: "password-baru-123",
    });
    expect(outcome).toEqual({ kind: "updated" });
    expect(gateway.updatePassword).toHaveBeenCalledWith("password-baru-123");
  });
});
