import { expect, test } from "@playwright/test";

test("Safir: the Dani & Rinita example opens from its envelope with its photos", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contoh/safir?nama=Bapak%20Hendra");
  // The monogram seal and the guest's name are on the envelope.
  await expect(page.getByText("D&R")).toBeVisible();
  await page.getByRole("button", { name: "Buka Undangan" }).click();

  await expect(page.locator("#cover-1 h1")).toContainText("Dani & Rinita");
  // Photos ship with the app in public/images/Dani & Rinita.
  const gallery = page.locator("#gallery-1 img");
  await expect(gallery).toHaveCount(6);
  await gallery.last().scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          [...document.images].filter(
            (image) => image.complete && image.naturalWidth === 0,
          ).length,
      ),
    )
    .toBe(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
