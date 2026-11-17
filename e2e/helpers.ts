import { expect, type Page } from "@playwright/test";

/**
 * Demo accounts of the old seed. The seed is empty now; specs that still use these wait to
 * be rewritten with their own data (see fixtures.ts).
 */
export const DEMO_ACCOUNTS = {
  admin: { email: "admin@contoh.local", password: "password123" },
  customer: { email: "customer@contoh.local", password: "password123" },
} as const;

export async function signIn(
  page: Page,
  account: { readonly email: string; readonly password: string },
) {
  await page.goto("/masuk");
  await page.getByRole("textbox", { name: "Email" }).fill(account.email);
  await page
    .getByLabel("Password")
    .filter({ visible: true })
    .fill(account.password);
  await page.getByRole("button", { name: "Masuk" }).click();
  // Admins land on the admin overview; customers on their account page.
  await expect(page).toHaveURL(/(\/dashboard|\/admin|\/akun|\/)$/);
}

/**
 * Themes may open with a "Buka Undangan" screen (rendered on the server, so it is
 * already there when the page loads); this dismisses it when present.
 */
export async function openInvitation(page: Page) {
  // The page may still be streaming: React first puts the invitation in a hidden container
  // and moves it into place later. Wait until it is visible (it renders together with its
  // opening screen) before deciding whether there is a screen to dismiss.
  await page.locator("#invitation-content").waitFor({ state: "visible" });
  const open = page.getByRole("button", { name: "Buka Undangan" });
  if ((await open.count()) > 0) {
    await open.click();
    await expect(open).toHaveCount(0);
  }
}

export function uniqueSuffix(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Saved: a bubble at the bottom of the screen (errors stay in the dialog). */
export function savedToast(page: Page, message: string) {
  return page.getByRole("status").filter({ hasText: message });
}

export async function addGuest(
  page: Page,
  invitationId: string,
  name: string,
  phoneNumber?: string,
) {
  await page.goto(`/dashboard/undangan/${invitationId}/tamu`);
  await page.getByRole("button", { name: "Tambah tamu", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Tambah Tamu" });
  await dialog.getByLabel("Nama lengkap *").fill(name);
  if (phoneNumber) await dialog.getByLabel("No. WhatsApp").fill(phoneNumber);
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(savedToast(page, "Tamu tersimpan.")).toBeVisible();
  await dialog.getByRole("button", { name: "Tutup" }).click();
}

/** Adds a guest with a number, then records an "attending" answer for reminders. */
export async function addAttendingGuest(
  page: Page,
  invitationId: string,
  name: string,
  phoneNumber?: string,
) {
  await page.goto(`/dashboard/undangan/${invitationId}/tamu`);
  await page.getByRole("button", { name: "Tambah tamu", exact: true }).click();
  const add = page.getByRole("dialog", { name: "Tambah Tamu" });
  await add.getByLabel("Nama lengkap *").fill(name);
  if (phoneNumber) await add.getByLabel("No. WhatsApp").fill(phoneNumber);
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(savedToast(page, "Tamu tersimpan.")).toBeVisible();
  await add.getByRole("button", { name: "Tutup" }).click();

  await page.goto(
    `/dashboard/undangan/${invitationId}/tamu?cari=${encodeURIComponent(name)}`,
  );
  const row = page.getByRole("listitem").filter({ hasText: name });
  await row.getByRole("button", { name, exact: true }).click();
  const detail = page.getByRole("dialog", { name: "Detail Tamu" });
  await detail.getByRole("tab", { name: "RSVP" }).click();
  await detail.getByText("Datang", { exact: true }).click();
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(savedToast(page, "RSVP tersimpan.")).toBeVisible();
  await detail.getByRole("button", { name: "Tutup" }).click();
}

/** The message behind a guest's "Buka WhatsApp" button on the team's "Kirim undangan" page. */
export async function sentMessage(
  page: Page,
  invitationId: string,
  name: string,
): Promise<string> {
  await page.goto(
    `/dashboard/undangan/${invitationId}/bagikan?cari=${encodeURIComponent(name)}`,
  );
  const row = page.getByRole("listitem").filter({ hasText: name });
  const href = await row
    .getByRole("link", { name: /^Buka WhatsApp/ })
    .getAttribute("href");
  expect(href).toMatch(/^https:\/\/api\.whatsapp\.com\/send\?/);
  return new URL(href ?? "").searchParams.get("text") ?? "";
}

/**
 * The invitation link in a message, as a path: messages carry the configured site URL,
 * which need not be the server under test.
 */
export function linkIn(message: string): string {
  const link = message.match(/https?:\/\/\S+\/u\/\S+/)?.[0];
  if (!link) throw new Error(`No invitation link in: ${message}`);
  const url = new URL(link);
  return `${url.pathname}${url.search}`;
}
