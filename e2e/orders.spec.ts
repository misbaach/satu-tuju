import { expect, type Page, test } from "@playwright/test";
import { createWorld, type World } from "./fixtures";
import { signIn } from "./helpers";

// Orders are recorded for the world's own customer and removed with it.
let world: World;

test.beforeAll(async () => {
  world = await createWorld();
});

test.afterAll(async () => {
  await world?.cleanup();
});

const PRO = /^Premium Guest Management/;
const BASIC = /^Basic Standard Motion/;

async function fillNewOrder(
  page: Page,
  packageName: RegExp,
  { blastAmount, blastPrice }: { blastAmount: string; blastPrice: string },
) {
  await page.goto("/admin/pesanan/baru");
  await page
    .getByRole("textbox", { name: "Email customer" })
    .fill(world.customer.email);
  await page.getByRole("radio", { name: packageName }).check();
  await page
    .getByRole("spinbutton", { name: "Tambahan penerima WhatsApp" })
    .fill(blastAmount);
  await page
    .getByRole("spinbutton", { name: "Harga add-on (Rp)" })
    .fill(blastPrice);
}

test("packages page compares every active package", async ({ page }) => {
  await page.goto("/paket");
  for (const name of ["Basic", "Medium", "Pro"]) {
    await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
  }
  await expect(page.getByText("WA blast 100 penerima")).toBeVisible();
});

test("admin records an order and verification opens the guest list", async ({
  page,
}) => {
  await signIn(page, world.admin);
  await fillNewOrder(page, PRO, { blastAmount: "100", blastPrice: "75000" });
  await page
    .getByRole("checkbox", { name: /Tambahkan kustomisasi undangan/ })
    .check();
  await page
    .getByRole("textbox", { name: "Catatan kustomisasi" })
    .fill("Aksen warna emas");
  await page.getByRole("spinbutton", { name: "Harga (Rp)" }).fill("50000");

  // Live total uses the same domain rules as the server: 750.000 + 75.000 + 50.000.
  const summary = page.getByRole("status").filter({ hasText: "Total" });
  await expect(summary).toContainText(/Rp\s?875\.000/);
  await expect(summary).toContainText("250 tamu");

  await page.getByRole("button", { name: "Catat pesanan" }).click();
  await expect(page).toHaveURL(/\/admin\/pesanan\/[0-9a-f-]{36}$/);
  // Phones show the order's step as one line.
  await expect(page.getByText("Langkah 1 dari 5")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Menunggu pembayaran",
  );
  await expect(
    page.getByText("Tambah 100 penerima WhatsApp").first(),
  ).toBeVisible();
  await expect(page.getByText("Kustomisasi undangan").first()).toBeVisible();
  // The agreed customization is shown, so the team knows what to build.
  await expect(page.getByText("Aksen warna emas")).toBeVisible();

  // Ticking that the amount is in the bank statement is the confirmation.
  await page
    .getByRole("checkbox", {
      name: /Rp\s?875\.000 sudah masuk di mutasi rekening/,
    })
    .check();
  await page
    .getByRole("button", { name: "Verifikasi pembayaran (lunas)" })
    .click();
  // Verifying creates the invitation and lands on the team's guest list.
  await expect(page).toHaveURL(/\/dashboard\/undangan\/[0-9a-f-]{36}\/tamu$/);
  await expect(
    page.getByRole("heading", { name: "Kelola daftar tamu" }),
  ).toBeVisible();
});

test("WhatsApp add-ons are closed for Basic, where the customer sends", async ({
  page,
}) => {
  await signIn(page, world.admin);
  await page.goto("/admin/pesanan/baru");
  const addon = page.getByRole("spinbutton", {
    name: "Tambahan penerima WhatsApp",
  });
  await page.getByRole("radio", { name: PRO }).check();
  await expect(addon).toBeEnabled();
  await page.getByRole("radio", { name: BASIC }).check();
  await expect(addon).toBeDisabled();
  await expect(
    page.getByText(
      "Hanya untuk Medium dan Pro; Basic dikirim sendiri oleh customer.",
    ),
  ).toBeVisible();
});

test("an order needs a registered customer account", async ({ page }) => {
  await signIn(page, world.admin);
  await page.goto("/admin/pesanan/baru");
  await page
    .getByRole("textbox", { name: "Email customer" })
    .fill("belum-daftar@e2e.test");
  await page.getByRole("radio", { name: PRO }).check();
  await page.getByRole("button", { name: "Catat pesanan" }).click();

  await expect(page.getByText(/belum terdaftar/)).toBeVisible();
});

test("customers cannot open the admin panel", async ({ page }) => {
  await signIn(page, world.customer);
  await page.goto("/admin/pesanan");
  await expect(page).toHaveURL((url) => url.pathname === "/");
});

test("admins land on the overview, search orders by customer and filter by status", async ({
  page,
}) => {
  await signIn(page, world.admin);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Ringkasan" })).toBeVisible();
  await expect(page.getByText("Pendapatan bulan ini")).toBeVisible();

  await page.goto("/admin/pesanan");
  const search = page.getByRole("searchbox", {
    name: "Cari nama atau email customer",
  });
  await search.fill(world.customer.email);
  await search.press("Enter");
  await expect(page).toHaveURL(
    (url) => url.searchParams.get("q") === world.customer.email,
  );
  const rows = page
    .getByRole("list", { name: "Daftar pesanan" })
    .getByRole("listitem");
  // Only this customer's orders (the world's two, plus any a test above recorded).
  await expect(rows.first()).toContainText("Customer E2E");
  await expect(rows.filter({ hasNotText: "Customer E2E" })).toHaveCount(0);

  // The world's orders are paid, so "Lunas" keeps them.
  const filters = page.getByRole("navigation", { name: "Filter status" });
  await filters.getByRole("link", { name: /Lunas/ }).click();
  await expect(page).toHaveURL(/status=paid/);
  await expect(filters.getByRole("link", { name: /Lunas/ })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(rows.first()).toContainText("Customer E2E");
  await expect(rows.filter({ hasNotText: "Lunas" })).toHaveCount(0);

  await search.fill("tidak-ada-orang-ini");
  await search.press("Enter");
  await expect(page.getByText(/Tidak ada pesanan/)).toBeVisible();
});
