import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { load } from "cheerio";
test("exported pages and links", async ({ page }) => {
  const errors: string[] = [];
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  for (const [, path] of fs
    .readFileSync("out/sitemap.xml", "utf8")
    .matchAll(/<loc>https:\/\/restgro.com([^<]+)/g)) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator("main")).toBeVisible();
    const $ = load(fs.readFileSync("out" + path + "index.html"));
    $("img,a").each((_, e) => {
      const target = ($(e).attr("src") || $(e).attr("href"))?.split(/[?#]/)[0];
      if (target?.startsWith("/"))
        expect(
          fs.existsSync(
            "out" + target + (target.endsWith("/") ? "index.html" : ""),
          ),
          target,
        ).toBe(true);
    });
  }
  await page.locator("header img").first().click();
  await expect(page).toHaveURL("/");
  expect(errors).toEqual([]);
  expect((await page.goto("/unlisted-page/"))?.status()).toBe(404);
});
test("responsive controls", async ({ page }) => {
  for (const width of [360, 390, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      String(width),
    ).toBeLessThanOrEqual(width);
    await page.screenshot({ path: "test-results/" + width + ".jpg" });
    if (await page.getByLabel("Navigation menu").isVisible()) {
      await page.getByLabel("Navigation menu").click();
      await page.locator(".rg-mobile-services:visible summary").press("Enter");
      await expect(
        page.locator(".rg-mobile-services:visible a").first(),
      ).toBeVisible();
    } else {
      await page.locator("header .rg-mega-trigger").first().press("Enter");
      await expect(
        page.locator("header .rg-mega-panel a").first(),
      ).toBeVisible();
    }
  }
  await page.keyboard.press("Escape");
  await expect(page.locator("header .rg-mega-panel").first()).toBeHidden();
  await page
    .getByLabel("Next testimonial")
    .evaluate((e) =>
      e.scrollIntoView({ block: "center", behavior: "instant" }),
    );
  await page.getByLabel("Next testimonial").click();
  await expect(page.locator(".rg-reviews figure").nth(1)).toBeVisible();
  await page
    .locator(".rg-faq details summary")
    .nth(1)
    .evaluate((e) =>
      e.scrollIntoView({ block: "center", behavior: "instant" }),
    );
  await page.locator(".rg-faq details summary").nth(1).click();
  await expect(
    page.locator(".rg-faq details").nth(1).locator("p"),
  ).toBeVisible();
  await page.evaluate(() => localStorage.setItem("theme", "dark"));
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.goto("/contact-us/");
  await expect(page.locator("form")).toContainText("unavailable");
});
