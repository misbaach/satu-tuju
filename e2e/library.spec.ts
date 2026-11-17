import { expect, type Page, test } from "@playwright/test";
import { createWorld, type World } from "./fixtures";
import { signIn, uniqueSuffix } from "./helpers";

// Items made here are admin-only or inactive, and the world removes every item its admin
// created (fixtures.ts), so the library never fills up with test rows.
let world: World;

test.beforeAll(async () => {
  world = await createWorld();
});

test.afterAll(async () => {
  await world?.cleanup();
});

test.use({
  viewport: { width: 1440, height: 900 },
  isMobile: false,
  hasTouch: false,
});

function editorPath(): string {
  return `/dashboard/undangan/${world.invitations.pro.id}/editor`;
}

async function fillLibraryForm(
  page: Page,
  item: {
    code: string;
    name: string;
    defaultProps?: string;
    propsSchema?: string;
  },
) {
  await page.getByRole("textbox", { name: /^Kode/ }).fill(item.code);
  await page.getByRole("textbox", { name: "Nama" }).fill(item.name);
  if (item.defaultProps !== undefined) {
    await page
      .getByRole("textbox", { name: "Default props" })
      .fill(item.defaultProps);
  }
  if (item.propsSchema !== undefined) {
    await page
      .getByRole("textbox", { name: /Skema properti/ })
      .fill(item.propsSchema);
  }
}

/** The editor's "Susunan" tab, with its "Tambah bagian" list opened. */
async function openAddSection(page: Page) {
  await page.getByRole("tab", { name: "Susunan" }).click();
  await page.locator("summary", { hasText: "Tambah bagian" }).click();
}

test.beforeEach(async ({ page }) => {
  await signIn(page, world.admin);
});

test("lists components and themes from the database", async ({ page }) => {
  await page.goto("/admin/perpustakaan");
  await expect(page.getByText("Acara & Lokasi").first()).toBeVisible();
  await expect(page.getByText("Galeri Foto").first()).toBeVisible();

  await page
    .getByRole("navigation", { name: "Jenis" })
    .getByRole("link", { name: /^Tema/ })
    .click();
  // Themes are cards with a preview; the link reads its text.
  await expect(page.getByRole("link", { name: /Safir/ })).toBeVisible();
});

test("an admin-only component variant appears in the editor until deactivated", async ({
  page,
}) => {
  const name = `Sampul Varian ${uniqueSuffix()}`;
  await page.goto("/admin/perpustakaan/baru?jenis=component");
  await fillLibraryForm(page, {
    code: "cover",
    name,
    defaultProps: '{ "eyebrow": "Our Wedding", "title": "Nama & Nama" }',
    propsSchema:
      '{ "fields": { "title": { "type": "text", "label": "Nama mempelai" } } }',
  });
  await page
    .getByRole("checkbox", { name: "Tersedia untuk customer" })
    .uncheck();
  await page.getByRole("button", { name: "Simpan" }).click();

  await expect(page).toHaveURL(/\/admin\/perpustakaan\/[0-9a-f-]{36}$/);
  const editUrl = page.url();

  await page.goto(editorPath());
  await openAddSection(page);
  await expect(page.getByText(name, { exact: true }).first()).toBeVisible();

  await page.goto(editUrl);
  await page.getByRole("checkbox", { name: "Aktif" }).uncheck();
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText(/Tersimpan\. Editor dan galeri/)).toBeVisible();

  await page.goto(editorPath());
  await openAddSection(page);
  await expect(page.getByText("Sampul", { exact: true }).first()).toBeVisible();
  await expect(page.getByText(name, { exact: true })).toHaveCount(0);
});

test("a component code without a renderer is saved but kept inactive", async ({
  page,
}) => {
  await page.goto("/admin/perpustakaan/baru?jenis=component");
  await fillLibraryForm(page, {
    code: `video-${uniqueSuffix()}`,
    name: "Video Pembuka",
  });
  await page.getByRole("button", { name: "Simpan" }).click();

  // New items open their edit page, which always explains why a row is inactive.
  await expect(page).toHaveURL(/\/admin\/perpustakaan\/[0-9a-f-]{36}$/);
  await expect(page.getByText(/Kode belum punya renderer/)).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Aktif" })).not.toBeChecked();
});

test("broken JSON is reported on its field", async ({ page }) => {
  await page.goto("/admin/perpustakaan/baru?jenis=component");
  await fillLibraryForm(page, {
    code: "text",
    name: "Teks Rusak",
    defaultProps: "{ title: ",
  });
  await page.getByRole("button", { name: "Simpan" }).click();

  await expect(page.getByText(/JSON tidak valid/)).toBeVisible();
  await expect(page).toHaveURL(/\/baru\?jenis=component$/);
});

test("an admin saves an invitation layout as a hidden theme", async ({
  page,
}) => {
  const themeName = `Tema Uji ${uniqueSuffix()}`;
  await page.goto(editorPath());
  page.once("dialog", (dialog) => dialog.accept(themeName));
  await page.getByRole("button", { name: "Lainnya" }).click();
  await page
    .getByRole("menuitem", { name: "Simpan sebagai tema baru" })
    .click();
  await expect(
    page.getByText(/tersimpan, tersembunyi dari customer/),
  ).toBeVisible();

  await page.goto("/admin/perpustakaan?jenis=theme");
  const row = page.getByRole("link", { name: new RegExp(themeName) });
  await expect(row).toContainText("Hanya admin");

  // Not listed in the public gallery until an admin makes it available.
  await page.goto("/contoh");
  await expect(page.getByText(themeName)).toHaveCount(0);

  // Deleting it from the library works too (the world would remove it anyway).
  await page.goto("/admin/perpustakaan?jenis=theme");
  await row.click();
  await page.getByRole("button", { name: "Hapus tema" }).click();
  await page.getByRole("button", { name: "Hapus tema" }).last().click();
  await expect(page).toHaveURL(/\/admin\/perpustakaan\?jenis=theme$/);
  await expect(row).toHaveCount(0);
});

test("customers cannot open the library", async ({ page }) => {
  await page.context().clearCookies();
  await signIn(page, world.customer);
  await page.goto("/admin/perpustakaan");
  await expect(page).toHaveURL((url) => url.pathname === "/");
});
