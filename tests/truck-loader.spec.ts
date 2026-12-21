import { test, expect } from "@playwright/test";

test("Shop keeps one truck pending, reports errors, retries and handles empty results", async ({
  page,
}) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  let attempt = 0;
  await page.route("**/rest/v1/**", async (route) => {
    const url = new URL(route.request().url());
    if (
      url.pathname.endsWith("/products") &&
      url.searchParams.get("offset") === "0"
    ) {
      attempt++;
      if (attempt === 1) {
        await pending;
        return route.fulfill({ status: 503, json: [] });
      }
      if (attempt === 2)
        return route.fulfill({
          json: [
            {
              id: "1",
              key: "oven",
              name: "Loader test oven",
              catalog_group: "equipment",
              product_images: [],
              product_category_assignments: [],
              product_tag_assignments: [],
              product_placements: [
                { placement: "shop-equipment", sort_order: 1 },
              ],
            },
          ],
        });
    }
    return route.fulfill({ json: [] });
  });
  await page.goto("/shop/");
  const results = page.locator(".rg-shop-results");
  const truck = results.locator("[role=status] svg");
  await expect.poll(() => attempt).toBe(1);
  await expect(truck).toHaveCount(1);
  await expect(results.getByRole("status")).toContainText("Loading products…");
  await expect
    .poll(() =>
      truck.evaluate((el) => el.getAnimations({ subtree: true }).length),
    )
    .toBe(4);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() =>
      truck.evaluate((el) => el.getAnimations({ subtree: true }).length),
    )
    .toBe(0);
  await expect(truck).toBeVisible();
  release();
  await expect(results).toContainText("Unable to load products");
  await expect(truck).toHaveCount(0);
  await results.getByRole("button", { name: "Try again" }).click();
  await expect(results).toContainText("Loader test oven");
  await expect(results).toContainText("No published categories yet.");
  await expect(results).toContainText("No published brands yet.");
  await expect(truck).toHaveCount(0);
  await page.reload();
  await expect(results).toContainText("No published products yet.");
  await expect(truck).toHaveCount(0);
});

