import { test, expect, type Page } from "@playwright/test";
import media from "../src/config/catalog-media.json";

async function catalog(page: Page) {
  const src = media.origin + media.pathname + "card-fixture.webp";
  await page.route(src, route => route.fulfill({
    contentType: "image/svg+xml",
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="56" height="42"><rect width="56" height="42" fill="navy"/></svg>',
  }));
  await page.route("**/rest/v1/**", route => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("offset") !== "0") return route.fulfill({ json: [] });
    const table = url.pathname.split("/").pop();
    const brand = { key: "acme", name: "Acme" };
    const category = { key: "ovens", name: "Commercial ovens" };
    const rows = {
      products: ["Compact oven", "Commercial double deck convection oven with programmable controls"].map((name, id) => ({
        id: String(id), key: String(id), name, catalog_group: "equipment",
        brands: brand, product_statuses: { key: id ? "sold" : "available" },
        product_images: [{ src, sort_order: 1 }],
        product_category_assignments: [{ product_categories: category }],
        product_tag_assignments: [],
        product_placements: ["shop-equipment", "home-equipment"].map(placement => ({ placement, sort_order: id })),
      })),
      brands: [{ ...brand, id: "brand", brand_logos: [{ src }], brand_placements: [] }],
      product_categories: [{ ...category, id: "category", cover_image: src }],
    };
    return route.fulfill({ json: rows[table as keyof typeof rows] ?? [] });
  });
}

for (const width of [390, 1440]) {
  test("catalog photography, actions and keyboard preview at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await catalog(page);
    await page.goto("/shop/");
    const card = page.locator(".rg-shop-card").first();
    const image = card.locator("img");
    await image.scrollIntoViewIfNeeded();
    await image.evaluate(el => (el as HTMLImageElement).decode());
    await expect(image).toHaveCSS("object-fit", "contain");
    await expect(image).toHaveCSS("transform", "none");
    expect((await image.boundingBox())!.width).toBeLessThanOrEqual(56);
    await expect(page.locator(".rg-sold")).toHaveText("Sold");
    const actions = page.locator(".rg-shop-card .rg-card-actions");
    const [a, b] = await actions.evaluateAll(els => els.map(el => el.getBoundingClientRect().top));
    expect(Math.abs(a - b)).toBeLessThan(1);
    expect(a).toBeGreaterThan((await image.boundingBox())!.y + 42);
    await expect(card.getByRole("link")).toHaveAttribute("href", "/contact-us/?product=Compact%20oven");
    const trigger = card.getByRole("button", { name: "Preview Compact oven" });
    await trigger.focus();
    await expect(trigger).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await expect(card).toHaveCSS("transition-duration", "0s");
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await expect(card).toHaveCSS("color", "rgb(237, 247, 255)");
    await expect(page.locator(".rg-shop-category img")).toHaveCSS("object-fit", "contain");
    await page.getByRole("button", { name: "Shop Acme" }).press("Enter");
    await expect(page.locator(".rg-shop-filter")).toContainText("2 products");
    await page.getByText("Clear filters").press("Enter");
    await page.locator(".rg-shop-category").press("Enter");
    await expect(page.locator(".rg-shop-filter")).toContainText("2 products");
  });
}

test("home inventory retains the shared quick view and inquiry", async ({ page }) => {
  await catalog(page);
  await page.goto("/");
  const product = page.locator(".rg-products article").first();
  await product.getByRole("button", { name: "Preview Compact oven" }).press("Enter");
  const dialog = page.getByRole("dialog", { name: "Compact oven" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("link")).toHaveAttribute("href", "/contact-us/?product=Compact%20oven");
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});
