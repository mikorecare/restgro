// An anonymous, read-only client for the Supabase Data API. Never pass a staff session.
export function publicConfig() {
  const origin = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!origin || !key?.startsWith("sb_publishable_")) throw new Error("Public Supabase configuration is missing.");
  const url = new URL(origin);
  if (url.protocol !== "https:" || url.origin !== origin || url.username || url.password) throw new Error("Invalid Supabase origin.");
  return { origin, key };
}

export async function publicRows<T>(table: string, query: Record<string, string>, signal?: AbortSignal): Promise<T[]> {
  const { origin, key } = publicConfig();
  const rows: T[] = [];
  const size = 200;
  for (let offset = 0; ; ) {
    const params = new URLSearchParams({ ...query, limit: String(size), offset: String(offset) });
    const response = await fetch(`${origin}/rest/v1/${table}?${params}`, {
      headers: { apikey: key, Accept: "application/json" },
      credentials: "omit", cache: "no-store",
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000),
    });
    if (response.status===400 && (query.select?.includes("rich_html,")||query.select?.includes("answer_list,"))) {
      const info=await response.clone().json().catch(()=>null)
      if(info?.code==="42703")return publicRows<T>(table,{...query,select:query.select.replace(/(rich_html|answer_list),/,"")},signal)
    }
    if (!response.ok) throw new Error(`Catalog request failed (${response.status}).`);
    const page: unknown = await response.json();
    if (!Array.isArray(page)) throw new Error("Unexpected catalog response.");
    rows.push(...page as T[]);
    if (!page.length) return rows;
    offset += page.length;
    // Continue even when the project's API row cap is lower than the requested size.
  }
}
