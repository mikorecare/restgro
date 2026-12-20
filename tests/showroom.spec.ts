import { test, expect, type Page } from "@playwright/test";
import { stops, products, services } from "../src/components/showroom/plan";
function monitor(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.on("console", (e) => {
    if (
      e.type() === "error" ||
      /hydration failed|encountered a script tag|module factory is not available/i.test(
        e.text(),
      )
    )
      errors.push(e.text());
  });
  return errors;
}
test("Back returns to the homepage and restores an open tour", async ({
  page,
}) => {
  const errors = monitor(page);
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.goto("/");
  const open = page.getByRole("button", { name: "Explore Our Showroom" });
  await expect(open).toBeVisible();
  await expect(open.locator("svg")).toHaveCount(1);
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.locator('.rg-hero a[href="/we-buy-equipment/"]').click();
  await expect(page).toHaveURL(/we-buy-equipment/);
  await page.goBack();
  await expect(open).toBeVisible();
  await page
    .locator("header")
    .first()
    .getByText("About Us", { exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/about-us/);
  await page.goBack();
  await expect(open).toBeVisible();
  await expect(open).toHaveClass(/walk-start/);
  await expect(open.locator("svg")).toHaveCount(1);
  await expect(page.locator("#showroom")).toHaveAttribute(
    "data-motion",
    "idle",
  );
  await expect(page.locator("html")).toHaveClass(/dark/);
  await open.click();
  await expect(page.locator(".walk")).toBeVisible();
  await page.locator(".walk select").selectOption("2");
  await page.locator(".walk-pin").first().click();
  await page.locator(".walk-product a").click();
  await expect(page).toHaveURL(/shop/);
  await page.goBack();
  await expect(page.locator(".walk select")).toHaveValue("2");
  if (await page.locator(".walk-product").isVisible())
    await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.locator(".walk")).toHaveCount(0);
  await expect(open).toBeFocused();
  await expect(page).toHaveURL("/");
  expect(errors).toEqual([]);
});
for (const width of [1440, 390])
  test("guided showroom " + width, async ({ browser }) => {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      hasTouch: width === 390,
    });
    const errors = monitor(page);
    await page.addInitScript(() => {
      if ("speechSynthesis" in window)
        window.speechSynthesis.speak = (line) => {
          document.body.dataset.spoken = line.text;
        };
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("#showroom canvas,#showroom video")).toHaveCount(
      0,
    );
    await expect(page.locator(".rg-hero-scene img")).toHaveJSProperty(
      "complete",
      true,
    );
    await page
      .locator(".rg-hero")
      .screenshot({ path: "test-results/hero-" + width + ".jpg" });
    await page.getByRole("button", { name: "Explore Our Showroom" }).click();
    await expect(page.locator(".walk")).toBeVisible();
    await expect(page.locator("#showroom")).toHaveAttribute(
      "data-motion",
      "idle",
    );
    await expect(page.locator(".walk-welcome .walk-matt")).toContainText(
      "Welcome to RestGro",
    );
    await expect(page.locator(".walk-welcome .walk-coolio")).toContainText(
      "Tap a label",
    );
    const tour = page.locator(".walk"),
      nav = tour.locator("select");
    for (let i = 0; i < stops.length; i++) {
      await expect(nav).toHaveValue(String(i), { timeout: 10000 });
      await expect
        .poll(() =>
          tour
            .locator(".walk-frame img")
            .evaluate((e) => (e as HTMLImageElement).naturalWidth),
        )
        .toBeGreaterThan(0);
      await expect(tour.locator("video")).toHaveCount(0);
      expect(await tour.evaluate((e) => e.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      if (i === 1) {
        await expect(tour.locator(".walk-coolio")).toContainText("Swipe");
        await tour
          .locator(".walk-coolio")
          .evaluate((el) =>
            Promise.all(el.getAnimations().map((a) => a.finished)).then(
              () => {},
            ),
          );
      }
      await page.screenshot({
        path: "test-results/" + stops[i].file + "-" + width + ".jpg",
      });
      if (i === 1)
        await expect(page.locator("body")).not.toHaveAttribute(
          "data-spoken",
          /Welcome to RestGro/,
        );

      for (const p of products.filter((p) => p.zone === i)) {
        const pin = tour.locator('.walk-pin[aria-label="' + p.label + '"]');
        if (width === 390) await pin.tap();
        else await pin.click();
        await expect(tour.locator(".walk-product h3")).toHaveText(
          p.record.name,
        );
        await expect(tour.locator(".walk-product img")).toHaveAttribute(
          "src",
          p.record.image,
        );
        await tour.getByLabel("Close product").click();
      }
      for (const s of services.filter((s) => s.zone === i)) {
        const pin = tour.locator('.walk-pin[aria-label="' + s.text + '"]');
        await expect(pin.locator("span")).toBeVisible();
        if (width === 390) await pin.tap();
        else await pin.click();
        await expect(tour.locator(".walk-destination a")).toHaveAttribute(
          "href",
          s.href,
        );
        await tour.getByLabel("Close preview").click();
      }
      if (i === 6) break;
      if (i === 0) await tour.locator(".walk-tag").click();
      else await tour.locator(".walk-controls .walk-primary").click();
      await expect(tour.locator("video")).toHaveJSProperty("muted", true);
      await expect(tour.locator("video.playing")).toBeVisible({
        timeout: 4000,
      });
    }
    await tour.getByLabel("Return to entrance").click();
    await expect(tour.locator("video")).toHaveAttribute(
      "src",
      /brands-to-entrance/,
    );
    await expect(nav).toHaveValue("0", { timeout: 9000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await tour.locator(".walk-tag").click();
    await expect(nav).toHaveValue("1");
    await expect(tour.locator("video")).toHaveCount(0);
    await tour.getByText("Exit", { exact: false }).first().click();
    await expect(tour).toHaveCount(0);
    await expect(page.locator(".walk-start")).toBeFocused();
    expect(errors).toEqual([]);
    await page.close();
  });

test("tour stays inline, scrolls to both homepage sections and preserves the stop", async ({
  page,
}) => {
  await page.goto("/#showroom/studio");
  const tour = page.locator(".walk");
  await expect(tour).toBeVisible();
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  for (const [key, url] of [
    ["equipment", "/shop/"],
    ["services", "/services/"],
  ]) {
    const section = page.locator("#" + key);
    await tour.locator('a[href="#' + key + '"]').click();
    await expect(section).toBeFocused();
    await expect
      .poll(() =>
        section.evaluate((el) => Math.round(el.getBoundingClientRect().top)),
      )
      .toBeLessThan(90);
    await expect(section.locator(".rg-more")).toHaveAttribute("href", url);
    await expect(page).toHaveURL(/#showroom\/studio$/);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(tour.locator("select")).toHaveValue("4");
  }
});

test("an ended clip holds until its actual destination picture has decoded", async ({
  page,
}) => {
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/showroom/reception.webp", async (route) => {
    await hold;
    await route.continue();
  });
  await page.goto("/#showroom/entrance");
  const stage = page.locator(".walk-stage");
  await stage.locator(".walk-tag").click();
  const video = stage.locator("video");
  await expect(video).toHaveJSProperty("ended", true, { timeout: 12000 });
  await expect(video).toHaveCSS("opacity", "1");
  const incoming = stage.locator(".incoming img");
  const picture = await incoming.elementHandle();
  expect(await incoming.boundingBox()).toEqual(await video.boundingBox());
  await expect(incoming).toHaveJSProperty("complete", false);
  release();
  await expect(video).toHaveCount(0);
  expect(
    await picture!.evaluate(
      (img) => img.isConnected && (img as HTMLImageElement).naturalWidth > 0,
    ),
  ).toBe(true);
  await expect(page.locator(".walk select")).toHaveValue("1", {
    timeout: 9000,
  });
});

test("skip and playback failures both reach their destination", async ({
  page,
}) => {
  await page.goto("/#showroom/entrance");
  const tour = page.locator(".walk");
  const nav = tour.locator("select");
  await tour.locator(".walk-tag").click();
  await tour.getByRole("button", { name: /Skip transition/ }).click();
  await expect(nav).toHaveValue("1");
  await page.route("**/*.mp4", (route) => route.abort());
  await tour.locator(".walk-tag").click();
  await expect(nav).toHaveValue("2");
  await expect(tour.locator("video")).toHaveCount(0);
  await expect(tour.locator(".walk-frame img")).toHaveJSProperty(
    "complete",
    true,
  );
});

test("the return route plays its own clips and multi-stop skips go to the chosen room", async ({
  page,
}) => {
  const errors = monitor(page);
  await page.goto("/#showroom/equipment");
  const tour = page.locator(".walk"),
    nav = tour.locator("select");
  await tour.getByRole("button", { name: "Previous stop" }).click();
  await expect(tour.locator("video.playing")).toHaveAttribute(
    "src",
    "/showroom/equipment-to-reception.mp4",
  );
  await expect(nav).toHaveValue("1", { timeout: 9000 });
  await nav.selectOption("5");
  await expect(tour.locator("video.playing")).toHaveAttribute(
    "src",
    "/showroom/reception-to-entrance.mp4",
  );
  await tour.getByRole("button", { name: /Skip transition/ }).click();
  await expect(nav).toHaveValue("5");
  await expect(tour.locator("video")).toHaveCount(0);
  await expect(page).toHaveURL(/#showroom\/delivery$/);
  expect(errors).toEqual([]);
});
