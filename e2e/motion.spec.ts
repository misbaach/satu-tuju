import { expect, test } from "@playwright/test";

/** A theme with ornaments and an opening screen. */
const THEME = "safir";

for (const viewport of [
  { width: 390, height: 780 },
  { width: 375, height: 667 },
]) {
  test(`the opening button is reachable in both versions (${viewport.width}x${viewport.height})`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    for (const path of [`/contoh/${THEME}`, `/contoh/${THEME}?motion=full`]) {
      await page.goto(path);
      await page.getByRole("button", { name: "Buka Undangan" }).click();
      await expect(
        page.getByRole("dialog", { name: "Sampul undangan" }),
      ).toHaveCount(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(viewport.width);
    }
  });
}

test("Full Motion reveals sections as the guest scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto(`/contoh/${THEME}?motion=full`);
  await expect(
    page.getByRole("link", { name: "Full Motion", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("link", { name: "Pesan paket Basic Full Motion" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Buka Undangan" }).click();
  // The page scrolls once the opening screen has lifted away.
  await expect(
    page.getByRole("dialog", { name: "Sampul undangan" }),
  ).toHaveCount(0);
  // Safir plays its scenes (safir-motion.tsx): the cover first, the rest on scroll.
  await expect(
    page.locator('[data-sf-scene="cover"][data-sf-play]'),
  ).toHaveCount(1);
  const before = await page.locator("[data-sf-play]").count();
  await page.mouse.wheel(0, 1300);
  await expect
    .poll(() => page.locator("[data-sf-play]").count())
    .toBeGreaterThan(before);
});

test("Standard Motion and reduced motion never hide content", async ({
  browser,
}) => {
  const standard = await browser.newPage();
  await standard.goto(`/contoh/${THEME}`);
  await expect(standard.locator("[data-motion-ready]")).toHaveCount(0);
  await standard.close();

  const context = await browser.newContext({ reducedMotion: "reduce" });
  const reduced = await context.newPage();
  await reduced.goto(`/contoh/${THEME}?motion=full`);
  await reduced.getByRole("button", { name: "Buka Undangan" }).click();
  await expect(reduced.locator("[data-motion-ready]")).toHaveCount(0);
  await expect(reduced.locator("[data-sf-ready]")).toHaveCount(0);
  await context.close();
});
