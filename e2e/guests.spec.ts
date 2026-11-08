import { expect, type Page, test } from "@playwright/test";
import { DEMO_ACCOUNTS, signIn, uniqueSuffix } from "./helpers";

// Basic demo invitation owned by customer@contoh.local (supabase/seed.sql). The team
// keeps the guest list, so these tests use the admin account.
const GUEST_LIST_PATH =
  "/dashboard/undangan/d0000000-0000-0000-0000-000000000001/tamu";

/** Local number "08xx…" with random digits, so parallel runs never collide. */
function uniquePhone(): string {
  return `0812${Math.floor(10_000_000 + Math.random() * 89_999_999)}`;
}

function addDialog(page: Page) {
  return page.getByRole("dialog", { name: "Tambah Tamu" });
}

async function openAddDialog(page: Page) {
  await page.getByRole("button", { name: "Tambah", exact: true }).click();
  await expect(addDialog(page)).toBeVisible();
}

async function searchGuests(page: Page, text: string) {
  await page.getByRole("searchbox", { name: /Cari nama/ }).fill(text);
  await page.getByRole("button", { name: "Terapkan" }).click();
}

function rowOf(page: Page, text: string) {
  // Phones show one card per guest.
  return page.getByRole("listitem").filter({ hasText: text });
}

test.beforeEach(async ({ page }) => {
  await signIn(page, DEMO_ACCOUNTS.admin);
  await page.goto(GUEST_LIST_PATH);
});

test("add a guest with details, then edit, record the RSVP and delete", async ({
  page,
}) => {
  const suffix = uniqueSuffix();
  const phone = uniquePhone();
  await openAddDialog(page);
  const dialog = addDialog(page);
  await dialog.getByLabel("Nama lengkap *").fill(`Budi ${suffix}`);
  await dialog.getByLabel("Email").fill(`budi.${suffix}@contoh.id`);
  await dialog.getByLabel("No. WhatsApp").fill(phone);
  await dialog.getByLabel("Grup tamu").fill(`Teman ${suffix}`);
  await dialog.getByLabel("Deskripsi").fill("Teman kantor");
  await dialog.getByRole("radio", { name: "VIP", exact: true }).check();
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(dialog.getByText("Tamu tersimpan.")).toBeVisible();
  await dialog.getByRole("button", { name: "Tutup" }).click();

  // Earlier runs leave guests behind; searching keeps this one on the first page.
  await searchGuests(page, suffix);
  const row = rowOf(page, `Budi ${suffix}`);
  // Stored as 62…, shown in a readable format.
  await expect(row).toContainText(
    `+62 812-${phone.slice(4, 8)}-${phone.slice(8)}`,
  );
  await expect(row).toContainText(`Teman ${suffix}`);
  await expect(row).toContainText("VIP");

  await row
    .getByRole("button", { name: `Budi ${suffix}`, exact: true })
    .click();
  const detail = page.getByRole("dialog", { name: "Detail Tamu" });
  await detail.getByLabel("Nama lengkap *").fill(`Pak Budi ${suffix}`);
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(detail.getByText("Tamu tersimpan.")).toBeVisible();

  // The team records an answer given by phone.
  await detail.getByRole("tab", { name: "RSVP" }).click();
  await detail.getByText("Datang", { exact: true }).click();
  await detail.getByLabel("Jumlah tamu").fill("3");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(detail.getByText("RSVP tersimpan.")).toBeVisible();
  await detail.getByRole("button", { name: "Tutup" }).click();
  const renamed = rowOf(page, `Pak Budi ${suffix}`);
  await expect(renamed).toContainText("Hadir");

  await renamed
    .getByRole("button", { name: `Pak Budi ${suffix}`, exact: true })
    .click();
  page.once("dialog", (confirm) => void confirm.accept());
  await detail.getByRole("button", { name: "Hapus tamu" }).click();
  await expect(detail).toHaveCount(0);
  await expect(page.getByText(`Pak Budi ${suffix}`)).toHaveCount(0);
});

test("a phone number can only be used once per invitation", async ({
  page,
}) => {
  const suffix = uniqueSuffix();
  const phone = uniquePhone();
  await openAddDialog(page);
  const dialog = addDialog(page);
  await dialog.getByLabel("Nama lengkap *").fill(`Siti ${suffix}`);
  await dialog.getByLabel("No. WhatsApp").fill(phone);
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(dialog.getByText("Tamu tersimpan.")).toBeVisible();

  // The dialog stays open for the next guest.
  await dialog.getByLabel("Nama lengkap *").fill(`Bu Siti ${suffix}`);
  await dialog.getByLabel("No. WhatsApp").fill(`+62 ${phone.slice(1)}`);
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(
    dialog.getByText("Nomor HP ini sudah dipakai tamu lain di undangan ini."),
  ).toBeVisible();
});

test("import a spreadsheet: review first, then the valid rows are added", async ({
  page,
}) => {
  const suffix = uniqueSuffix();
  const csv = [
    "Nomor urut,Nama,Deskripsi,Kategori,Email,Whatsapp Number,Grup",
    `A1,Andi ${suffix},Teman kuliah,VVIP,andi.${suffix}@contoh.id,${uniquePhone()},Kuliah ${suffix}`,
    `A2,Rina ${suffix},,VIP,,${uniquePhone()},Kuliah ${suffix}`,
    `A3,Dodi ${suffix},,,,bukan-nomor,`,
  ].join("\n");

  await page
    .getByText("Lainnya", { exact: true })
    .filter({ visible: true })
    .click();
  await page.getByRole("button", { name: "Import", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Import Buku Tamu" });
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "tamu.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  await expect(
    dialog.getByText("2 tamu siap diimpor · 1 baris dilewati"),
  ).toBeVisible();
  await expect(dialog.getByText(/Baris 4: nomor HP tidak valid/)).toBeVisible();
  await page.getByRole("button", { name: "Proses tamu" }).click();
  await expect(dialog.getByText("2 tamu berhasil diimpor.")).toBeVisible();
  await page.getByRole("button", { name: "Selesai" }).click();

  await searchGuests(page, `Andi ${suffix}`);
  await expect(page.getByText("1 tamu ditemukan")).toBeVisible();
  const row = rowOf(page, `Andi ${suffix}`);
  await expect(row).toContainText("A1");
  await expect(row).toContainText("VVIP");
  await expect(row).toContainText(`Kuliah ${suffix}`);
});

test("groups: add one, add a guest in it, edit the ticked guests, delete the group", async ({
  page,
}) => {
  const suffix = uniqueSuffix();
  const group = `Keluarga ${suffix}`;
  await page.getByRole("link", { name: "Grup tamu" }).click();
  await expect(page).toHaveURL(/\/tamu\/grup$/);
  await page.getByRole("button", { name: "Tambah grup tamu" }).click();
  const groupDialog = page.getByRole("dialog", { name: "Tambah Grup" });
  await groupDialog.getByLabel("Nama grup *").fill(group);
  await groupDialog.getByLabel("Deskripsi").fill("Seluruh keluarga besar");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(groupDialog).toHaveCount(0);

  await page.getByRole("link", { name: new RegExp(group) }).click();
  await expect(page.getByRole("heading", { name: group })).toBeVisible();
  await expect(
    page.getByText("Seluruh keluarga besar", { exact: true }),
  ).toBeVisible();

  // New guests on a group's page join the group.
  await openAddDialog(page);
  await expect(addDialog(page).getByLabel("Grup tamu")).toHaveValue(group);
  await addDialog(page).getByLabel("Nama lengkap *").fill(`Romeo ${suffix}`);
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(addDialog(page).getByText("Tamu tersimpan.")).toBeVisible();
  await addDialog(page).getByRole("button", { name: "Tutup" }).click();
  const row = rowOf(page, `Romeo ${suffix}`);
  await expect(row).toBeVisible();

  // Ticking a guest shows what can be done with the ticked guests.
  await row.getByRole("checkbox").check();
  await page
    .getByText("Lainnya", { exact: true })
    .filter({ visible: true })
    .click();
  await page.getByRole("button", { name: "Edit Informasi Tamu" }).click();
  const bulk = page.getByRole("dialog", { name: "Edit Informasi Tamu" });
  await bulk
    .getByRole("group", { name: "Ubah kategori tamu" })
    .getByRole("button", { name: "ON" })
    .click();
  await bulk.getByRole("radio", { name: "VVIP" }).check();
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(bulk).toHaveCount(0);
  await expect(row).toContainText("VVIP");

  page.once("dialog", (confirm) => void confirm.accept());
  await page.getByRole("button", { name: `Hapus grup ${group}` }).click();
  await expect(page).toHaveURL(/\/tamu\/grup$/);
  await expect(page.getByRole("link", { name: new RegExp(group) })).toHaveCount(
    0,
  );
});

test("customers cannot open the admin guest list", async ({ browser }) => {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, DEMO_ACCOUNTS.customer);
  await page.goto(GUEST_LIST_PATH);
  await expect(
    page.getByRole("heading", { name: "Undangan tidak ditemukan" }),
  ).toBeVisible();
  await expect(page.getByText("Tambah Tamu")).toHaveCount(0);
});
