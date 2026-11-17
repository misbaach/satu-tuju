import { expect, type Page, test } from "@playwright/test";
import { createWorld, type World } from "./fixtures";
import { signIn } from "./helpers";

// Most customers and guests are on a phone (the project's device is a Pixel 7). A page
// wider than the screen can be dragged sideways and taps land beside their target, so
// every main page is checked for it. The editor is left out: it is a desktop tool.
let world: World;

// Each test visits a dozen pages and waits for each to settle.
test.describe.configure({ timeout: 180_000 });

test.beforeAll(async () => {
  world = await createWorld();
});

test.afterAll(async () => {
  await world?.cleanup();
});

/**
 * The page's overflow, with the elements that stick out the furthest. Elements inside a
 * scrolling or clipping box that itself fits are left out: they are not the cause.
 */
async function overflowOf(page: Page, path: string): Promise<string | null> {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const extra = document.documentElement.scrollWidth - width;
    if (extra <= 0) return null;
    const sticksOut = (element: Element) =>
      element.getBoundingClientRect().right > width + 1;
    const clipped = (element: Element) => {
      for (let box = element.parentElement; box; box = box.parentElement) {
        if (box === document.body) return false;
        if (getComputedStyle(box).overflowX !== "visible" && !sticksOut(box)) {
          return true;
        }
      }
      return false;
    };
    const culprits = [...document.body.querySelectorAll<HTMLElement>("*")]
      .filter((element) => sticksOut(element) && !clipped(element))
      .sort(
        (a, b) =>
          b.getBoundingClientRect().right - a.getBoundingClientRect().right,
      )
      .slice(0, 3)
      .map((element) => {
        const name = element.tagName.toLowerCase();
        const text = (element.textContent ?? "").trim().slice(0, 30);
        const over = element.getBoundingClientRect().right - width;
        return `${name}${text ? ` "${text}"` : ""} (+${Math.round(over)}px)`;
      });
    return `${extra}px wider than the screen: ${culprits.join(", ") || "(a clipped box)"}`;
  });
}

/** Visits every path and reports all that overflow at once. */
async function expectNoOverflow(page: Page, paths: readonly string[]) {
  const problems: string[] = [];
  for (const path of paths) {
    const overflow = await overflowOf(page, path);
    if (overflow) problems.push(`${path}: ${overflow}`);
  }
  expect(problems).toEqual([]);
}

test("public pages and the invitation fit a phone screen", async ({ page }) => {
  await expectNoOverflow(page, [
    "/",
    "/paket",
    "/contoh",
    "/contoh/safir",
    "/masuk",
    "/daftar",
    "/masuk/lupa-password",
    "/privasi",
    "/syarat",
    `/u/${world.invitations.basic.slug}`,
  ]);
});

test("the customer's pages fit a phone screen", async ({ page }) => {
  await signIn(page, world.customer);
  const { basic, pro } = world.invitations;
  await expectNoOverflow(page, [
    "/akun",
    "/akun/paket",
    "/akun/pesanan",
    "/akun/pesanan/baru",
    `/akun/pesanan/${basic.orderId}`,
    `/akun/pesanan/${basic.orderId}/kuitansi`,
    "/akun/undangan",
    `/akun/undangan/${basic.slug}`,
    `/akun/undangan/${basic.slug}/tamu`,
    `/akun/undangan/${basic.slug}/rsvp`,
    `/akun/undangan/${pro.slug}`,
  ]);
});

test("the team's pages fit a phone screen", async ({ page }) => {
  await signIn(page, world.admin);
  const { pro } = world.invitations;
  const workspace = `/dashboard/undangan/${pro.id}`;
  await expectNoOverflow(page, [
    "/admin",
    "/admin/pesanan",
    "/admin/pesanan/baru",
    `/admin/pesanan/${pro.orderId}`,
    "/admin/undangan",
    `/admin/undangan/${pro.id}`,
    "/admin/perpustakaan",
    "/admin/perpustakaan/baru",
    `${workspace}/tamu`,
    `${workspace}/tamu/grup`,
    `${workspace}/tamu/jadwal`,
    `${workspace}/tamu/template`,
    `${workspace}/bagikan`,
  ]);
});
