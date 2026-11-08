import { expect, test } from "@playwright/test";
import { openInvitation } from "./helpers";

// Fixtures come from supabase/seed.sql.
const BASIC_PATH = "/u/contoh-basic";
const PREMIUM_SLUG = "/u/contoh-premium";
const GUEST_TOKEN = "DemoTamuToken000000001";
const OTHER_INVITATION_TOKEN = "DemoTamuToken000000099";

test("Basic shared link shows the invitation without personalisation", async ({
  page,
}) => {
  await page.goto(BASIC_PATH);
  await openInvitation(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Andi & Ani" }),
  ).toBeVisible();
  await expect(page.getByText("Akad Nikah")).toBeVisible();
  await expect(page.getByText("Sabtu, 12 Desember 2026").first()).toBeVisible();
  await expect(page.getByText("Kepada Yth.")).toHaveCount(0);
  // Basic includes the countdown and "Simpan ke kalender".
  await expect(page.getByText("Menuju Hari Bahagia")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Simpan ke Kalender/ }).first(),
  ).toHaveAttribute("href", /^https:\/\/calendar\.google\.com\//);
});

test("personal link greets the guest and includes Premium features", async ({
  page,
}) => {
  await page.goto(`${PREMIUM_SLUG}/${GUEST_TOKEN}`);
  await openInvitation(page);

  await expect(page.getByText("Bapak Hendra")).toBeVisible();
  await expect(page.getByText("Menuju Hari Bahagia")).toBeVisible();
  await expect(page.getByRole("timer")).toContainText("Hari");
});

test("a personal link can be opened repeatedly", async ({ page }) => {
  for (let visit = 0; visit < 2; visit += 1) {
    await page.goto(`${PREMIUM_SLUG}/${GUEST_TOKEN}`);
    await openInvitation(page);
    await expect(page.getByText("Bapak Hendra")).toBeVisible();
  }
});

test("the opening screen greets the guest before the invitation", async ({
  page,
}) => {
  await page.goto(`${PREMIUM_SLUG}/${GUEST_TOKEN}`);

  const opening = page.getByRole("dialog", { name: "Sampul undangan" });
  await expect(opening).toContainText("Bapak Hendra");
  await opening.getByRole("button", { name: "Buka Undangan" }).click();
  await expect(opening).toHaveCount(0);
});

test("a Basic link can carry the guest name", async ({ page }) => {
  await page.goto(`${BASIC_PATH}?to=Keluarga%20Pak%20RT`);
  await openInvitation(page);

  await expect(page.getByText("Keluarga Pak RT")).toBeVisible();
  await expect(page.getByText("Kepada Yth.")).toBeVisible();
});

test("on the shared link guests RSVP and send a wish under their name", async ({
  page,
}) => {
  const name = `Tamu Umum ${Date.now().toString(36)}`;
  await page.goto(`${BASIC_PATH}?to=${encodeURIComponent(name)}`);
  await openInvitation(page);

  // The name comes from the link, and the guest can change it.
  const rsvp = page.locator("form").filter({ hasText: "Kirim konfirmasi" });
  await expect(rsvp.getByLabel("Nama")).toHaveValue(name);
  await rsvp.getByText("Hadir", { exact: true }).click();
  await rsvp.getByRole("button", { name: "Kirim konfirmasi" }).click();
  await expect(
    rsvp.getByText("Terima kasih, konfirmasi tersimpan."),
  ).toBeVisible();

  const wish = `Selamat menempuh hidup baru ${Date.now().toString(36)}`;
  const wishForm = page.locator("form").filter({ hasText: "Kirim ucapan" });
  await expect(wishForm.getByLabel("Nama")).toHaveValue(name);
  await wishForm
    .getByRole("textbox", { name: "Tulis ucapan & doa" })
    .fill(wish);
  await wishForm.getByRole("button", { name: "Kirim ucapan" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: wish }),
  ).toContainText(name);

  await expect(page.getByText("Amplop Digital")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Salin nomor" }).first(),
  ).toBeVisible();
});

for (const [description, path] of [
  ["a per-guest invitation without a token", PREMIUM_SLUG],
  ["an unknown token", `${PREMIUM_SLUG}/${OTHER_INVITATION_TOKEN}`],
  ["a malformed token", `${PREMIUM_SLUG}/bukan-token`],
  ["a token on a Basic invitation", `${BASIC_PATH}/${GUEST_TOKEN}`],
  ["an unknown invitation", "/u/tidak-ada"],
] as const) {
  test(`does not open ${description}`, async ({ page }) => {
    await page.goto(path);

    await expect(page.getByText("Undangan tidak ditemukan")).toBeVisible();
    await expect(page.getByText("Andi & Ani")).toHaveCount(0);
    await expect(page.getByText("Bapak Hendra")).toHaveCount(0);
  });
}
