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
      const target = $(e).attr("src") || $(e).attr("href");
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
    if (width < 1024) await page.locator(".mobile > summary").click();
    await page.locator("nav:visible summary").press("Enter");
    await expect(page.locator("nav:visible details a").first()).toBeVisible();
  }
  await page.locator(".reviews button").last().click();
  await expect(page.locator(".reviews")).toContainText("2 / 3");
  await page.locator("main details summary").first().click();
  await expect(page.locator("main details[open] p").first()).toBeVisible();
  await page.evaluate(() => localStorage.setItem("theme", "dark"));
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.goto("/contact-us/");
  await expect(page.locator("form")).toContainText("unavailable");
});
