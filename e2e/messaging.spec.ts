import { expect, test } from "@playwright/test";
import { createWorld, type World } from "./fixtures";
import { addAttendingGuest, signIn, uniqueSuffix } from "./helpers";

// Templates and the reminder schedule are Pro features. Each run makes its own
// invitations (fixtures.ts) and removes them afterwards.
let world: World;

test.beforeAll(async () => {
  world = await createWorld();
});

test.afterAll(async () => {
  await world?.cleanup();
});

function guestList(): string {
  return `/dashboard/undangan/${world.invitations.pro.id}/tamu`;
}

test.beforeEach(async ({ page }) => {
  await signIn(page, world.admin);
});

test("Template WhatsApp: write a reminder with variables and a live preview", async ({
  page,
}) => {
  const title = `Pengingat ${uniqueSuffix()}`;
  await page.goto(guestList());
  // Step 4 "Kirim & pengingat", tab "Template pesan".
  await page.getByRole("link", { name: "4. Kirim & pengingat" }).click();
  await page.getByRole("link", { name: "Template pesan" }).click();
  await expect(page).toHaveURL(/\/tamu\/template$/);

  await page.getByRole("button", { name: "Tambah template" }).click();
  const dialog = page.getByRole("dialog", { name: "WhatsApp Template" });
  const save = dialog.getByRole("button", { name: "Simpan", exact: true });
  await dialog.getByText("Reminder", { exact: true }).click();
  await dialog.getByLabel("Judul *").fill(title);
  const body = dialog.getByLabel("Konten *");
  await body.fill("Halo {{nama}}, {{kode}}");
  await expect(
    dialog.getByText("Variabel tidak dikenal: {{kode}}."),
  ).toBeVisible();
  await expect(save).toBeDisabled();

  await body.fill(
    "Halo {{nama}}, sampai jumpa di {{lokasi}}.\n{{link_undangan}}",
  );
  await expect(
    dialog.getByText("Halo Nama Tamu, sampai jumpa di Gedung Uji."),
  ).toBeVisible();
  await save.click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(title, { exact: true })).toBeVisible();
});

test("Atur Jadwal: schedule reminders for everyone coming, mark one sent, reset", async ({
  page,
}) => {
  // This test owns its prerequisite: a guest who answered "Hadir".
  const name = `Hadir ${uniqueSuffix()}`;
  await addAttendingGuest(page, world.invitations.pro.id, name, "081311112222");
  await page.goto(guestList());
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
  await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(dialog).toHaveCount(0);

  // The wedding is in 3 days, so "H-4" was due yesterday.
  const row = page.getByRole("row").filter({ hasText: name });
  await expect(row).toContainText("H-4");
  await expect(row).toContainText("Reminder Formal");
  await expect(row).toContainText("Jatuh tempo");
  const href =
    (await row.getByRole("link", { name: "Buka WA" }).getAttribute("href")) ??
    "";
  expect(new URL(href).searchParams.get("phone")).toBe("6281311112222");
  expect(new URL(href).searchParams.get("text")).toContain(name);

  await row.getByRole("button", { name: "Tandai terkirim" }).click();
  await expect(row).toContainText("Terkirim");

  page.once("dialog", (confirm) => void confirm.accept());
  await page.getByRole("checkbox", { name: "Pilih semua tamu" }).check();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByText(/jadwal dihapus\./)).toBeVisible();
  await expect(row).toContainText("Belum dijadwal");
});
