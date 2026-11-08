import { expect, type Page, test } from "@playwright/test";
import { DEMO_ACCOUNTS, signIn } from "./helpers";

const RUPIAH_474K = /Rp\s?474\.000/;

async function fillNewOrder(
  page: Page,
  packageName: string,
  { blastAmount, blastPrice }: { blastAmount: string; blastPrice: string },
) {
  await page.goto("/admin/pesanan/baru");
  await page
    .getByRole("textbox", { name: /Email customer/ })
    .fill(DEMO_ACCOUNTS.customer.email);
  await page.getByRole("radio", { name: packageName }).check();
  await page
    .getByRole("spinbutton", { name: /Tambahan tamu/ })
    .fill(blastAmount);
  await page
    .getByRole("spinbutton", { name: "Harga add-on (Rp)" })
    .first()
    .fill(blastPrice);
}

test("packages page compares every active package", async ({ page }) => {
  await page.goto("/paket");

  for (const name of ["Basic", "Assisted", "Premium"]) {
    await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
  }
  await expect(page.getByText("WA blast 200 tamu")).toBeVisible();
  await expect(page.getByText("1 link undangan umum")).toBeVisible();
});

test("admin records an order and verification opens Kelola Buku Tamu", async ({
  page: adminPage,
}) => {
  await signIn(adminPage, DEMO_ACCOUNTS.admin);

  await fillNewOrder(adminPage, "Premium", {
    blastAmount: "100",
    blastPrice: "75000",
  });
  await adminPage
    .getByRole("checkbox", { name: "Tambahkan kustomisasi" })
    .check();
  await adminPage
    .getByRole("textbox", { name: "Catatan kustomisasi" })
    .fill("Aksen warna emas");
  await adminPage
    .getByRole("spinbutton", { name: "Harga add-on (Rp)" })
    .nth(1)
    .fill("50000");

  // Live total uses the same domain rules as the server: 349.000 + 75.000 + 50.000.
  const total = adminPage.getByRole("status");
  await expect(total).toContainText(RUPIAH_474K);
  await expect(total).toContainText("300 tamu");

  await adminPage.getByRole("button", { name: "Catat pesanan" }).click();
  await expect(adminPage).toHaveURL(/\/admin\/pesanan\/[0-9a-f-]{36}$/);
  const currentStep = adminPage
    .getByRole("list", { name: "Alur pesanan" })
    .locator('[aria-current="step"]');
  await expect(currentStep).toContainText("Menunggu pembayaran");
  await expect(adminPage.getByText("Aksen warna emas")).toBeVisible();

  await adminPage
    .getByRole("button", { name: "Verifikasi pembayaran (lunas)" })
    .click();
  // Verifying creates the invitation and lands on the team's main screen.
  await expect(adminPage).toHaveURL(
    /\/dashboard\/undangan\/[0-9a-f-]{36}\/tamu$/,
  );
  await expect(
    adminPage.getByRole("heading", { name: "Kelola Buku Tamu" }),
  ).toBeVisible();
});

test("blast add-ons are refused for the shared-link Basic package", async ({
  page,
}) => {
  await signIn(page, DEMO_ACCOUNTS.admin);
  await fillNewOrder(page, "Basic", { blastAmount: "100", blastPrice: "0" });

  await expect(page.getByRole("status")).toContainText(
    "hanya untuk paket dengan link personal",
  );
  await page.getByRole("button", { name: "Catat pesanan" }).click();
  await expect(
    page
      .getByText(
        "Add-on kuota blast hanya untuk paket dengan link personal per tamu.",
      )
      .first(),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/pesanan\/baru$/);
});

test("an order needs a registered customer account", async ({ page }) => {
  await signIn(page, DEMO_ACCOUNTS.admin);
  await page.goto("/admin/pesanan/baru");
  await page
    .getByRole("textbox", { name: /Email customer/ })
    .fill("belum-daftar@example.com");
  await page.getByRole("radio", { name: "Premium" }).check();
  await page.getByRole("button", { name: "Catat pesanan" }).click();

  await expect(page.getByText(/belum terdaftar/)).toBeVisible();
});

test("customers cannot open the admin panel", async ({ page }) => {
  await signIn(page, DEMO_ACCOUNTS.customer);
  await page.goto("/admin/pesanan");
  await expect(page).toHaveURL(/^http:\/\/localhost:3000\/$/);
});

test("the status summary counts orders and filters the list", async ({
  page,
}) => {
  await signIn(page, DEMO_ACCOUNTS.admin);
  await page.goto("/admin/pesanan");
  const filters = page.getByRole("navigation", { name: "Filter status" });
  await filters.getByRole("link", { name: /Selesai/ }).click();

  await expect(page).toHaveURL(/status=completed/);
  await expect(filters.getByRole("link", { name: /Selesai/ })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(
    page.getByRole("link", { name: /Customer Demo/ }).first(),
  ).toBeVisible();
});

test("admins land on the overview and can search orders by customer", async ({
  page,
}) => {
  await signIn(page, DEMO_ACCOUNTS.admin);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Ringkasan" })).toBeVisible();
  await expect(page.getByText("Pendapatan bulan ini")).toBeVisible();

  await page.goto("/admin/pesanan");
  await page
    .getByRole("searchbox", { name: "Cari nama atau email customer" })
    .fill("customer@contoh");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/q=customer%40contoh/);
  await expect(
    page.getByRole("link", { name: /Customer Demo/ }).first(),
  ).toBeVisible();

  await page
    .getByRole("searchbox", { name: "Cari nama atau email customer" })
    .fill("tidak-ada-orang-ini");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Tidak ada pesanan/)).toBeVisible();
});
