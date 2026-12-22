import { test, expect, type Page } from "@playwright/test";
import { stops, products, services } from "../src/components/showroom/plan";
import catalogMedia from "../src/config/catalog-media.json";

// The showroom plan contains stable keys/labels only. Return distinct,
// deterministic product records from the mocked public REST endpoint.
const showroomProducts = products.map((pin) => ({
  id: "showroom-test-" + pin.id,
  key: pin.productKey,
  name: "Test catalog: " + pin.label,
  catalog_group: pin.zone === 2 ? "new" : "equipment",
  currency: "USD",
  price_min_cents: null,
  price_max_cents: null,
  price_verified: false,
  product_types: null,
  product_statuses: null,
  brands: null,
  product_images: [{
    src: catalogMedia.origin + catalogMedia.pathname + "products/showroom-test-" + pin.id + ".webp",
    alt: pin.label,
    sort_order: 0,
  }],
  product_placements: [],
  product_category_assignments: [],
  product_tag_assignments: [],
}));

async function mockPublicCatalog(page: Page) {
  // Keep UI regression tests independent of publication state and network access.
  const headers = {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "apikey, accept",
  };
  await page.route((url) => url.pathname.startsWith("/rest/v1/"), async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers });
      return;
    }
    if (url.origin !== catalogMedia.origin || request.method() !== "GET") {
      await route.fulfill({ status: 400, headers, json: { error: "Unexpected catalog request" } });
      return;
    }
    const table = url.pathname.split("/").pop();
    if (table === "products" && url.searchParams.get("publication_status") !== "eq.published") {
      await route.fulfill({ status: 400, headers, json: { error: "Missing publication filter" } });
      return;
    }
    const offset = Number(url.searchParams.get("offset") ?? 0);
    const limit = Number(url.searchParams.get("limit") ?? 200);
    const rows = table === "products" ? showroomProducts : [];
    await route.fulfill({ status: 200, headers, json: rows.slice(offset, offset + limit) });
  });
  // Serve existing local WebP bytes at simulated storage URLs, without
  // adding assets or depending on the actual Supabase bucket.
  await page.route(
    (url) => showroomProducts.some((record) => record.product_images[0].src === url.href),
    async (route) => {
      const record = showroomProducts.find((item) => item.product_images[0].src === route.request().url())!;
      const picture = record.catalog_group === "new" ? "equipment" : "used";
      await route.fulfill({ path: "public/showroom/" + picture + "-960.webp", contentType: "image/webp" });
    },
  );
}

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
  await mockPublicCatalog(page);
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
  test("guided showroom " + width, async ({ browser, baseURL }) => {
    const page = await browser.newPage({
      baseURL,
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
    await mockPublicCatalog(page);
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
        const record = showroomProducts.find((item) => item.key === p.productKey)!;
        const preview = tour.locator(".walk-product");
        await expect(preview.locator("h3")).toHaveText(record.name);
        const image = preview.locator("img");
        await expect(image).toHaveAttribute("src", record.product_images[0].src);
        await expect.poll(() =>
          image.evaluate((element) => (element as HTMLImageElement).naturalWidth),
        ).toBeGreaterThan(0);
        await expect(preview.locator("a")).toHaveAttribute("href", "/shop/");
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
  await mockPublicCatalog(page);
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
  await mockPublicCatalog(page);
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
  await mockPublicCatalog(page);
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
  await mockPublicCatalog(page);
  await page.goto("/#showroom/equipment");
  const tour = page.locator(".walk"),
    nav = tour.locator("select");
  await tour.getByRole("button", { name: /Previous stop/ }).click();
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

for (const width of [1440, 390, 320]) {
  test("showroom navigation fits the scene at " + width + "px", async ({ browser, baseURL }) => {
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: width < 761 ? 844 : 900 },
      hasTouch: width < 761,
      reducedMotion: "reduce",
    });
    await mockPublicCatalog(page);
    await page.goto("/#showroom/equipment");
    const tour = page.locator(".walk");
    const stage = tour.locator(".walk-stage");
    const back = tour.getByRole("button", { name: "Previous stop: Reception" });
    const next = tour.getByRole("button", { name: "Next stop: Reconditioned equipment" });
    const exit = tour.getByRole("button", { name: "Exit showroom" });
    await expect(back).toBeVisible();
    await expect(next).toBeVisible();
    await expect(exit).toBeVisible();
    const [left, right, close, frame, bounds] = await Promise.all([
      back.boundingBox(), next.boundingBox(), exit.boundingBox(),
      tour.locator(".walk-frame").boundingBox(), stage.boundingBox(),
    ]);
    expect(left && right && close && frame && bounds).toBeTruthy();
    expect(left!.x).toBeLessThan(right!.x);
    expect(right!.x + right!.width).toBeLessThanOrEqual(width + 1);
    if (width <= 760) {
      expect(Math.abs(left!.y - right!.y)).toBeLessThan(2);
      expect(Math.abs(right!.y - close!.y)).toBeLessThan(2);
      expect(left!.y).toBeGreaterThanOrEqual(frame!.y + frame!.height - 1);
      expect(frame!.width).toBeCloseTo(bounds!.width, 0);
      expect(close!.x + close!.width).toBeLessThanOrEqual(width + 1);
    } else {
      expect(left!.y).toBeGreaterThan(bounds!.y);
      expect(right!.y + right!.height).toBeLessThan(bounds!.y + bounds!.height);
      expect(left!.x).toBeLessThan(width / 4);
      expect(right!.x + right!.width).toBeGreaterThan(width * 3 / 4);
    }
    await next.click();
    await expect(tour).toHaveAttribute("data-stop", "used");
    await tour.getByRole("button", { name: "Previous stop: New equipment" }).click();
    await expect(tour).toHaveAttribute("data-stop", "equipment");
    await exit.click();
    await expect(tour).toHaveCount(0);
    await page.close();
  });
}
