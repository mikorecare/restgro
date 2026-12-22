// Review-only legacy WooCommerce scan. Requires Node 20+ and existing cheerio.
// No database, storage, or website writes. Do not run against the replacement site.
import fs from "node:fs";
import path from "node:path";
import { load } from "cheerio";
import { pathToFileURL } from "node:url";
const clean = (s) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim();
const distinct = (items) => [...new Set(items.filter(Boolean))];
export function extractProduct(html, url) {
  const $ = load(html);
  const pageTitle = clean($("title").first().text());
  const root = $(".product.type-product[id^='product-']").first();
  const scope = (selector) => (root.length ? root.find(selector) : $(selector));
  const heading = clean(scope(".product_title").first().text());
  const canonical = $("link[rel=canonical]").attr("href");
  if (
    canonical &&
    new URL(canonical, url).pathname.replace(/\/$/, "") !==
      new URL(url).pathname.replace(/\/$/, "")
  )
    throw Error(
      "Canonical product URL differs from requested URL; manual identity review required.",
    );

  if (!heading)
    throw Error(
      "No WooCommerce .product_title; title=" +
        JSON.stringify(pageTitle.slice(0, 160)) +
        "; headings=" +
        JSON.stringify(
          $("h1,h2")
            .slice(0, 4)
            .map((_, el) => clean($(el).text()).slice(0, 100))
            .get(),
        ),
    );
  const key = new URL(url).pathname.split("/").filter(Boolean)[1];
  const blocks = (selector) =>
    scope(selector)
      .find("p,li,h2,h3,h4")
      .map((_, el) => ({ type: el.tagName, text: clean($(el).text()) }))
      .get()
      .filter((x) => x.text);
  const absolute = (s) => {
    if (typeof s !== "string" || !s.trim()) return null;
    try {
      const u = new URL(s, url);
      return u.protocol === "https:" && !u.username && !u.password
        ? u.href
        : null;
    } catch {
      return null;
    }
  };
  const photos = distinct(
    scope(
      ".woocommerce-product-gallery__image, .elementor-widget-wl-product-thumbnails-zoom-image .slider-for__item:not(.slick-cloned)",
    )
      .map((_, el) =>
        absolute(
          $(el).attr("data-src") ||
            ($(el).attr("data-thumb") && $(el).find("a").attr("href")) ||
            $(el).find("img").attr("data-large_image") ||
            $(el).find("a").attr("href") ||
            $(el).find("img").attr("src"),
        ),
      )
      .get(),
  );
  const attributes = scope(
    ".woocommerce-product-attributes tr, .shop_attributes tr",
  )
    .map((_, el) => ({
      name: clean($(el).find("th").text()),
      value: clean($(el).find("td").text()),
    }))
    .get()
    .filter((x) => x.name && x.value);
  const uniqueAttrs = [...new Map(attributes.map((x) => [x.name, x])).values()];
  const structured = [];
  function walk(v) {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") {
      if ([v["@type"]].flat().includes("Product"))
        structured.push({
          name: v.name,
          sku: v.sku,
          brand: v.brand,
          offers: v.offers,
          description: v.description,
          image: v.image,
        });
      if (v["@graph"]) walk(v["@graph"]);
    }
  }
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      walk(JSON.parse($(el).text()));
    } catch {}
  });
  const categoryLinks = scope(
    ".posted_in a, .woolentor_product_categories_info a",
  )
    .map((_, el) => ({
      name: clean($(el).text()),
      source_url: absolute($(el).attr("href")),
    }))
    .get()
    .filter(
      (x) =>
        x.name &&
        x.source_url &&
        new URL(x.source_url).pathname.startsWith("/product-category/"),
    );
  const categories = [
    ...new Map(categoryLinks.map((x) => [x.source_url, x])).values(),
  ];
  const variationForm = scope("form.variations_form").first();
  const variationOptions = variationForm
    .find("select")
    .map((_, el) => ({
      name: $(el).attr("name") || $(el).attr("id"),
      options: $(el)
        .find("option")
        .map((_, opt) =>
          $(opt).attr("value")
            ? { value: $(opt).attr("value"), label: clean($(opt).text()) }
            : null,
        )
        .get(),
    }))
    .get();
  let variations = [];
  let variationDataStatus = variationForm.length
    ? "not-embedded"
    : "not-variable";
  if (variationForm.length) {
    try {
      const raw = JSON.parse(
        variationForm.attr("data-product_variations") || "null",
      );
      if (Array.isArray(raw)) {
        variations = raw.map((v) => ({
          source_variation_id: v.variation_id ?? null,
          attributes: v.attributes ?? {},
          price: v.display_price ?? null,
          regular_price: v.display_regular_price ?? null,
          sku: v.sku || null,
          is_in_stock: v.is_in_stock ?? null,
          availability_label:
            clean(load(v.availability_html || "").text()) || null,
          image_url: absolute(
            v.image?.full_src || v.image?.url || v.image?.src,
          ),
          description:
            clean(load(v.variation_description || "").text()) || null,
          dimensions: v.dimensions ?? null,
          weight: v.weight || null,
        }));
        variationDataStatus = variations.length ? "embedded" : "empty";
      }
    } catch {
      variationDataStatus = "invalid-json";
    }
  }
  const schemaPhotos = structured
    .filter((x) => clean(x.name) === heading)
    .flatMap((x) =>
      [x.image]
        .flat()
        .map((i) =>
          absolute(typeof i === "string" ? i : i?.url || i?.contentUrl),
        ),
    );
  const price = scope(
    ".elementor-widget-wl-single-product-price .price, .summary .price",
  ).first();
  // The accessibility announcement duplicates the visible range; keep the displayed text only.
  price.find(".screen-reader-text").remove();
  const stockLabels = distinct(
    scope(".elementor-widget-wl-single-product-stock .stock, .summary .stock")
      .map((_, el) => clean($(el).text()))
      .get(),
  );
  const tagLinks = scope(
    ".tagged_as a, .elementor-widget-wl-single-product-tags a",
  )
    .map((_, el) => clean($(el).text()))
    .get();
  const tagSlugs = (root.attr("class") || "")
    .split(/\s+/)
    .filter((x) => x.startsWith("product_tag-"))
    .map((x) => x.slice(12));
  return {
    key,
    source_url: url,
    source_product_id: root.attr("id")?.replace(/^product-/, "") || null,
    fetched_at: new Date().toISOString(),
    title: heading,
    price_label: clean(price.text()) || null,
    availability_label: stockLabels[0] || null,
    availability_labels: stockLabels,
    sku:
      clean(
        scope(
          ".product_meta .sku, .elementor-widget-wl-single-product-sku .sku",
        )
          .first()
          .text(),
      ) ||
      structured.find((x) => x.sku)?.sku ||
      null,
    categories: distinct(categories.map((x) => x.name)),
    category_links: categories,
    tags: distinct(tagLinks),
    tag_slugs: distinct(tagSlugs),
    variation_options: variationOptions,
    variation_data_status: variationDataStatus,
    variations,
    short_description_blocks: blocks(
      ".woocommerce-product-details__short-description",
    ),
    description_blocks: blocks("#tab-description"),
    gallery_urls: photos.length ? photos : distinct(schemaPhotos),
    attributes: uniqueAttrs,
    structured_product_candidates: structured,
    related_urls: distinct(
      scope(
        ".related.products a.woocommerce-LoopProduct-link, .elementor-widget-wl-product-related a[href*='/product/']",
      )
        .map((_, el) => absolute($(el).attr("href")))
        .get(),
    ),
  };
}
function baseline() {
  const seed = JSON.parse(
    fs.readFileSync("supabase/seed-data/products.json", "utf8"),
  );
  const inventory = fs.readFileSync("docs/route-inventory.md", "utf8");
  const urls = distinct(
    [
      ...inventory.matchAll(/https:\/\/restgro\.com\/product\/[a-z0-9_-]+\//g),
    ].map((m) => m[0]),
  );
  const map = new Map(
    urls.map((url) => [new URL(url).pathname.split("/")[2], url]),
  );
  return { seed, urls, map };
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export function prepareResume(text, urls) {
  const known = new Set(urls);
  const successful = new Map();
  const failed = new Set();
  for (const [index, line] of text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .entries()) {
    if (!line.trim()) continue;
    let r;
    try {
      r = JSON.parse(line);
    } catch {
      throw Error(
        "Invalid JSONL at line " + (index + 1) + "; original report untouched.",
      );
    }
    if (!r || typeof r !== "object" || !known.has(r.source_url))
      throw Error(
        "Unknown or missing source URL at line " +
          (index + 1) +
          "; verify report and inventory.",
      );
    if (r.error) {
      if (!successful.has(r.source_url)) failed.add(r.source_url);
      continue;
    }
    if (
      typeof r.title !== "string" ||
      !r.title.trim() ||
      r.key !== new URL(r.source_url).pathname.split("/")[2]
    )
      throw Error("Invalid successful record at line " + (index + 1));
    successful.set(r.source_url, r);
    failed.delete(r.source_url);
  }
  const pending = [
    ...urls.filter((url) => !successful.has(url) && !failed.has(url)),
    ...urls.filter((url) => failed.has(url)),
  ];
  return { successful: [...successful.values()], failed: [...failed], pending };
}
async function fetchLegacy(url, fetchImpl = fetch) {
  const response = await fetchImpl(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(30000),
    headers: { "User-Agent": "RestGro-content-review/1.0" },
  });
  if (!response.ok) {
    const error = Error(
      "HTTP " +
        response.status +
        (response.status >= 300 && response.status < 400
          ? " (redirect requires manual review)"
          : ""),
    );
    error.status = response.status;
    throw error;
  }
  if (!response.headers.get("content-type")?.includes("text/html"))
    throw Error("Expected HTML");
  const text = await response.text();
  if (text.length > 8_000_000) throw Error("Response too large");
  return text;
}
export async function fetchWithRetry(
  url,
  { fetchImpl = fetch, wait = sleep, onRetry = () => {} } = {},
) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetchLegacy(url, fetchImpl);
    } catch (e) {
      const retryable =
        [500, 502, 503, 504].includes(e.status) ||
        ["TimeoutError", "AbortError"].includes(e.name) ||
        e instanceof TypeError;
      if (!retryable || attempt >= 2) throw e;
      onRetry(e);
      await wait(15000);
    }
  }
}
async function main() {
  const { seed, urls, map } = baseline();
  const flag = process.argv[2] || "plan";
  const result = {
    seed_count: seed.length,
    source_urls: urls.length,
    matched: seed.filter((x) => map.has(x.key)).length,
    inventory_only: urls.filter(
      (url) => !seed.some((x) => x.key === new URL(url).pathname.split("/")[2]),
    ),
    seed_without_exact_url: seed
      .filter((x) => !map.has(x.key))
      .map((x) => ({ key: x.key, name: x.name })),
  };
  if (flag === "plan") {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  const resume = flag === "resume" || flag === "resume-plan";
  if (!resume && flag !== "scan")
    throw Error(
      "Use plan, scan [exact-product-key], resume-plan <report.jsonl>, or resume <report.jsonl>",
    );
  const key = resume ? undefined : process.argv[3];
  if (resume && !process.argv[3])
    throw Error("Provide the path of the existing JSONL report.");
  const prior = resume
    ? prepareResume(fs.readFileSync(process.argv[3], "utf8"), urls)
    : { successful: [], failed: [], pending: urls };
  const selected = key ? [map.get(key)].filter(Boolean) : prior.pending;
  if (key && !selected.length)
    throw Error("No exact legacy URL. Resolve this product manually.");
  if (resume) {
    console.log(
      "Resume plan:",
      JSON.stringify(
        {
          total: urls.length,
          preserved_successful: prior.successful.length,
          previously_failed: prior.failed.length,
          not_yet_scanned: prior.pending.length - prior.failed.length,
          remaining: prior.pending.length,
        },
        null,
        2,
      ),
    );
    if (flag === "resume-plan") return;
  }
  if (!selected.length) {
    console.log("No remaining URLs. Existing report is complete.");
    return;
  }
  const delay = Number(process.env.RESTGRO_SCAN_DELAY_MS || 3000);
  if (!Number.isFinite(delay) || delay < 3000 || delay > 60000)
    throw Error("RESTGRO_SCAN_DELAY_MS must be 3000–60000.");
  const dir = path.resolve("../restgro-product-review");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(
    dir,
    "scan-" + new Date().toISOString().replaceAll(":", "-") + ".jsonl",
  );
  // A fresh cumulative report preserves successes and the entire original file.
  fs.writeFileSync(
    file,
    prior.successful.map((r) => JSON.stringify(r) + "\n").join(""),
    { flag: "wx" },
  );
  console.log("Review-only scan:", file);
  let consecutiveErrors = 0;
  const completed = [];
  for (let i = 0; i < selected.length; i++) {
    const url = selected[i];
    let record,
      stopImmediately = false;
    try {
      record = extractProduct(
        await fetchWithRetry(url, {
          onRetry: (e) =>
            console.log(
              "Transient request failure (" +
                e.message +
                "); retrying once in 15 seconds:",
              url,
            ),
        }),
        url,
      );
    } catch (e) {
      record = {
        source_url: url,
        error: e.message,
        http_status: e.status ?? null,
        fetched_at: new Date().toISOString(),
      };
      stopImmediately = [401, 403, 429].includes(e.status);
    }
    fs.appendFileSync(file, JSON.stringify(record) + "\n");
    completed.push(record);
    console.log(i + 1 + "/" + selected.length, record.error ?? record.title);
    if (record.error) consecutiveErrors++;
    else consecutiveErrors = 0;
    if (stopImmediately || consecutiveErrors >= 3) {
      console.error(
        stopImmediately
          ? "Stopped on access denial or rate limit; do not retry until resolved."
          : "Stopped after 3 consecutive failures. Inspect the saved report before continuing.",
      );
      process.exitCode = 1;
      break;
    }
    if (key && !record.error) console.log(JSON.stringify(record, null, 2));
    if (i + 1 < selected.length) await sleep(delay);
  }
  console.log("Review-only scan:", file);
  const newSuccess = completed.filter((r) => !r.error).length;
  const newFailures = completed.length - newSuccess;
  console.log(
    "Preserved:",
    prior.successful.length,
    "New successful:",
    newSuccess,
    "Failed this run:",
    newFailures,
    "Total successful:",
    prior.successful.length + newSuccess,
    "Remaining:",
    selected.length - newSuccess,
  );
  if (newFailures) process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main();
