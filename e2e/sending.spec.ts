import { expect, test } from "@playwright/test";
import { createWorld, type World } from "./fixtures";
import { addGuest, linkIn, sentMessage, signIn, uniqueSuffix } from "./helpers";

// The team sends on Medium and Pro (on Basic the customer sends). Pro gives every guest
// a personal link.
let world: World;

test.beforeAll(async () => {
  world = await createWorld();
});

test.afterAll(async () => {
  await world?.cleanup();
});

function uniquePhone(): string {
  return `0813${Math.floor(10_000_000 + Math.random() * 89_999_999)}`;
}

test("Kirim undangan: WhatsApp opens with the guest's message, then the guest is marked as sent", async ({
  page,
}) => {
  const { id, slug } = world.invitations.pro;
  const guests = `/dashboard/undangan/${id}/tamu`;
  const name = `Kirim ${uniqueSuffix()}`;
  const phone = uniquePhone();
  await signIn(page, world.admin);
  await addGuest(page, id, name, phone);

  await page.goto(`${guests}?cari=${encodeURIComponent(name)}`);
  const guestRow = page.getByRole("listitem").filter({ hasText: name });
  await expect(guestRow).toContainText("Belum dikirim");
  await expect(
    guestRow.getByRole("button", { name: "Salin link" }),
  ).toBeVisible();

  // WhatsApp opens with the number and the message, which carries the personal link.
  const message = await sentMessage(page, id, name);
  const href =
    (await page
      .getByRole("listitem")
      .filter({ hasText: name })
      .getByRole("link", { name: /^Buka WhatsApp/ })
      .getAttribute("href")) ?? "";
  expect(new URL(href).searchParams.get("phone")).toBe(`62${phone.slice(1)}`);
  expect(message).toContain(name);
  expect(linkIn(message)).toMatch(new RegExp(`^/u/${slug}/[A-Za-z0-9_-]+$`));

  // Opening WhatsApp does not mark the guest: the team confirms it was sent.
  const row = page.getByRole("listitem").filter({ hasText: name });
  await row.getByRole("button", { name: "Tandai terkirim" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Ditandai terkirim." }),
  ).toBeVisible();

  await page.goto(`${guests}?cari=${encodeURIComponent(name)}`);
  await expect(
    page.getByRole("listitem").filter({ hasText: name }),
  ).toContainText("Terkirim");
});
