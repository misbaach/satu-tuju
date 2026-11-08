import { expect, test } from "@playwright/test";
import {
  addGuest,
  DEMO_ACCOUNTS,
  linkIn,
  openInvitation,
  sentMessage,
  signIn,
  uniqueSuffix,
} from "./helpers";

// Demo invitations owned by customer@contoh.local (supabase/seed.sql). The team sends
// invitations to guests, so these tests use the admin account.
const BASIC_ID = "d0000000-0000-0000-0000-000000000001";
const PREMIUM_ID = "d0000000-0000-0000-0000-000000000002";
const PREMIUM_ORDER = "/admin/pesanan/b0000000-0000-0000-0000-000000000002";

test.beforeEach(async ({ page }) => {
  await signIn(page, DEMO_ACCOUNTS.admin);
});

test("Premium: a guest opens their personal link, RSVPs and sends a wish", async ({
  page,
}) => {
  const name = `Tamu RSVP ${uniqueSuffix()}`;
  await addGuest(page, PREMIUM_ID, name);

  const message = await sentMessage(page, PREMIUM_ID, name);
  expect(message).toContain(name);
  const link = linkIn(message);
  expect(link).toMatch(/\/u\/contoh-premium\/[A-Za-z0-9_-]{22}$/);

  await page.goto(link);
  await openInvitation(page);
  await expect(page.getByText(name)).toBeVisible();

  await page.getByText("Hadir", { exact: true }).click();
  await page.getByRole("combobox", { name: "Jumlah orang" }).selectOption("2");
  await page.getByRole("button", { name: "Kirim konfirmasi" }).click();
  await expect(
    page.getByText("Terima kasih, konfirmasi tersimpan."),
  ).toBeVisible();
  await expect(page.getByText("Kamu akan hadir (2 orang).")).toBeVisible();

  const wish = `Selamat menempuh hidup baru ${uniqueSuffix()}`;
  await page.getByRole("textbox", { name: "Tulis ucapan & doa" }).fill(wish);
  await page.getByRole("button", { name: "Kirim ucapan" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: wish }),
  ).toContainText(name);

  // The owner sees the answer on the guest list.
  await page.goto(
    `/dashboard/undangan/${PREMIUM_ID}/tamu?cari=${encodeURIComponent(name)}`,
  );
  const row = page.getByRole("listitem").filter({ hasText: name });
  await expect(row).toContainText("Hadir");
  await expect(row).toContainText("2 orang");
});

test("Basic: each guest gets the shared link with their name", async ({
  page,
}) => {
  const name = `Keluarga ${uniqueSuffix()}`;
  await addGuest(page, BASIC_ID, name);

  const link = linkIn(await sentMessage(page, BASIC_ID, name));
  expect(link).toContain("/u/contoh-basic?to=");

  await page.goto(link);
  await openInvitation(page);
  await expect(page.getByText(name)).toBeVisible();
});

test("the message can start from a template and is saved", async ({ page }) => {
  await page.goto(`/dashboard/undangan/${BASIC_ID}/bagikan`);
  await expect(
    page.getByRole("link", { name: "4. Kirim & pengingat" }),
  ).toHaveAttribute("aria-current", "step");

  await page.getByRole("button", { name: "Undangan Islami" }).click();
  const text = page.getByRole("textbox", { name: "Teks pesan" });
  await expect(text).toHaveValue(/Assalamu'alaikum/);
  await page.getByRole("button", { name: "Simpan pesan" }).click();
  await expect(page.getByText("Pesan tersimpan.")).toBeVisible();

  await page.reload();
  await expect(text).toHaveValue(/Assalamu'alaikum/);

  await text.fill("Halo [nama]");
  await expect(page.getByText(/Tambahkan \{\{link_undangan\}\}/)).toBeVisible();
});

test("an admin adds background music that guests can play", async ({
  page,
}) => {
  await page.goto(PREMIUM_ORDER);
  const music = page.locator("section", { hasText: "Lagu undangan" });

  const songInput = music.locator('input[type="file"]');
  await expect(songInput).toBeEnabled();
  await songInput.setInputFiles({
    name: "lagu.mp3",
    mimeType: "audio/mpeg",
    buffer: Buffer.from("ID3 demo audio"),
  });
  await expect(music.locator("audio")).toHaveAttribute(
    "src",
    new RegExp(`/invitation-audio/${PREMIUM_ID}/[0-9a-f-]+\\.mp3$`),
  );

  await page.goto("/u/contoh-premium/DemoTamuToken000000002");
  await expect(page.getByRole("button", { name: "Putar musik" })).toBeVisible();

  await page.goto(PREMIUM_ORDER);
  await music.getByRole("button", { name: "Hapus lagu" }).click();
  await expect(music.getByText("Belum ada lagu.")).toBeVisible();
});
