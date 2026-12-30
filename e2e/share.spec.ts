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

// The team sends invitations to guests (Medium and Pro), so these tests use the admin
// account. Each run makes its own invitations (fixtures.ts) and removes them afterwards.
let world: World;

test.beforeAll(async () => {
  world = await createWorld();
});

test.afterAll(async () => {
  await world?.cleanup();
});

test.beforeEach(async ({ page }) => {
  await signIn(page, world.admin);
});

test("Pro: a guest opens their personal link, RSVPs and sends a wish", async ({
  page,
}) => {
  const { id, slug } = world.invitations.pro;
  const name = `Tamu RSVP ${uniqueSuffix()}`;
  await addGuest(page, id, name);

  const message = await sentMessage(page, id, name);
  expect(message).toContain(name);
  const link = linkIn(message);
  expect(link).toMatch(new RegExp(`^/u/${slug}/[A-Za-z0-9_-]{22}$`));

  await page.goto(link);
  // Safir greets the guest on its opening screen.
  await expect(page.getByText(name).first()).toBeVisible();
  await openInvitation(page);

  await page.getByText("Hadir", { exact: true }).click();
  await page.getByRole("combobox", { name: "Jumlah orang" }).selectOption("2");
  // Safir sends the RSVP and the wish from one card, each on its own.
  const send = page.getByRole("button", { name: "Kirim", exact: true });
  await send.click();
  await expect(
    page.getByText("Terima kasih, konfirmasi tersimpan."),
  ).toBeVisible();
  await expect(page.getByText("Kamu akan hadir (2 orang).")).toBeVisible();

  const wish = `Selamat menempuh hidup baru ${uniqueSuffix()}`;
  await page.getByRole("textbox", { name: "Tulis ucapan & doa" }).fill(wish);
  await send.click();
  await expect(
    page.getByRole("listitem").filter({ hasText: wish }),
  ).toContainText(name);

  // The team sees the answer on the guest list.
  await page.goto(
    `/dashboard/undangan/${id}/tamu?cari=${encodeURIComponent(name)}`,
  );
  const row = page.getByRole("listitem").filter({ hasText: name });
  await expect(row).toContainText("Hadir");
  await expect(row).toContainText("2 orang");
});

test("Basic: the customer sends, and the shared link greets the guest by name", async ({
  page,
}) => {
  const { id, slug } = world.invitations.basic;
  await page.goto(`/dashboard/undangan/${id}/bagikan`);
  await expect(
    page.getByText("Customer mengirim sendiri di paket Basic"),
  ).toBeVisible();

  const name = `Keluarga ${uniqueSuffix()}`;
  await page.goto(`/u/${slug}?to=${encodeURIComponent(name)}`);
  await expect(page.getByText(name).first()).toBeVisible();
});

test("the message can start from a template and is saved", async ({ page }) => {
  await page.goto(`/dashboard/undangan/${world.invitations.pro.id}/bagikan`);
  await expect(
    page.getByRole("link", { name: "4. Kirim & pengingat" }),
  ).toHaveAttribute("aria-current", "step");

  await page.getByRole("button", { name: "Undangan Islami" }).click();
  const text = page.getByRole("textbox", { name: "Teks pesan" });
  await expect(text).toHaveValue(/Assalamu'alaikum/);
  await page.getByRole("button", { name: "Simpan pesan" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Pesan tersimpan." }),
  ).toBeVisible();

  await page.reload();
  await expect(text).toHaveValue(/Assalamu'alaikum/);

  await text.fill("Halo [nama]");
  await expect(page.getByText(/Tambahkan \{\{link_undangan\}\}/)).toBeVisible();
});

test("an admin adds background music that guests can play, replaces and removes it", async ({
  page,
}) => {
  const { id, orderId, slug } = world.invitations.basic;
  const order = `/admin/pesanan/${orderId}`;
  const song = (name: string) => ({
    name,
    mimeType: "audio/mpeg",
    buffer: Buffer.from(`ID3 ${name}`),
  });
  const songUrl = new RegExp(`/invitation-audio/${id}/[0-9a-f-]+\\.mp3$`);
  await page.goto(order);
  const music = page.locator("section", {
    has: page.getByRole("heading", { name: "Lagu undangan" }),
  });
  const audio = music.locator("audio");

  const songInput = music.locator('input[type="file"]');
  await expect(songInput).toBeEnabled();
  await songInput.setInputFiles(song("lagu-1.mp3"));
  await expect(audio).toHaveAttribute("src", songUrl);
  const first = await audio.getAttribute("src");

  await page.goto(`/u/${slug}`);
  await expect(page.getByRole("button", { name: "Putar musik" })).toBeVisible();

  // "Ganti lagu": only the new file stays in storage.
  await page.goto(order);
  await expect(music.getByText("Ganti lagu")).toBeVisible();
  await songInput.setInputFiles(song("lagu-2.mp3"));
  await expect(audio).not.toHaveAttribute("src", first ?? "");
  await expect(audio).toHaveAttribute("src", songUrl);
  const second = (await audio.getAttribute("src")) ?? "";
  await expect
    .poll(() => world.musicFiles(id))
    .toEqual([second.split("/").at(-1)]);

  // "Hapus": the song and its file are gone.
  await music.getByRole("button", { name: "Hapus", exact: true }).click();
  await page.getByRole("button", { name: "Hapus lagu" }).click();
  await expect(music.getByText(/Belum ada lagu\./)).toBeVisible();
  await expect.poll(() => world.musicFiles(id)).toEqual([]);
});
