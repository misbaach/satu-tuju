import { expect, test } from "@playwright/test";
import { DEMO_ACCOUNTS, signIn, uniqueSuffix } from "./helpers";

test("a prospective customer can register and lands in the account area", async ({
  page,
}) => {
  const password = "rahasia123";
  const email = `calon-${uniqueSuffix()}@example.com`;

  await page.goto("/daftar");
  await expect(
    page.getByRole("heading", { name: "Daftar akun" }),
  ).toBeVisible();
  await page.getByLabel("Nama lengkap").fill("Calon Customer");
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Ulangi password").fill(password);
  await page.getByRole("button", { name: "Daftar" }).click();

  await expect(page).toHaveURL(/\/akun$/);
  await expect(
    page.getByRole("heading", { name: "Pesanan saya" }),
  ).toBeVisible();
});

test("registration checks the repeated password", async ({ page }) => {
  await page.goto("/daftar");
  await page.getByLabel("Nama lengkap").fill("Calon Customer");
  await page
    .getByRole("textbox", { name: "Email" })
    .fill(`salah-${uniqueSuffix()}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill("rahasia123");
  await page.getByLabel("Ulangi password").fill("beda-password");
  await page.getByRole("button", { name: "Daftar" }).click();

  await expect(page.getByText("Konfirmasi password tidak sama.")).toBeVisible();
  await expect(page).toHaveURL(/\/daftar$/);
});

test("admin signs in to the console and can sign out", async ({ page }) => {
  await signIn(page, DEMO_ACCOUNTS.admin);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Ringkasan" })).toBeVisible();

  await page.getByRole("button", { name: "Keluar" }).first().click();
  await expect(page).toHaveURL(/\/masuk$/);
});

test("wrong password shows an error and keeps the email", async ({ page }) => {
  await page.goto("/masuk");
  await page
    .getByRole("textbox", { name: "Email" })
    .fill(DEMO_ACCOUNTS.admin.email);
  await page
    .getByLabel("Password")
    .filter({ visible: true })
    .fill("bukan-password-ini");
  await page.getByRole("button", { name: "Masuk" }).click();

  await expect(page.getByText("Email atau password salah.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveValue(
    DEMO_ACCOUNTS.admin.email,
  );
});

test("anonymous visitors are redirected away from the admin", async ({
  page,
}) => {
  await page.goto("/admin/pesanan");
  await expect(page).toHaveURL(/\/masuk\?lanjut=%2Fadmin%2Fpesanan$/);
});
