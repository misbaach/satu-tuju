import { expect, test } from "@playwright/test";
import { openInvitation } from "./helpers";

// Themes come from supabase/seed.sql; ADMIN_WHATSAPP_NUMBER must be set (see .env.example).

test("gallery lists themes with the package they need", async ({ page }) => {
  await page.goto("/contoh");

  const cards = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading") });
  await expect(cards).toHaveCount(5);

  const klasik = cards.filter({ hasText: "Klasik" });
  // Basic now covers countdown, photos, RSVP and wishes.
  await expect(klasik).toContainText("Mulai Rp 125.000");
  await expect(klasik).toContainText("Countdown");

  const minimalis = cards.filter({ hasText: "Minimalis" });
  await expect(minimalis).toContainText("Mulai Rp 125.000");
  await expect(minimalis).not.toContainText("Countdown");
});

test("a theme preview renders like the guest page with a placeholder name", async ({
  page,
}) => {
  await page.goto("/contoh");
  await page.getByRole("link", { name: /Klasik/ }).click();

  await expect(page).toHaveURL(/\/contoh\/klasik$/);
  await openInvitation(page);
  await expect(
    page.getByRole("heading", { level: 1, name: "Andi & Ani" }),
  ).toBeVisible();
  await expect(page.getByText("Kepada Yth.")).toBeVisible();
  await expect(page.getByText("Nama Tamu", { exact: true })).toBeVisible();
  await expect(page.getByRole("timer")).toBeVisible();
});

test("visitors can try their own guest name", async ({ page }) => {
  await page.goto("/contoh/minimalis");

  await page.getByRole("textbox", { name: "Nama tamu" }).fill("Keluarga Budi");
  await page.getByRole("button", { name: "Coba" }).click();

  await expect(page).toHaveURL(/\/contoh\/minimalis\?nama=Keluarga\+Budi$/);
  await expect(
    page.getByText("Keluarga Budi", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Nama tamu" })).toHaveValue(
    "Keluarga Budi",
  );
});

test("ordering a theme goes through the admin on WhatsApp", async ({
  page,
}) => {
  await page.goto("/contoh/senja");

  const order = page.getByRole("link", { name: /Pesan tema ini/ });
  await expect(order).toHaveAttribute("href", /^https:\/\/wa\.me\//);
});

test("an unknown theme shows a helpful message", async ({ page }) => {
  await page.goto("/contoh/tidak-ada");
  await expect(page.getByText("Tema tidak ditemukan")).toBeVisible();
});

test("the home page shows a real invitation cover opened with a guest's name", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Undangan digital yang dibuka dengan nama tamunya.",
    }),
  ).toBeVisible();
  const cover = page.getByRole("figure");
  await expect(cover).toContainText("Bapak Hendra");
  await expect(cover).toContainText(/Tema \w+, seperti yang dilihat tamu/);

  await page.getByRole("link", { name: "Lihat contoh undangan" }).click();
  await expect(page).toHaveURL(/\/contoh$/);
});

test("decorated themes open with their own opening screen", async ({
  page,
}) => {
  for (const code of ["gunungan", "hydrangea"]) {
    await page.goto(`/contoh/${code}`);
    const opening = page.getByRole("dialog", { name: "Sampul undangan" });
    await expect(opening).toBeVisible();
    await opening.getByRole("button", { name: "Buka Undangan" }).click();
    await expect(page.getByText("Hari dan Tanggal").first()).toBeVisible();
  }
});
