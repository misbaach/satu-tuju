import { expect, test } from "@playwright/test";
import { createWorld, type World } from "./fixtures";
import { signIn, uniqueSuffix } from "./helpers";

// The world's customer orders a new invitation; it is removed with the world.
let world: World;

test.beforeAll(async () => {
  world = await createWorld();
});

test.afterAll(async () => {
  await world?.cleanup();
});

test("customer orders and pays, the team fills the data, the customer writes guests", async ({
  page,
  context,
}) => {
  const toast = (text: string | RegExp) =>
    page.getByRole("status").filter({ hasText: text });

  // The customer orders Basic and sends the transfer proof.
  await signIn(page, world.customer);
  await page.goto("/akun/pesanan/baru?paket=basic");
  await expect(
    page.getByRole("heading", { name: /^Konfirmasi pesanan Basic/ }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Buat pesanan & lanjut bayar" })
    .click();
  await page.waitForURL(/\/akun\/pesanan\/[0-9a-f-]{36}$/);
  const orderId = page.url().split("/").at(-1) ?? "";
  await expect(
    page.getByRole("heading", { name: /^Pesanan Basic/ }),
  ).toBeVisible();
  await expect(page.getByText("Menunggu pembayaran").first()).toBeVisible();

  await page.locator('input[type="file"]').setInputFiles({
    name: "bukti.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("fake proof"),
  });
  await page.getByRole("button", { name: "Kirim bukti transfer" }).click();
  await expect(
    page.getByText("Bukti pembayaran sudah kami terima."),
  ).toBeVisible();
  await expect(page.getByText("Menunggu verifikasi").first()).toBeVisible();

  // The admin checks the bank statement and verifies; the invitation is created.
  await context.clearCookies();
  await signIn(page, world.admin);
  await page.goto(`/admin/pesanan/${orderId}`);
  await page
    .getByRole("checkbox", { name: /sudah masuk di mutasi rekening/ })
    .check();
  await page
    .getByRole("button", { name: "Verifikasi pembayaran (lunas)" })
    .click();
  await page.waitForURL(/\/dashboard\/undangan\/[0-9a-f-]{36}\/tamu$/);
  const invitationId = page.url().split("/").at(-2) ?? "";

  // The team fills in the invitation data from the customer's chat.
  await page.goto(`/admin/undangan/${invitationId}`);
  await page.getByLabel("Nama panggilan").nth(0).fill("Andi");
  await page.getByLabel("Nama panggilan").nth(1).fill("Ani");
  await page.getByLabel("Nama lengkap").nth(0).fill("Andi Pratama");
  await page.getByLabel("Nama lengkap").nth(1).fill("Ani Lestari");
  await page.getByLabel("Tanggal").first().fill("2026-12-12");
  await page.getByLabel("Jam mulai").first().fill("08:00");
  await page.getByLabel("Tempat").first().fill("Masjid Agung");
  // A new invitation starts with two events; this wedding has one.
  const secondSummary = page.locator("summary").filter({ hasText: /^Acara 2/ });
  await secondSummary.click();
  // The event's own fold: the innermost <details> around its summary.
  await page
    .locator("details")
    .filter({ has: secondSummary })
    .last()
    .getByRole("checkbox", { name: "Hapus acara" })
    .check();
  await page.getByRole("button", { name: "Simpan data undangan" }).click();
  await expect(toast(/Data undangan tersimpan/)).toBeVisible();

  // The customer sees the data on their invitation, without a form to change it.
  await context.clearCookies();
  await signIn(page, world.customer);
  await page
    .getByRole("link", { name: /Andi & Ani/ })
    .first()
    .click();
  await page.waitForURL(/\/akun\/undangan\/[^/]+$/);
  const invitationPath = new URL(page.url()).pathname;
  await expect(
    page.getByRole("heading", { name: "Data undangan" }),
  ).toBeVisible();
  await expect(page.getByText("Andi Pratama").first()).toBeVisible();

  // The customer imports the filled-in guest list.
  const guestName = `Tamu Customer ${uniqueSuffix()}`;
  await page.goto(`${invitationPath}/tamu`);
  await page.getByRole("button", { name: "Impor dari Excel" }).click();
  const dialog = page.getByRole("dialog", { name: "Impor daftar tamu" });
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "tamu.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      `Nomor urut,Nama,Deskripsi,Kategori,Email,Whatsapp Number,Grup\nB1,${guestName},Teman,VIP,,,\n`,
    ),
  });
  await expect(dialog.getByText(/1 tamu siap diimpor/)).toBeVisible();
  await page.getByRole("button", { name: "Proses tamu" }).click();
  await expect(toast("1 tamu berhasil diimpor.")).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(guestName).first()).toBeVisible();

  // The progress page reflects the data and the guest list.
  await page.goto(invitationPath);
  await expect(
    page.getByRole("heading", { name: "Progres undangan" }),
  ).toBeVisible();
});
