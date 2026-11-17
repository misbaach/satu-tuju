import { expect, test } from "@playwright/test";
import { createWorld, type World } from "./fixtures";
import { linkIn, signIn, uniqueSuffix } from "./helpers";

// On Basic the customer writes the guest names and sends the invitations. Each run
// makes its own invitations (fixtures.ts) and removes them afterwards.
let world: World;

test.beforeAll(async () => {
  world = await createWorld();
});

test.afterAll(async () => {
  await world?.cleanup();
});

test("on Basic the customer writes guest names and sends each guest their own link", async ({
  page,
  context,
}) => {
  // WhatsApp itself is not part of the test.
  await context.route("https://api.whatsapp.com/**", (route) =>
    route.fulfill({ status: 200, body: "ok" }),
  );
  const { slug } = world.invitations.basic;
  const suffix = uniqueSuffix();
  const first = `Bapak Satu ${suffix}`;
  const second = `Bapak Dua ${suffix}`;
  const toast = (text: string) =>
    page.getByRole("status").filter({ hasText: text });

  await signIn(page, world.customer);
  await page.goto(`/akun/undangan/${slug}/tamu`);

  const names = page.getByLabel("Nama tamu, satu per baris");
  await names.fill(`${first}\n${second}\n`);
  await page.getByRole("button", { name: "Tambahkan 2 ke daftar" }).click();
  await expect(toast("2 tamu ditambahkan.")).toBeVisible();

  // The same name again adds nobody twice.
  await names.fill(first);
  await page.getByRole("button", { name: "Tambahkan 1 ke daftar" }).click();
  await expect(toast("1 nama sudah ada di daftar.")).toBeVisible();

  const search = page.getByRole("searchbox", { name: "Cari nama atau nomor" });
  await search.fill(suffix);
  await search.press("Enter");
  await expect(page).toHaveURL(
    (url) => url.searchParams.get("cari") === suffix,
  );
  const firstRow = page.getByRole("listitem").filter({ hasText: first });
  const secondRow = page.getByRole("listitem").filter({ hasText: second });
  await expect(firstRow).toBeVisible();
  await expect(secondRow).toBeVisible();

  // Each guest's message carries the shared link with their name: /u/<slug>?to=<nama>.
  const send = firstRow.getByRole("link", { name: /^Kirim ke / });
  const href = (await send.getAttribute("href")) ?? "";
  const link = new URL(
    linkIn(new URL(href).searchParams.get("text") ?? ""),
    "http://localhost",
  );
  expect(link.pathname).toBe(`/u/${slug}`);
  expect(link.searchParams.get("to")).toBe(first);

  // After WhatsApp opens, the customer confirms it was sent.
  const popup = context.waitForEvent("page");
  await send.click();
  await (await popup).close();
  await firstRow.getByRole("button", { name: "Ya, terkirim" }).click();
  await expect(firstRow.getByText("Terkirim", { exact: true })).toBeVisible();

  // "Hapus tamu" removes a guest from the list.
  await secondRow
    .getByRole("button", { name: `Opsi lain untuk ${second}` })
    .click();
  await page.getByRole("menuitem", { name: "Hapus tamu" }).click();
  await page.getByRole("button", { name: "Ya, hapus" }).click();
  await expect(secondRow).toHaveCount(0);

  // The guest opens the invitation and is greeted by name.
  await page.goto(`${link.pathname}${link.search}`);
  await expect(page.getByText(first).first()).toBeVisible();
});
