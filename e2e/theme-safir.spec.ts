import { expect, test } from "@playwright/test";

test("Safir: the Angga & Anggi example opens from its envelope with its photos", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contoh/safir?nama=Bapak%20Hendra");
  // The monogram seal and the guest's name are on the envelope.
  await expect(page.getByText("A&A")).toBeVisible();
  await page.getByRole("button", { name: "Buka Undangan" }).click();

  await expect(page.locator("#cover-1 h1")).toContainText("Angga & Anggi");
  await expect(
    page.getByRole("heading", { level: 2, name: "Galeri Foto" }),
  ).toBeVisible();
  // Photos ship with the app in public/images/safir: the gallery's two photos, once each.
  const gallery = page.locator("#gallery-1 .sf-gallery-photo img");
  await expect(gallery).toHaveCount(2);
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
