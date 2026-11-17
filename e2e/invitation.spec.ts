import { expect, test } from "@playwright/test";
import { createWorld, type World } from "./fixtures";
import {
  addGuest,
  linkIn,
  openInvitation,
  sentMessage,
  signIn,
  uniqueSuffix,
} from "./helpers";

// What guests see. Each run makes its own Basic (shared link) and Pro (personal links)
// invitations with the Safir theme, and removes them afterwards.
let world: World;
/** A Pro guest's personal link ("/u/<slug>/<token>"), made once. */
let guestLink = "";
const guestName = `Bapak Hendra ${uniqueSuffix()}`;

test.beforeAll(async ({ browser }) => {
  world = await createWorld();
  const page = await browser.newPage();
  await signIn(page, world.admin);
  await addGuest(page, world.invitations.pro.id, guestName);
  guestLink = linkIn(
    await sentMessage(page, world.invitations.pro.id, guestName),
  );
  await page.close();
});

test.afterAll(async () => {
  await world?.cleanup();
});

function basicPath(): string {
  return `/u/${world.invitations.basic.slug}`;
}

function proPath(): string {
  return `/u/${world.invitations.pro.slug}`;
}

/** The token at the end of the personal link. */
function guestToken(): string {
  return guestLink.split("/").at(-1) ?? "";
}

test("Basic shared link shows the invitation without personalisation", async ({
  page,
}) => {
  await page.goto(basicPath());
  await openInvitation(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Dani & Rinita" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Akad Nikah" })).toBeVisible();
  await expect(page.getByText(/kepada yth/i)).toHaveCount(0);
  // Basic includes the countdown and "Simpan ke kalender".
  await expect(page.getByRole("timer")).toContainText("Hari");
  await expect(
    page.getByRole("link", { name: /Simpan ke Kalender/ }).first(),
  ).toHaveAttribute("href", /^https:\/\/calendar\.google\.com\//);
});

test("a personal link greets the guest and can be opened repeatedly", async ({
  page,
}) => {
  for (let visit = 0; visit < 2; visit += 1) {
    await page.goto(guestLink);
    // The right token: the title (and link preview) names the couple.
    await expect(page).toHaveTitle(/Dani & Rinita/);
    await expect(page.getByText(guestName).first()).toBeVisible();
    await openInvitation(page);
    await expect(page.getByRole("timer")).toContainText("Hari");
  }
});

test("the opening screen greets the guest before the invitation", async ({
  page,
}) => {
  await page.goto(guestLink);

  const opening = page.getByRole("dialog", { name: "Sampul undangan" });
  await expect(opening).toContainText(guestName);
  await opening.getByRole("button", { name: "Buka Undangan" }).click();
  await expect(opening).toHaveCount(0);
});

test("a Basic link can carry the guest name", async ({ page }) => {
  await page.goto(`${basicPath()}?to=Keluarga%20Pak%20RT`);
  await expect(page.getByText("Keluarga Pak RT").first()).toBeVisible();
  // Safir writes the greeting as "kepada YTH".
  await expect(
    page
      .getByText(/kepada yth/i)
      .filter({ visible: true })
      .first(),
  ).toBeVisible();
});

test("on the shared link guests RSVP and send a wish under their name", async ({
  page,
}) => {
  const name = `Tamu Umum ${uniqueSuffix()}`;
  await page.goto(`${basicPath()}?to=${encodeURIComponent(name)}`);
  await openInvitation(page);

  // The name comes from the link, and the guest can change it.
  const rsvp = page.locator("form").filter({ hasText: "Kirim konfirmasi" });
  await expect(rsvp.getByLabel("Nama")).toHaveValue(name);
  await rsvp.getByText("Hadir", { exact: true }).click();
  await rsvp.getByRole("button", { name: "Kirim konfirmasi" }).click();
  await expect(
    rsvp.getByText("Terima kasih, konfirmasi tersimpan."),
  ).toBeVisible();

  const wish = `Selamat menempuh hidup baru ${uniqueSuffix()}`;
  const wishForm = page.locator("form").filter({ hasText: "Kirim ucapan" });
  await expect(wishForm.getByLabel("Nama")).toHaveValue(name);
  await wishForm
    .getByRole("textbox", { name: "Tulis ucapan & doa" })
    .fill(wish);
  await wishForm.getByRole("button", { name: "Kirim ucapan" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: wish }),
  ).toContainText(name);
});

test("links that do not belong to an invitation do not open it", async ({
  page,
}) => {
  for (const path of [
    // A per-guest invitation without a token.
    proPath(),
    // An unknown token, and a malformed one.
    `${proPath()}/TokenYangTidakAda0000099`,
    `${proPath()}/bukan-token`,
    // A guest's token on the shared-link invitation.
    `${basicPath()}/${guestToken()}`,
    // An unknown invitation.
    "/u/tidak-ada",
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: "Undangan tidak ditemukan" }),
    ).toBeVisible();
    // Nothing names the couple, not even the page title (or a WhatsApp preview).
    await expect(page).toHaveTitle(/Undangan tidak ditemukan/);
    await expect(page.getByText("Dani & Rinita")).toHaveCount(0);
    await expect(page.getByText(guestName)).toHaveCount(0);
  }
});
