import { expect, type Page, test } from "@playwright/test";
import { createWorld, type World } from "./fixtures";
import {
  addGuest,
  linkIn,
  openInvitation,
  sentMessage,
  signIn,
  uniqueSuffix,
} from "./helpers";

// The team fills in the invitation data and moderates wishes. Each run makes its own
// invitations (fixtures.ts) and removes them afterwards.
let world: World;

test.beforeAll(async () => {
  world = await createWorld();
});

test.afterAll(async () => {
  await world?.cleanup();
});

function adminPage(): string {
  return `/admin/undangan/${world.invitations.pro.id}`;
}

/** The "Tampilan, galeri & ucapan" fold (its name also sits in the side panel). */
function advanced(page: Page) {
  return page.locator("summary", { hasText: "Tampilan, galeri & ucapan" });
}

test.beforeEach(async ({ page }) => {
  await signIn(page, world.admin);
});

test("the advanced invitation data is saved", async ({ page }) => {
  await page.goto(adminPage());
  await advanced(page).click();
  const coverTitle = `Sampul ${uniqueSuffix()}`;
  await page.getByLabel("Judul sampul").fill(coverTitle);
  await page.getByRole("button", { name: "Simpan data undangan" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Data undangan tersimpan." }),
  ).toBeVisible();

  await page.reload();
  await advanced(page).click();
  await expect(page.getByLabel("Judul sampul")).toHaveValue(coverTitle);
});

test("an admin can delete a wish from the invitation page", async ({
  page,
}) => {
  const { id } = world.invitations.pro;
  const name = `Tamu Ucapan ${uniqueSuffix()}`;
  await addGuest(page, id, name);
  const link = linkIn(await sentMessage(page, id, name));

  const wish = `Ucapan uji ${uniqueSuffix()}`;
  await page.goto(link);
  await openInvitation(page);
  await page.getByRole("textbox", { name: "Tulis ucapan & doa" }).fill(wish);
  await page.getByRole("button", { name: "Kirim ucapan" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: wish }),
  ).toBeVisible();

  // The panel appears once there is a wish to moderate.
  await page.goto(adminPage());
  await expect(
    page.getByRole("heading", { name: "Ucapan pernikahan" }),
  ).toBeVisible();
  const row = page.getByRole("listitem").filter({ hasText: wish });
  await row.getByRole("checkbox").check();
  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(page.getByText("1 ucapan dihapus.")).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: wish }),
  ).toHaveCount(0);
});
