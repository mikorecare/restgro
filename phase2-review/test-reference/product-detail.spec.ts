import { test, expect } from "@playwright/test";
const slug =
  "reconditioned-fetco-luxus-thermal-beverage-dispensers-for-sale-near-moultrie-ga";
const origin = "https://iisnwaemlyoqlamayrid.supabase.co";
const image =
  origin +
  "/storage/v1/object/public/catalog-media/products/ac3eea5ebe4f98ae6c82b7023f561a9391e8b6271133b0fe01dabf1ce612aae7.webp";
const second =
  origin +
  "/storage/v1/object/public/catalog-media/products/fe494c0b8d063b381af284eb157aefdd7c724c4399b6d68dcb95eb3f9b995b69.webp";
const variantImage =
  origin +
  "/storage/v1/object/public/catalog-media/products/variant-fixture.webp";
const term = {
  key: "blue",
  name: "Blue",
  sort_order: 0,
  catalog_attributes: {
    key: "color",
    name: "Type Color",
    is_global: true,
    sort_order: 0,
  },
};
const base = {
  id: "fixture-1",
  key: slug,
  name: "FETCO fixture",
  catalog_group: "equipment",
  catalog_visibility: "visible",
  product_kind: "variable",
  brands: { key: "fetco", name: "FETCO" },
  restgro_product_stock: "in_stock",
  product_attribute_values: [
    {
      is_visible: true,
      is_variation_option: true,
      sort_order: 0,
      catalog_attribute_terms: term,
    },
  ],
  product_variants: [
    {
      id: "v-blue",
      key: "blue",
      name: "Blue",
      sku: "BLUE",
      price_cents: 70000,
      price_verified: true,
      availability: "available",
      is_active: true,
      sort_order: 0,
      restgro_variant_stock: "out_of_stock",
      product_variant_images: [
        { src: variantImage, alt: "Blue view", sort_order: 0 },
      ],
      product_variant_attribute_values: [{ catalog_attribute_terms: term }],
    },
  ],
  price_min_cents: 67900,
  price_max_cents: 67900,
  price_verified: true,
  currency: "USD",
  product_statuses: { key: "available", name: "Available" },
  product_images: [
    { src: image, alt: "Front", sort_order: 0 },
    { src: second, alt: "Side", sort_order: 1 },
  ],
  product_placements: [{ placement: "shop-equipment", sort_order: 0 }],
  product_category_assignments: [
    { product_categories: { key: "beverage", name: "Beverage" } },
  ],
  product_tag_assignments: [],
  product_specifications: [
    { name: "Condition", value: "Seller Refurbished", sort_order: 0 },
  ],
  description_paragraphs: ["Example detailed description"],
};
test("shop links navigate to static and new-product detail routes", async ({
  page,
}) => {
  await page.route("**/rest/v1/**", async (route) => {
    const u = new URL(route.request().url());
    expect(route.request().method()).toBe("GET");
    expect(route.request().headers().authorization).toBeUndefined();
    const rows = [
      base,
      {
        ...base,
        id: "fixture-2",
        key: "newly-added-product",
        name: "New fixture",
        product_placements: [],
      },
    ];
    const key = u.searchParams.get("key");
    await route.fulfill({
      json:
        u.pathname.endsWith("/products") && u.searchParams.get("offset") === "0"
          ? rows.filter((p) => !key || key === "eq." + p.key)
          : [],
    });
  });
  await page.goto("/shop/");
  await page.getByLabel("Type Color", { exact: true }).selectOption("blue");
  await expect(
    page.getByRole("status").filter({ hasText: "2 matching products" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByRole("link", { name: "FETCO fixture", exact: true }).click();
  await expect(page).toHaveURL(new RegExp("/product/" + slug + "/$"));
  await expect(
    page.getByRole("heading", { level: 1, name: "FETCO fixture" }),
  ).toBeVisible();
  await expect(page.getByText("Seller Refurbished")).toBeVisible();
  await expect(page.getByText("$679.00").first()).toBeVisible();
  await page.getByRole("button", { name: "View image 2" }).click();
  await expect(page.locator(".rg-product-photo img")).toHaveAttribute(
    "src",
    second,
  );
  await page.getByLabel("Choose a variation").selectOption("v-blue");
  await expect(page.locator(".rg-product-photo img")).toHaveAttribute(
    "src",
    variantImage,
  );
  await expect(page.getByText("$700.00")).toBeVisible();
  await expect(page.locator(".rg-product-availability")).toHaveText(
    "Out of stock",
  );
  await page.getByRole("link", { name: /New fixture/ }).click();
  await expect(page).toHaveURL(/\/product\/\?key=newly-added-product/);
  await expect(
    page.getByRole("heading", { level: 1, name: "New fixture" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page
      .locator(".rg-product-detail")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBeTruthy();
});
