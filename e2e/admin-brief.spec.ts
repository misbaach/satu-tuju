import { expect, test } from "@playwright/test";
import { DEMO_ACCOUNTS, openInvitation, signIn, uniqueSuffix } from "./helpers";

const PREMIUM_ID = "d0000000-0000-0000-0000-000000000002";
const PREMIUM_ADMIN = `/admin/undangan/${PREMIUM_ID}`;

test.beforeEach(async ({ page }) => {
  await signIn(page, DEMO_ACCOUNTS.admin);
});

test("advanced customer data saves and the wish panel is available", async ({
  page,
}) => {
  await page.goto(PREMIUM_ADMIN);
  await expect(
    page.getByRole("heading", { name: "Ucapan pernikahan" }),
  ).toBeVisible();

  // The seed has no brief yet: fill the fields the brief requires.
  await page.getByLabel("Nama panggilan").nth(0).fill("Andi");
  await page.getByLabel("Nama panggilan").nth(1).fill("Ani");
  await page.getByLabel("Nama lengkap").nth(0).fill("Andi Pratama");
  await page.getByLabel("Nama lengkap").nth(1).fill("Ani Lestari");
  const firstEvent = page
    .locator("details")
    .filter({ hasText: "Acara 1" })
    .first();
  await firstEvent.getByLabel("Tanggal").fill("2026-12-12");
  await firstEvent.getByLabel("Jam mulai").fill("08:00");
  await firstEvent.getByLabel("Tempat").fill("Masjid Agung");
  const secondEvent = page
    .locator("details")
    .filter({ hasText: "Acara 2" })
    .first();
  await secondEvent.getByText("Acara 2").click();
  await secondEvent.getByRole("checkbox", { name: "Hapus acara ini" }).check();

  await page.getByText("Tampilan, galeri & ucapan", { exact: true }).click();
  const coverTitle = `Sampul ${uniqueSuffix()}`;
  await page.getByLabel("Judul sampul").fill(coverTitle);
  await page.getByRole("button", { name: "Simpan data customer" }).click();
  await expect(page.getByText("Data undangan tersimpan.")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Judul sampul")).toHaveValue(coverTitle);
});

test("an admin can delete a wish from the invitation page", async ({
  page,
}) => {
  const wish = `Ucapan uji ${uniqueSuffix()}`;
  await page.goto("/u/contoh-premium/DemoTamuToken000000002");
  await openInvitation(page);
  await page.getByRole("textbox", { name: "Tulis ucapan & doa" }).fill(wish);
  await page.getByRole("button", { name: "Kirim ucapan" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: wish }),
  ).toBeVisible();

  await page.goto(PREMIUM_ADMIN);
  const row = page.getByRole("listitem").filter({ hasText: wish });
  await row.getByRole("checkbox").check();
  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(page.getByText("1 ucapan dihapus.")).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: wish }),
  ).toHaveCount(0);
});
