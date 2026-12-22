import { test, expect } from "@playwright/test";

test("About Us uses published Supabase team records and never local portraits", async ({ page }) => {
  const portrait = "https://iisnwaemlyoqlamayrid.supabase.co/storage/v1/object/public/catalog-media/team/fixture.webp";
  await page.route("**/rest/v1/team_members?*", async route => {
    const url = new URL(route.request().url());
    expect(url.searchParams.get("publication_status")).toBe("eq.published");
    expect(url.searchParams.get("order")).toBe("sort_order.asc,id.asc");
    await route.fulfill({json: url.searchParams.get("offset") === "0" ? [
      {id:"one",name:"Live team fixture",position:"Designer",bio:"Bio",photo_src:portrait},
      {id:"two",name:"Legacy photo fixture",position:"Designer",bio:"Bio",photo_src:"/assets/legacy.webp"},
    ] : []});
  });
  await page.route(portrait, route => route.fulfill({status: 200, contentType: "image/webp", body: ""}));
  await page.goto("/about-us/");
  const cards = page.locator(".rg-team-card");
  await expect(cards).toHaveCount(2);
  await expect(cards.first().locator("img")).toHaveAttribute("src", portrait);
  await expect(cards.nth(1).locator("img")).toHaveCount(0);
});

test("About Us does not expose stale team records when Supabase has no published rows", async ({ page }) => {
  await page.route("**/rest/v1/team_members?*", route => route.fulfill({json: []}));
  await page.goto("/about-us/");
  await expect(page.getByText("No published team members yet.")).toBeVisible();
  await expect(page.locator(".rg-team-card")).toHaveCount(0);
});
