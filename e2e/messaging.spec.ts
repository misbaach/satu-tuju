import { expect, test } from "@playwright/test";
import {
  addAttendingGuest,
  DEMO_ACCOUNTS,
  signIn,
  uniqueSuffix,
} from "./helpers";

// Premium demo invitation (supabase/seed.sql).
const PREMIUM_ID = "d0000000-0000-0000-0000-000000000002";
const GUESTS = `/dashboard/undangan/${PREMIUM_ID}/tamu`;

test.beforeEach(async ({ page }) => {
  await signIn(page, DEMO_ACCOUNTS.admin);
});

test("Template WhatsApp: write a reminder with variables and a live preview", async ({
  page,
}) => {
  const title = `Pengingat ${uniqueSuffix()}`;
  await page.goto(GUESTS);
  // Step 4 "Kirim & pengingat", tab "Template pesan".
  await page.getByRole("link", { name: "4. Kirim & pengingat" }).click();
  await page.getByRole("link", { name: "Template pesan" }).click();
  await expect(page).toHaveURL(/\/tamu\/template$/);

  await page.getByRole("button", { name: "Tambah template" }).click();
  const dialog = page.getByRole("dialog", { name: "WhatsApp Template" });
  await dialog.getByText("Reminder", { exact: true }).click();
  await dialog.getByLabel("Judul *").fill(title);
  const body = dialog.getByLabel("Konten *");
  await body.fill("Halo {{nama}}, {{kode}}");
  await expect(
    dialog.getByText("Variabel tidak dikenal: {{kode}}."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Simpan" })).toBeDisabled();

  await body.fill(
    "Halo {{nama}}, sampai jumpa di {{lokasi}}.\n{{link_undangan}}",
  );
  await expect(
    dialog.getByText("Halo Nama Tamu, sampai jumpa di"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(title, { exact: true })).toBeVisible();
});

test("Atur Jadwal: schedule reminders for everyone coming, send one, reset", async ({
  page,
  context,
}) => {
  // This test owns its prerequisite: a guest who answered "Hadir".
  await addAttendingGuest(page, PREMIUM_ID, `Hadir ${uniqueSuffix()}`);
  await page.goto(GUESTS);
  await page.getByRole("link", { name: "4. Kirim & pengingat" }).click();
  await page.getByRole("link", { name: "Reminder & terima kasih" }).click();
  await expect(page).toHaveURL(/\/tamu\/jadwal$/);

  await page.getByRole("button", { name: "Pengaturan" }).click();
  const dialog = page.getByRole("dialog", { name: "Pengaturan Reminder" });
  await dialog.getByRole("button", { name: "Tambah hari" }).click();
  await dialog.getByLabel("Pilih template").selectOption({
    label: "Reminder Formal",
  });
  await expect(dialog.getByText("Kami mengingatkan kembali")).toBeVisible();
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(dialog).toHaveCount(0);

  const row = page.getByRole("row").filter({ hasText: "H-4" }).first();
  await expect(row).toContainText("Reminder Formal");
  const name = (await row.getByRole("cell").nth(2).textContent()) ?? "";

  // "Kirim WA" opens WhatsApp in a new tab and records the reminder as sent.
  const whatsApp = context.waitForEvent("page");
  await row.getByRole("link", { name: "Kirim WA" }).click();
  await (await whatsApp).close();
  const sent = page.getByRole("row").filter({ hasText: name });
  await expect(sent).toContainText("Terkirim");

  page.once("dialog", (confirm) => void confirm.accept());
  await page.getByRole("checkbox", { name: "Pilih semua tamu" }).check();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByText(/jadwal dihapus\./)).toBeVisible();
  await expect(sent).toContainText("Belum dijadwal");
});
