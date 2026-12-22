// Generate a static export snapshot of ONLY anonymous, published product data.
// No service-role keys, no legacy data, no DB or Storage writes.
import fs from "node:fs";
import path from "node:path";
import env from "@next/env";
import { pathToFileURL } from "node:url";
const { loadEnvConfig } = env;
export async function collectPublished({
  origin,
  key,
  select,
  fetchImpl = fetch,
}) {
  if (
    !/^https:\/\/iisnwaemlyoqlamayrid\.supabase\.co$/.test(origin) ||
    !key?.startsWith("sb_publishable_")
  )
    throw Error(
      "Configure the RestGro public Supabase URL and publishable key.",
    );
  const rows = [],
    seen = new Set();
  for (let offset = 0; ;) {
    const params = new URLSearchParams({
      select: select + ",publication_status",
      publication_status: "eq.published",
      order: "key.asc,id.asc",
      limit: "100",
      offset: String(offset),
    });
    const response = await fetchImpl(origin + "/rest/v1/products?" + params, {
      headers: { apikey: key, Accept: "application/json" },
      credentials: "omit",
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok)
      throw Error("Published product snapshot failed: HTTP " + response.status);
    const batch = await response.json();
    if (!Array.isArray(batch)) throw Error("Invalid snapshot response");
    if (!batch.length) break;
    for (const row of batch) {
      if (
        row.publication_status !== "published" ||
        !/^[a-z0-9][a-z0-9_-]*$/.test(row.key) ||
        seen.has(row.key)
      )
        throw Error("Invalid or repeated published product key");
      if (!row.name) throw Error("Missing product title");
      seen.add(row.key);
      rows.push(row);
    }
    offset += batch.length;
  }
  if (!rows.length)
    throw Error(
      "No published products returned; refusing to replace route manifest.",
    );
  return rows;
}
async function main() {
  loadEnvConfig(process.cwd());
  const { detail } = JSON.parse(
    fs.readFileSync("src/config/product-public-select.json", "utf8"),
  );
  const data = await collectPublished({
    origin: process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, ""),
    key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    select: detail,
  });
  // Both are generated only after every API page has been read successfully.
  fs.mkdirSync(".restgro-seo", { recursive: true });
  const snapshot = path.resolve(".restgro-seo/products.json");
  fs.writeFileSync(snapshot + ".tmp", JSON.stringify(data));
  fs.renameSync(snapshot + ".tmp", snapshot);
  const keys = path.resolve("src/config/product-route-keys.json");
  fs.writeFileSync(
    keys + ".tmp",
    JSON.stringify(
      data.map((p) => p.key),
      null,
      2,
    ) + "\n",
  );
  fs.renameSync(keys + ".tmp", keys);
  console.log(
    "Prepared " + data.length + " published product routes and SEO snapshots.",
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main();
