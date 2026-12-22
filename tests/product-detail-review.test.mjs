import { test } from "node:test";
import assert from "node:assert/strict";
import { extractProduct } from "../scripts/restgro-review-product-details.mjs";
test("capture gallery and full detail candidates without inventing stock", () => {
  const html =
    '<h1 class="product_title">Dispenser</h1><div class="summary"><div class="price">$679.00</div><p class="stock">4 in stock</p></div><div class="woocommerce-product-gallery__image"><a href="/uploads/a.webp"><img src="/thumb.webp"></a></div><div class="woocommerce-product-details__short-description"><p>Features</p><ul><li>Easy dispensing</li></ul></div><div id="tab-description"><p>Long description</p></div><table class="woocommerce-product-attributes"><tr><th>Condition</th><td>Seller Refurbished</td></tr></table>';
  const r = extractProduct(html, "https://restgro.com/product/demo/");
  assert.equal(r.key, "demo");
  assert.equal(r.price_label, "$679.00");
  assert.equal(r.availability_label, "4 in stock");
  assert.equal(r.gallery_urls[0], "https://restgro.com/uploads/a.webp");
  assert.equal(r.attributes[0].value, "Seller Refurbished");
  assert.equal(r.short_description_blocks[1].text, "Easy dispensing");
  assert.equal(r.description_blocks[0].text, "Long description");
  assert.equal(r.sku, null);
  assert.throws(() =>
    extractProduct("<h1>Not product</h1>", "https://restgro.com/product/demo/"),
  );
});

test("Woolentor H2, custom gallery/price/categories and variable-product data", () => {
  const html = `<div id="product-123" class="product type-product product_tag-corner-bakery">
    <h2 class="product_title entry-title">Wire shelving</h2>
    <div class="elementor-widget-wl-single-product-price"><p class="price">$99 – $229<span class="screen-reader-text">Price range</span></p></div>
    <div class="woolentor_product_categories_info"><span class="posted_in"><a href="/product-category/storage/shelving/">Shelving</a><a href="/product-category/kitchen/shelving/">Shelving</a></span></div>
    <div class="elementor-widget-wl-product-thumbnails-zoom-image"><div class="slider-for__item" data-src="/gallery/full.webp"><img src="/gallery/thumb.webp"></div><div class="slider-for__item slick-cloned" data-src="/gallery/clone.webp"></div></div>
    <div class="woocommerce-product-details__short-description"><p>Short description</p></div>
    <div id="tab-description"><ul><li>Detailed features</li></ul></div>
    <div id="tab-additional_information"><table class="woocommerce-product-attributes"><tr><th>Condition</th><td>Used</td></tr></table></div>
    <form class="variations_form" data-product_variations='[{"variation_id":124,"attributes":{"attribute_sizes":"Small"},"display_price":99,"is_in_stock":true,"availability_html":"<p>1 in stock</p>","image":{"url":"https://restgro.com/gallery/small.webp"}},{"variation_id":125,"attributes":{"attribute_sizes":"Large"},"display_price":229,"is_in_stock":false}]'><select name="attribute_sizes"><option value="">Choose</option><option value="Small">Small</option><option value="Large">Large</option></select></form>
    <div class="related products"><p class="price">$1</p><img src="/related.webp"></div>
  </div>`;
  const r = extractProduct(html, "https://restgro.com/product/shelving/");
  assert.equal(r.title, "Wire shelving");
  assert.equal(r.source_product_id, "123");
  assert.equal(r.price_label, "$99 – $229");
  assert.equal(r.availability_label, null);
  assert.equal(r.category_links.length, 2);
  assert.deepEqual(r.gallery_urls, ["https://restgro.com/gallery/full.webp"]);
  assert.deepEqual(r.tag_slugs, ["corner-bakery"]);
  assert.equal(r.attributes[0].value, "Used");
  assert.equal(r.variation_data_status, "embedded");
  assert.equal(r.variation_options[0].options.length, 2);
  assert.equal(r.variations[0].price, 99);
  assert.equal(r.variations[0].availability_label, "1 in stock");
  assert.equal(r.variations[1].is_in_stock, false);
  assert.equal(r.variations[1].image_url, null);
});
test("missing embedded variations are reported, not guessed", () => {
  const r = extractProduct(
    '<h2 class="product_title">Product</h2><form class="variations_form" data-product_variations="false"><select name="size"><option value="S">Small</option></select></form>',
    "https://restgro.com/product/demo/",
  );
  assert.equal(r.variation_data_status, "not-embedded");
  assert.equal(r.variation_options[0].options.length, 1);
  assert.equal(r.variations.length, 0);
});
test("mismatched canonical URL is rejected", () => {
  assert.throws(
    () =>
      extractProduct(
        '<link rel="canonical" href="https://restgro.com/product/other/"><h2 class="product_title">Wrong item</h2>',
        "https://restgro.com/product/demo/",
      ),
    /Canonical/,
  );
});

test("resume preserves unique successful records, defers earlier failures", async () => {
  const { prepareResume } =
    await import("../scripts/restgro-review-product-details.mjs");
  const urls = ["a", "b", "c", "d"].map(
    (x) => "https://restgro.com/product/" + x + "/",
  );
  const a = {
    source_url: urls[0],
    key: "a",
    title: "A",
    gallery_urls: ["image"],
  };
  const b = { source_url: urls[1], key: "b", title: "B" };
  const records = [
    { source_url: urls[1], error: "HTTP 500" },
    a,
    b,
    { source_url: urls[0], error: "timeout" },
    { source_url: urls[2], error: "HTTP 500" },
  ];
  const r = prepareResume(
    records.map((x) => JSON.stringify(x)).join("\n"),
    urls,
  );
  assert.deepEqual(r.successful, [a, b]);
  assert.deepEqual(r.failed, [urls[2]]);
  assert.deepEqual(r.pending, [urls[3], urls[2]]);
  assert.throws(() => prepareResume("{invalid", urls), /Invalid JSONL/);
  assert.throws(
    () =>
      prepareResume(
        JSON.stringify({
          source_url: "https://other.test/product/a/",
          error: "fail",
        }),
        urls,
      ),
    /Unknown/,
  );
});
test("transient HTTP failure retries once; 429 does not retry", async () => {
  const { fetchWithRetry } =
    await import("../scripts/restgro-review-product-details.mjs");
  const url = "https://restgro.com/product/test/";
  let attempts = 0;
  const delays = [];
  const result = await fetchWithRetry(url, {
    fetchImpl: async () =>
      ++attempts === 1
        ? new Response("", { status: 500 })
        : new Response("<h2>Good</h2>", {
            headers: { "content-type": "text/html" },
          }),
    wait: async (ms) => delays.push(ms),
  });
  assert.equal(result, "<h2>Good</h2>");
  assert.equal(attempts, 2);
  assert.deepEqual(delays, [15000]);
  attempts = 0;
  await assert.rejects(
    fetchWithRetry(url, {
      fetchImpl: async () => {
        attempts++;
        return new Response("", { status: 429 });
      },
      wait: async () => assert.fail("must not retry"),
    }),
    /HTTP 429/,
  );
  assert.equal(attempts, 1);
  attempts = 0;
  await assert.rejects(
    fetchWithRetry(url, {
      fetchImpl: async () => {
        attempts++;
        return new Response("", { status: 500 });
      },
      wait: async () => {},
    }),
    /HTTP 500/,
  );
  assert.equal(attempts, 2);
});
