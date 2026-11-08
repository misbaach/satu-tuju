import { expect, test } from "@playwright/test";
import { DEMO_ACCOUNTS, signIn, uniqueSuffix } from "./helpers";

// Basic demo invitation (supabase/seed.sql): one shared link with the guest's name.
const BASIC_ID = "d0000000-0000-0000-0000-000000000001";
const GUESTS = `/dashboard/undangan/${BASIC_ID}/tamu`;
const SHARE = `/dashboard/undangan/${BASIC_ID}/bagikan`;

function uniquePhone(): string {
  return `0813${Math.floor(10_000_000 + Math.random() * 89_999_999)}`;
}

test.beforeEach(async ({ page }) => {
  await signIn(page, DEMO_ACCOUNTS.admin);
  await page.goto(GUESTS);
});

test("Kirim WhatsApp: the guest is sent by hand and marked as sent", async ({
  page,
  context,
}) => {
  const name = `Kirim ${uniqueSuffix()}`;
  const phone = uniquePhone();

  await page.getByRole("button", { name: "Tambah", exact: true }).click();
  const add = page.getByRole("dialog", { name: "Tambah Tamu" });
  await add.getByLabel("Nama lengkap *").fill(name);
  await add.getByLabel("No. WhatsApp").fill(phone);
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(add.getByText("Tamu tersimpan.")).toBeVisible();
  await add.getByRole("button", { name: "Tutup" }).click();

  await page.goto(`${GUESTS}?cari=${encodeURIComponent(name)}`);
  const guestRow = page.getByRole("listitem").filter({ hasText: name });
  await expect(guestRow).toContainText("Belum dikirim");
  await expect(
    guestRow.getByRole("button", { name: `Salin teks undangan untuk ${name}` }),
  ).toBeVisible();

  // The single composer: pick a template, then send from its guest list.
  await page.goto(`${SHARE}?cari=${encodeURIComponent(name)}`);
  await page.getByRole("button", { name: "Undangan Formal" }).click();
  const row = page.getByRole("listitem").filter({ hasText: name });
  const send = row.getByRole("link", { name: "Kirim WA" });
  const href = await send.getAttribute("href");
  expect(href).toMatch(/^https:\/\/wa\.me\/62813/);
  expect(new URL(href ?? "").searchParams.get("text") ?? "").toContain(name);

  const sent = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      response.url().includes(`/dashboard/undangan/${BASIC_ID}/bagikan`),
  );
  const whatsApp = context.waitForEvent("page");
  await send.click();
  await (await whatsApp).close();
  await sent;

  await page.goto(`${GUESTS}?cari=${encodeURIComponent(name)}`);
  await expect(
    page.getByRole("listitem").filter({ hasText: name }),
  ).toContainText("Terkirim");
});
