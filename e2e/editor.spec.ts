import { expect, type Page, test } from "@playwright/test";
import { DEMO_ACCOUNTS, openInvitation, signIn } from "./helpers";

// Editor-only demo invitations (supabase/seed.sql), owned by customer@contoh.local, so
// edits here never affect the invitations the guest-page tests read. Invitations are
// built by the team, so these tests use the admin account.
const BASIC_EDITOR =
  "/dashboard/undangan/d0000000-0000-0000-0000-000000000003/editor";
const PREMIUM_EDITOR =
  "/dashboard/undangan/d0000000-0000-0000-0000-000000000004/editor";
const BASIC_GUEST_LINK = "/u/contoh-editor-basic";
const PREMIUM_GUEST_LINK = "/u/contoh-editor-premium/DemoTamuToken000000003";

// 1×1 PNG; the editor resizes and re-encodes it to WebP before upload.
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

// These tests edit the same demo invitations, so they must not run in parallel.
test.describe.configure({ mode: "serial" });
// The editor is a desktop tool; guests (mobile) are covered by the other suites.
test.use({
  viewport: { width: 1440, height: 900 },
  isMobile: false,
  hasTouch: false,
});

function preview(page: Page) {
  return page.frameLocator("iframe");
}

/**
 * Puck marks components aria-disabled when dragging is not allowed, which Playwright treats
 * as unclickable; a real mouse click (what users do) still selects the component.
 */
async function selectCover(page: Page) {
  const heading = preview(page).getByRole("heading", { level: 1 });
  const box = await heading.boundingBox();
  if (!box) throw new Error("Cover heading is not rendered");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(
    page.getByRole("textbox", { name: "Nama mempelai" }),
  ).toBeVisible();
}

async function clickAndExpect(page: Page, button: string, message: RegExp) {
  await page.getByRole("button", { name: button, exact: true }).click();
  await expect(page.getByText(message)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await signIn(page, DEMO_ACCOUNTS.admin);
});

test("Premium: edit the cover, publish, and guests see it immediately", async ({
  page,
}) => {
  const title = `Andi & Ani ${Date.now().toString(36)}`;
  await page.goto(PREMIUM_EDITOR);
  await selectCover(page);
  await page.getByRole("textbox", { name: "Nama mempelai" }).fill(title);
  await expect(preview(page).getByRole("heading", { level: 1 })).toHaveText(
    title,
  );

  await clickAndExpect(page, "Publikasikan", /Undangan dipublikasikan/);

  await page.goto(PREMIUM_GUEST_LINK);
  await openInvitation(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page.getByText("Tamu Editor")).toBeVisible();
});

test("Premium: upload a photo, resized in the browser", async ({ page }) => {
  await page.goto(PREMIUM_EDITOR);
  await selectCover(page);

  // "Foto latar" is the cover's only image field (Puck renders its field panel twice).
  await page.locator('input[type="file"]').first().setInputFiles({
    name: "foto.png",
    mimeType: "image/png",
    buffer: TINY_PNG,
  });

  const thumbnail = page.locator('img[src*="/invitation-media/"]').first();
  await expect(thumbnail).toHaveAttribute(
    "src",
    /\/storage\/v1\/object\/public\/invitation-media\/d0000000-0000-0000-0000-000000000004\/[0-9a-f-]+\.(webp|png)$/,
  );
  // The browser actually loaded and decoded the stored image.
  await expect
    .poll(() => thumbnail.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);

  await clickAndExpect(page, "Simpan", /Draft tersimpan/);
});

test("Basic: the team works within what the package includes", async ({
  page,
}) => {
  // Visit the shared link first so its static copy is cached (ISR).
  await page.goto(BASIC_GUEST_LINK);
  await page.goto(BASIC_EDITOR);

  // The team may arrange, but the package has no countdown and no photos.
  await page.getByRole("tab", { name: "Susunan" }).click();
  await expect(
    page.getByRole("list", { name: "Bagian undangan" }),
  ).toBeVisible();
  await expect(preview(page).getByText("Menuju Hari Bahagia")).toHaveCount(0);

  await selectCover(page);
  await expect(page.getByText("Foto latar")).toHaveCount(0);
  const eyebrow = `The Wedding of ${Date.now().toString(36)}`;
  await page.getByRole("textbox", { name: "Teks kecil di atas" }).fill(eyebrow);

  await clickAndExpect(page, "Simpan", /Draft tersimpan/);
  await clickAndExpect(page, "Publikasikan", /Undangan dipublikasikan/);

  // Publishing expires the cached static page: guests get the new version right away.
  await page.goto(BASIC_GUEST_LINK);
  await openInvitation(page);
  await expect(page.getByText(eyebrow)).toBeVisible();
});

test("choosing another theme restarts the draft from that theme", async ({
  page,
}) => {
  await page.goto(`${BASIC_EDITOR}?tema=pilih`);

  await expect(page.getByRole("heading", { name: "Pilih Tema" })).toBeVisible();
  await expect(page.getByText(/akan mengganti draft/)).toBeVisible();
  await page.getByRole("button", { name: "Pakai tema Minimalis" }).click();

  await expect(page).toHaveURL(/\/editor$/);
  await expect(preview(page).getByRole("heading", { level: 1 })).toHaveText(
    "Rama & Sinta",
  );
});

test("Desain: template, colours and typography change the preview", async ({
  page,
}) => {
  await page.goto(PREMIUM_EDITOR);
  const heading = preview(page).getByRole("heading", { level: 2 }).first();

  // Template: swaps the look, the content stays.
  await page.getByRole("button", { name: /Minimalis/ }).click();
  await expect(page.getByRole("button", { name: /Minimalis/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(preview(page).locator("body")).toContainText("Andi");

  // Warna: the button colour popover.
  await page.getByRole("tab", { name: "Warna" }).click();
  await page.getByRole("button", { name: "Atur warna Judul & nama" }).click();
  await page.getByRole("textbox", { name: "Teks, kode hex" }).fill("#123456");
  await expect(heading).toHaveCSS("color", "rgb(18, 52, 86)");
  await page.keyboard.press("Escape");

  // Tipografi: font from the picker, weight and letter case.
  await page.getByRole("tab", { name: "Tipografi" }).click();
  await page.getByRole("button", { name: /^Huruf judul/ }).click();
  const picker = page.getByRole("dialog", { name: "Tipografi" });
  await picker.getByRole("searchbox", { name: "Cari huruf" }).fill("cinzel");
  await picker.locator("label", { hasText: "Cinzel" }).click();
  await picker.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(picker).toBeHidden();
  await page
    .getByRole("combobox", { name: /Ketebalan/ })
    .first()
    .selectOption("bold");
  await page.getByRole("button", { name: "HURUF BESAR SEMUA" }).first().click();

  await expect(heading).toHaveCSS("font-family", /Cinzel/);
  await expect(heading).toHaveCSS("font-weight", "700");
  await expect(heading).toHaveCSS("text-transform", "uppercase");
});

test("the device switch resizes the preview", async ({ page }) => {
  await page.goto(PREMIUM_EDITOR);
  const frame = page.locator("iframe");
  await expect
    .poll(async () => (await frame.boundingBox())?.width ?? 0)
    .toBeLessThan(500);
  await page.getByRole("button", { name: "Tablet" }).click();
  await expect(page.getByRole("button", { name: "Tablet" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect
    .poll(() =>
      preview(page)
        .locator("html")
        .evaluate(() => window.innerWidth),
    )
    .toBe(768);
});

test("a section switched off stays in the editor but guests do not see it", async ({
  page,
}) => {
  await page.goto(PREMIUM_EDITOR);
  await page.getByRole("tab", { name: "Susunan" }).click();
  const countdown = page.getByRole("switch", {
    name: "Tampilkan Hitung Mundur",
  });
  // A run stopped halfway may have left it off; start from the usual layout.
  if ((await countdown.getAttribute("aria-checked")) === "false") {
    await countdown.click();
  }
  await expect(countdown).toHaveAttribute("aria-checked", "true");

  await countdown.click();
  await expect(countdown).toHaveAttribute("aria-checked", "false");
  await clickAndExpect(page, "Publikasikan", /Undangan dipublikasikan/);
  await page.goto(PREMIUM_GUEST_LINK);
  await openInvitation(page);
  await expect(page.getByText("Tamu Editor")).toBeVisible();
  await expect(page.locator('[role="timer"]')).toHaveCount(0);

  // Switch it back on so the other tests see the usual layout.
  await page.goto(PREMIUM_EDITOR);
  await page.getByRole("tab", { name: "Susunan" }).click();
  await page.getByRole("switch", { name: "Tampilkan Hitung Mundur" }).click();
  await clickAndExpect(page, "Publikasikan", /Undangan dipublikasikan/);
  await page.goto(PREMIUM_GUEST_LINK);
  await openInvitation(page);
  await expect(page.locator('[role="timer"]')).toHaveCount(1);
});
