import { expect, test } from "@playwright/test";
import { DEMO_ACCOUNTS, openInvitation, signIn, uniqueSuffix } from "./helpers";

/** contoh-basic: Basic package, shared link, owned by the demo customer. */
const BASIC_INVITATION = "d0000000-0000-0000-0000-000000000001";

test("on Basic the customer writes guest names and sends each guest their own link", async ({
  page,
  context,
}) => {
  // WhatsApp itself is not part of the test.
  await context.route("https://wa.me/**", (route) =>
    route.fulfill({ status: 200, body: "ok" }),
  );
  const suffix = uniqueSuffix();
  const first = `Tamu Satu ${suffix}`;
  const second = `Tamu Dua ${suffix}`;

  await signIn(page, DEMO_ACCOUNTS.customer);
  await page.goto(`/akun/undangan/${BASIC_INVITATION}/tamu`);
  await expect(
    page.getByRole("heading", { name: "Tamu & kirim undangan" }),
  ).toBeVisible();

  await page.getByLabel("Sapaan").selectOption("Bapak");
  await page.getByLabel("Nama tamu").fill(`1. ${first}\n2. ${second}\n`);
  await page.getByRole("button", { name: "Tambahkan tamu" }).click();
  await expect(page.getByText("2 tamu ditambahkan.")).toBeVisible();

  // The same list again adds nobody twice.
  await page.getByLabel("Sapaan").selectOption("Bapak");
  await page.getByLabel("Nama tamu").fill(first);
  await page.getByRole("button", { name: "Tambahkan tamu" }).click();
  await expect(page.getByText("1 nama sudah ada di daftar.")).toBeVisible();

  await page.getByPlaceholder("Cari nama / no HP").fill(suffix);
  await page.getByRole("button", { name: "Cari", exact: true }).click();
  const firstRow = page
    .getByRole("listitem")
    .filter({ hasText: `Bapak ${first}` });
  const secondRow = page
    .getByRole("listitem")
    .filter({ hasText: `Bapak ${second}` });
  await expect(firstRow).toBeVisible();
  await expect(secondRow).toBeVisible();

  // Each guest's message carries their own link: /u/contoh-basic?to=<nama>.
  const whatsApp = firstRow.getByRole("link", { name: /Buka WhatsApp/ });
  const href = (await whatsApp.getAttribute("href")) ?? "";
  const message = new URL(href).searchParams.get("text") ?? "";
  expect(message).toContain(
    `/u/contoh-basic?to=${encodeURIComponent(`Bapak ${first}`)}`,
  );

  // Opening WhatsApp marks the guest as sent.
  const popup = context.waitForEvent("page");
  await whatsApp.click();
  await (await popup).close();
  await expect(firstRow.getByText("Terkirim")).toBeVisible();

  // "Hapus" removes a guest from the list.
  await secondRow.getByRole("button", { name: "Hapus" }).click();
  await page.getByRole("button", { name: "Ya, hapus" }).click();
  await expect(secondRow).toHaveCount(0);

  // The guest opens the invitation with their name.
  await page.goto(`/u/contoh-basic?to=${encodeURIComponent(`Bapak ${first}`)}`);
  await openInvitation(page);
  await expect(page.getByText(`Bapak ${first}`).first()).toBeVisible();
});
