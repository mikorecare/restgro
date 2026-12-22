import { test } from "node:test";
import assert from "node:assert/strict";
import { collectPublished } from "../scripts/restgro-build-product-seo.mjs";
const origin = "https://iisnwaemlyoqlamayrid.supabase.co",
  key = "sb_publishable_test";
test("SEO snapshot fetches all anonymous published pages without credentials", async () => {
  const requests = [];
  const rows = await collectPublished({
    origin,
    key,
    select: "id,key,name",
    fetchImpl: async (url, opts) => {
      const q = new URL(url).searchParams;
      requests.push(q.get("offset"));
      assert.equal(q.get("publication_status"), "eq.published");
      assert.equal(opts.credentials, "omit");
      assert.equal(opts.headers.apikey, key);
      const data =
        q.get("offset") === "0"
          ? [{ key: "demo", name: "Demo", publication_status: "published" }]
          : [];
      return new Response(JSON.stringify(data));
    },
  });
  assert.equal(rows.length, 1);
  assert.deepEqual(requests, ["0", "1"]);
});
test("SEO snapshot fails closed on drafts or missing config", async () => {
  await assert.rejects(
    collectPublished({
      origin,
      key,
      select: "key",
      fetchImpl: async () =>
        new Response(
          JSON.stringify([
            { key: "draft", name: "Draft", publication_status: "draft" },
          ]),
        ),
    }),
    /Invalid/,
  );
  await assert.rejects(
    collectPublished({ origin, key: "service_role", select: "key" }),
    /Configure/,
  );
});
