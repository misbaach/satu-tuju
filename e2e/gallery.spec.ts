import { expect, test } from "@playwright/test";
import { openInvitation } from "./helpers";

// The only theme offered is Safir (migration 20261111000300_only_safir).
// ADMIN_WHATSAPP_NUMBER must be set (see .env.example).

test("gallery lists only Safir, with the package it needs", async ({
  page,
}) => {
  await page.goto("/contoh");

  const cards = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading") });
  await expect(cards).toHaveCount(1);

  // Basic covers countdown, photos, RSVP and wishes.
  const safir = cards.filter({ hasText: "Safir" });
  await expect(safir).toContainText("Mulai Rp 125.000");
  await expect(safir).toContainText("Countdown");
});

test("a theme preview renders like the guest page with a placeholder name", async ({
  page,
}) => {
  await page.goto("/contoh");
  await page.getByRole("link", { name: /Safir/ }).click();

  await expect(page).toHaveURL(/\/contoh\/safir$/);
  const envelope = page.getByRole("dialog", { name: "Sampul undangan" });
  await expect(envelope.getByText("kepada YTH")).toBeVisible();
  await expect(
    envelope.getByText("Tamu Undangan", { exact: true }),
  ).toBeVisible();
  await openInvitation(page);
  await expect(
    page.getByRole("heading", { level: 1, name: "Angga & Anggi" }),
  ).toBeVisible();
  await expect(page.getByRole("timer")).toBeVisible();
});

test("visitors can try their own guest name", async ({ page }) => {
  await page.goto("/contoh/safir");

  // Phones: "Coba nama" in the bottom bar opens a small sheet with the name field.
  await page.getByRole("button", { name: "Coba nama" }).click();
  const sheet = page.getByRole("region", { name: "Coba nama tamu" });
  await sheet.getByRole("textbox", { name: "Nama tamu" }).fill("Keluarga Budi");
  await sheet.getByRole("button", { name: "Coba nama" }).click();

  await expect(page).toHaveURL(/\/contoh\/safir\?nama=Keluarga\+Budi$/);
  // The preview starts again from the envelope, now addressed to the typed name.
  await expect(
    page
      .getByRole("dialog", { name: "Sampul undangan" })
      .getByText("Keluarga Budi", { exact: true }),
  ).toBeVisible();
  await expect(sheet).toHaveCount(0);
  // The name is kept for the next try.
  await expect(page.locator("#preview-guest-name")).toHaveValue(
    "Keluarga Budi",
  );
});

test("a theme preview leads to ordering Basic or asking the admin", async ({
  page,
}) => {
  await page.goto("/contoh/safir");
  await openInvitation(page);

  await expect(
    page.getByRole("link", { name: "Pesan paket Basic Standard Motion" }),
  ).toHaveAttribute("href", /\/akun\/pesanan\/baru\?paket=basic$/);
  await expect(page.getByRole("link", { name: /Tanya admin/ })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\//,
  );
});

test("removed themes are no longer offered", async ({ page }) => {
  for (const code of [
    "klasik",
    "minimalis",
    "senja",
    "hydrangea",
    "gunungan",
  ]) {
    await page.goto(`/contoh/${code}`);
    await expect(page.getByText("Tema tidak ditemukan")).toBeVisible();
  }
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
  for (const code of ["safir"]) {
    await page.goto(`/contoh/${code}`);
    const opening = page.getByRole("dialog", { name: "Sampul undangan" });
    await expect(opening).toBeVisible();
    await opening.getByRole("button", { name: "Buka Undangan" }).click();
    // Safir's event cards: "Pukul : 10.00 – 13.00 WIB".
    await expect(page.getByText(/^Pukul :/).first()).toBeVisible();
  }
});

test("on a wide screen the invitation opens inside a phone frame beside the choices", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 820 });
  await page.goto("/contoh/safir");

  const panel = page.getByRole("complementary", { name: "Tentang tema" });
  await expect(panel.getByRole("heading", { name: "Safir" })).toBeVisible();
  await expect(
    panel.getByRole("link", { name: "Pesan paket Basic Standard Motion" }),
  ).toBeVisible();

  // The opening screen covers the phone, not the whole browser window.
  const opening = page.getByRole("dialog", { name: "Sampul undangan" });
  const box = await opening.boundingBox();
  expect(box?.width).toBeLessThan(420);
  await opening.getByRole("button", { name: "Buka Undangan" }).click();
  await expect(opening).toHaveCount(0);
  await expect(page.locator("#cover-1 h1")).toBeVisible();
});
