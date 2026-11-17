import { expect, test } from "@playwright/test";
import { DEMO_ACCOUNTS, signIn, uniqueSuffix } from "./helpers";

const CUSTOMER = DEMO_ACCOUNTS.customer;

test("customer orders and pays, the team fills the data, the customer writes guests", async ({
  page,
}) => {
  await signIn(page, CUSTOMER);
  await expect(
    page.getByRole("heading", { name: "Pesanan saya" }),
  ).toBeVisible();

  await page.goto("/akun/paket");
  await page.getByRole("link", { name: "Pesan paket Basic" }).click();
  await page.waitForURL(/\/akun\/pesanan\/baru\?paket=basic$/);
  await expect(
    page.getByRole("heading", { name: "Konfirmasi pesanan Basic" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Buat pesanan & lanjut bayar" })
    .click();
  await page.waitForURL(/\/akun\/pesanan\/[0-9a-f-]+$/);
  const orderId = page.url().split("/").at(-1) ?? "";
  await expect(
    page.getByRole("heading", { name: "Pesanan Basic" }),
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

  // Admin verifies the transfer; the invitation is created.
  await signIn(page, DEMO_ACCOUNTS.admin);
  await page.goto(`/admin/pesanan/${orderId}`);
  await page
    .getByRole("button", { name: "Verifikasi pembayaran (lunas)" })
    .click();
  await page.waitForURL(/\/dashboard\/undangan\/[0-9a-f-]+\/tamu$/);
  const invitationId = page.url().split("/").at(-2) ?? "";

  // The team fills in the invitation data from the customer's chat.
  await page.goto(`/admin/undangan/${invitationId}`);
  await expect(
    page.getByRole("heading", { name: "Data undangan" }),
  ).toBeVisible();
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
  await page.getByRole("button", { name: "Simpan data undangan" }).click();
  await expect(
    page.getByText("Data undangan tersimpan.").first(),
  ).toBeVisible();

  // The customer has no data form, only the status page and the guest list.
  await signIn(page, CUSTOMER);
  await page.goto(`/akun/undangan/${invitationId}`);
  await expect(page.getByRole("link", { name: "Data undangan" })).toHaveCount(
    0,
  );
  await page.getByText("Data undangan", { exact: true }).click();
  await expect(page.getByText("Andi Pratama")).toBeVisible();

  // Customer uploads the filled guest-book template.
  const guestName = `Tamu Customer ${uniqueSuffix()}`;
  await page.goto(`/akun/undangan/${invitationId}/tamu`);
  await page
    .getByRole("button", { name: "Download template & unggah buku tamu" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Import Buku Tamu" });
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "tamu.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      `Nomor urut,Nama,Deskripsi,Kategori,Email,Whatsapp Number,Grup\nB1,${guestName},Teman,VIP,,,\n`,
    ),
  });
  await page.getByRole("button", { name: "Proses Tamu" }).click();
  await expect(dialog.getByText(/tamu berhasil diimpor/)).toBeVisible();
  await dialog.getByRole("button", { name: "Selesai" }).click();
  await expect(page.getByText(guestName).first()).toBeVisible();

  // The progress page reflects the data and guest book.
  await page.goto(`/akun/undangan/${invitationId}`);
  await expect(
    page.getByRole("heading", { name: "Progres undangan" }),
  ).toBeVisible();
  await expect(page.getByText("Unggah daftar tamu").first()).toBeVisible();
  await expect(page.getByText("1 tamu")).toBeVisible();
});
