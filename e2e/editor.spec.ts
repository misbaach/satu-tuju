import { expect, type Page, test } from "@playwright/test";
import { createWorld, type Invitation, type World } from "./fixtures";
import {
  addGuest,
  linkIn,
  openInvitation,
  sentMessage,
  signIn,
  uniqueSuffix,
} from "./helpers";

// Invitations are built by the team, so these tests use the admin account. Each run
// makes its own Basic and Pro invitations (Safir theme) and removes them afterwards.
let world: World;
/** A Pro guest's personal link, made once. */
let proGuestLink = "";
const proGuest = `Tamu Editor ${uniqueSuffix()}`;

// 1×1 PNG; the editor resizes and re-encodes it to WebP before upload.
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

// These tests edit the same invitations, so they must not run in parallel.
test.describe.configure({ mode: "serial" });
// The editor is a desktop tool; guests (mobile) are covered by the other suites.
test.use({
  viewport: { width: 1440, height: 900 },
  isMobile: false,
  hasTouch: false,
});

test.beforeAll(async ({ browser }) => {
  world = await createWorld();
  const page = await browser.newPage();
  await signIn(page, world.admin);
  await addGuest(page, world.invitations.pro.id, proGuest);
  proGuestLink = linkIn(
    await sentMessage(page, world.invitations.pro.id, proGuest),
  );
  await page.close();
});

test.afterAll(async () => {
  await world?.cleanup();
});

function editorOf(invitation: Invitation): string {
  return `/dashboard/undangan/${invitation.id}/editor`;
}

function preview(page: Page) {
  return page.frameLocator("iframe");
}

/**
 * Puck marks components aria-disabled when dragging is not allowed, which Playwright treats
 * as unclickable; a real mouse click (what users do) still selects the component and
 * opens its fields under "Susunan".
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

async function saveDraft(page: Page) {
  await page.getByRole("button", { name: "Simpan draf" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Draft tersimpan." }),
  ).toBeVisible();
}

async function publish(page: Page) {
  await page.getByRole("button", { name: "Publikasikan", exact: true }).click();
  await page.getByRole("button", { name: "Ya, publikasikan" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Undangan dipublikasikan." }),
  ).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await signIn(page, world.admin);
});

test("Pro: edit the cover, publish, and guests see it immediately", async ({
  page,
}) => {
  const title = `Andi & Ani ${uniqueSuffix()}`;
  await page.goto(editorOf(world.invitations.pro));
  // Pro includes every part of the theme.
  await expect(page.getByText(/Tidak termasuk paket/)).toHaveCount(0);
  await selectCover(page);
  await page.getByRole("textbox", { name: "Nama mempelai" }).fill(title);
  await expect(preview(page).getByRole("heading", { level: 1 })).toHaveText(
    title,
  );
  await publish(page);

  await page.goto(proGuestLink);
  await expect(page.getByText(proGuest).first()).toBeVisible();
  await openInvitation(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
});

test("Pro: upload a photo, resized in the browser", async ({ page }) => {
  const { id } = world.invitations.pro;
  await page.goto(editorOf(world.invitations.pro));
  await selectCover(page);

  // "Foto latar": a label around a hidden file input, named "Ganti foto" (the first of
  // the cover's two photos; the second is the phone photo).
  await page.getByRole("button", { name: "Ganti foto" }).first().setInputFiles({
    name: "foto.png",
    mimeType: "image/png",
    buffer: TINY_PNG,
  });

  const thumbnail = page
    .locator(`img[src*="/invitation-media/${id}/"]`)
    .first();
  await expect(thumbnail).toHaveAttribute(
    "src",
    new RegExp(`/invitation-media/${id}/[0-9a-f-]+\\.(webp|png)$`),
  );
  // The browser actually loaded and decoded the stored image.
  await expect
    .poll(() => thumbnail.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await saveDraft(page);
});

test("Basic: the team works within what the package includes", async ({
  page,
}) => {
  const { slug } = world.invitations.basic;
  await page.goto(editorOf(world.invitations.basic));

  // Full Motion and Love Story belong to other packages; the editor says what it left out.
  await expect(
    page.getByText("Tidak termasuk paket: Cerita Cinta"),
  ).toBeVisible();
  await expect(
    page.getByRole("radio", { name: /^Full Motion/ }),
  ).toBeDisabled();
  await page.getByRole("tab", { name: "Susunan" }).click();
  const sections = page.getByRole("list", { name: "Bagian undangan" });
  await expect(sections.getByRole("button", { name: "Sampul" })).toBeVisible();
  await expect(
    sections.getByRole("button", { name: "Cerita Cinta" }),
  ).toHaveCount(0);

  await selectCover(page);
  const eyebrow = `The Wedding of ${uniqueSuffix()}`;
  await page.getByRole("textbox", { name: "Teks kecil di atas" }).fill(eyebrow);
  await saveDraft(page);
  await publish(page);

  // Publishing expires the cached page: guests get the new version right away.
  await page.goto(`/u/${slug}`);
  await openInvitation(page);
  await expect(page.getByText(eyebrow)).toBeVisible();
});

test("choosing a theme restarts the draft from that theme", async ({
  page,
}) => {
  await page.goto(`${editorOf(world.invitations.basic)}?tema=pilih`);

  await expect(page.getByRole("heading", { name: "Pilih Tema" })).toBeVisible();
  await expect(page.getByText(/akan mengganti draft/)).toBeVisible();
  await page.getByRole("button", { name: "Pakai tema Safir" }).click();

  await expect(page).toHaveURL(/\/editor$/);
  await expect(preview(page).getByRole("heading", { level: 1 })).toHaveText(
    "Angga & Anggi",
  );
});

test("Desain: ornament, colours and typography change the preview", async ({
  page,
}) => {
  await page.goto(editorOf(world.invitations.pro));
  const heading = preview(page).getByRole("heading", { level: 2 }).first();

  // Ornamen: swaps the decoration, the content stays.
  await page.getByRole("button", { name: "Ornamen bunga" }).click();
  await expect(
    page.getByRole("button", { name: "Ornamen bunga" }),
  ).toHaveAttribute("aria-pressed", "true");

  // Warna: the button colour popover.
  await page.getByRole("tab", { name: "Warna" }).click();
  await page.getByRole("button", { name: "Atur warna Judul & nama" }).click();
  await page.getByRole("textbox", { name: /kode hex/ }).fill("#123456");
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
    .getByRole("combobox", { name: "Ketebalan" })
    .first()
    .selectOption("bold");
  await page.getByRole("button", { name: "HURUF BESAR SEMUA" }).first().click();

  await expect(heading).toHaveCSS("font-family", /Cinzel/);
  await expect(heading).toHaveCSS("font-weight", "700");
  await expect(heading).toHaveCSS("text-transform", "uppercase");
});

test("Desain: Safir follows the colours and fonts chosen in the editor", async ({
  page,
}) => {
  await page.goto(editorOf(world.invitations.pro));
  // The fixtures copy the Safir template: its titles start in the design's own face.
  const title = preview(page).getByRole("heading", {
    name: "Assalamualaikum Wr. Wb",
  });
  const names = preview(page).getByRole("heading", { level: 1 });
  await expect(title).toHaveCSS("font-family", /Angelle/i);
  await expect(names).toHaveCSS("color", "rgb(31, 104, 186)");

  await page.getByRole("tab", { name: "Warna" }).click();
  await page.getByRole("button", { name: "Atur warna Judul & nama" }).click();
  await page.getByRole("textbox", { name: /kode hex/ }).fill("#9f1239");
  await expect(names).toHaveCSS("color", "rgb(159, 18, 57)");
  await page.keyboard.press("Escape");

  await page.getByRole("tab", { name: "Tipografi" }).click();
  await page.getByRole("button", { name: /^Huruf judul/ }).click();
  const picker = page.getByRole("dialog", { name: "Tipografi" });
  await picker.getByRole("searchbox", { name: "Cari huruf" }).fill("cinzel");
  await picker.locator("label", { hasText: "Cinzel" }).click();
  await picker.getByRole("button", { name: "Simpan", exact: true }).click();
  await page.getByRole("button", { name: "HURUF BESAR SEMUA" }).first().click();

  await expect(title).toHaveCSS("font-family", /Cinzel/);
  await expect(title).toHaveCSS("text-transform", "uppercase");
});

test("the device switch resizes the preview", async ({ page }) => {
  await page.goto(editorOf(world.invitations.pro));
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
  const countdown = page.getByRole("switch", {
    name: "Tampilkan Hitung Mundur",
  });
  await page.goto(editorOf(world.invitations.pro));
  await page.getByRole("tab", { name: "Susunan" }).click();
  await expect(countdown).toHaveAttribute("aria-checked", "true");

  await countdown.click();
  await expect(countdown).toHaveAttribute("aria-checked", "false");
  await publish(page);
  await page.goto(proGuestLink);
  await openInvitation(page);
  await expect(page.locator('[role="timer"]')).toHaveCount(0);

  // Switched back on, guests see it again.
  await page.goto(editorOf(world.invitations.pro));
  await page.getByRole("tab", { name: "Susunan" }).click();
  await countdown.click();
  await publish(page);
  await page.goto(proGuestLink);
  await openInvitation(page);
  await expect(page.locator('[role="timer"]')).toHaveCount(1);
});
