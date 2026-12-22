# Product recovery resume — 2026-12-22

Website-only patch following PRODUCT_RESCAN_SELECTOR_FIX.md. Back up the changed script and test or commit local changes before extracting into the RestGro website root. No database, admin, frontend, storage, or package changes.

## Resume the interrupted scan

Run from C:\Users\mikor\Documents\restgro:

```powershell
node --test tests/product-detail-review.test.mjs
node scripts/restgro-review-product-details.mjs resume-plan "../restgro-product-review/scan-2026-12-21T22-02-47.408Z.jsonl"
node scripts/restgro-review-product-details.mjs resume "../restgro-product-review/scan-2026-12-21T22-02-47.408Z.jsonl"
```

The exact uploaded report passed offline resume-plan: 337 source URLs, 187 successes preserved, 4 failed, 146 never scanned, 150 remaining. No live requests made in this validation. Resume-plan makes no requests and writes nothing.

Resume creates a fresh timestamped JSONL report, copies the 187 successful records once, and requests only missing URLs (unattempted first, failed last). It does not overwrite the old report; successful results retain their original timestamps. Each newly attempted URL is appended once, so the new file contains at most one record per URL. The previous report retains previous failed attempts; failure entries are not copied into the new report before retrying. If interrupted, pass the newest cumulative report to resume-plan and resume. Inspect any malformed JSONL line or unexpected URL before continuing rather than skipping it. Keep old reports for audit. A complete report has 337 successful records; the final remaining count includes errors and unattempted pages. Do not rerun the full scan.

Requests are sequential, with a default 3-second gap and 30-second request timeout. A network/timeout error or temporary HTTP 500/502/503/504 receives at most one retry after 15 seconds. Stops immediately on HTTP 401/403/429; stops after three consecutive failed products even after retry. If this happens, wait until the legacy service is healthy, inspect the newly printed report and use resume-plan with that report before continuing. Do not bypass access denial or rate limits. An optional slower gap may be specified before running resume:

```powershell
$env:RESTGRO_SCAN_DELAY_MS = "5000"
```

Only review results; do not import directly or overwrite staff data. Upload the newest cumulative report when finished so we can audit data quality and design the controlled backfill. Six offline tests cover selectors, variants, URL identity, resume and bounded retry; no live Node network execution or frontend build required for this script-only patch.
