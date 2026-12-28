# Maç Analiz Merkezi — scheduled audit 2026-12-29 00:03 Europe/Istanbul

## Repository state checked before work
- Repositories accessible: `mahmetisildak34/mac-analiz-merkezi` and `mahmetisildak34/mac-analiz-worker`.
- Both contain `safe/mam-continuous-update-20261129`.
- Frontend PR #110 is merged. Worker PR #79 is merged.
- Worker PR #80 remains open, draft, mergeable; head `7b8915fd34742d15a13b419d736530cb483d3705`, base `main`.
- PR #80's latest associated Actions run `52375276746`: `validate` success (24 regression steps including Worker syntax and data-center/cross-source gates); `deploy` skipped. This is not a Preview deployment or acceptance.
- No existing branch was rebased, merged, or force-updated. No named open PR was modified.

## Cloudflare live read-only inventory
- Authenticated Cloudflare account has three D1 databases:
  - `mac-analiz-arsiv` — `b3103550-8f93-4109-8a24-e0095c49e666`
  - `mac-analiz-preview` — `704a5c24-491f-455f-b62a-23752083f085`
  - `mam-statistics-isolated-test` — `fb9b42cc-8d96-4911-b193-0983527ee593`
- Six KV namespaces are present, including production `MAM_MATCH_HISTORY`, `MAM_KV_PREVIEW`, and recovery/snapshot namespaces.
- Deployed Worker `odd-sunset-6c83` schedules are still exactly `1 21 * * *` and `*/5 * * * *`.
- Its live settings bind production D1 `mac-analiz-arsiv` and production KV `MAM_MATCH_HISTORY`; `MAM_DATA_CENTER_B_RELEASE_GATE=false`.
- No Cloudflare resource was mutated.

## Preview D1 read-only acceptance evidence
- Preview D1 schema contains migrations through `0009_verified_history_links.sql` and view `mam_verified_history_link_candidates`.
- Preview `matches`: 11,141 rows across 16 distinct league IDs.
- Completed-match missing statistics:
  - ESPN FT: 9,023 rows, 4 missing non-empty usable statistics payloads.
  - ESPN AET: 1 row, 0 missing.
  - TFF FT: 149 rows, 149 missing.
  - Total completed-match statistics gap: 153.
- Preview team-match links: 5,988 side rows across 3,345 fixtures.
- Verified link candidates: 1,376 side rows.
- Verified history: 1,502 rows.
- Every D1 query in this run reported `rows_written=0` and `changed_db=false`.

## 24-hour scan and release gate
- Worker safe-branch source contains the independent `mam:cross-source-scan-cursors:v5` cursor and completed-only source/missing ESPN predicates. The v4 cursor is retained.
- The code has a 24-hour due check after both cursor streams complete; this is code-level evidence only. The live production Worker remains on its prior deployed version and the v5 cursor has not been observed completing a full cycle in the isolated Preview Worker.
- The production 21:01 UTC fallback and five-minute trigger remain present. No Cron was disabled.
- Full Hosted Preview endpoint/browser acceptance remains unproven.
- No isolated D1 restore drill was performed.
- Fast-analysis release gate remains false.
- Poisson v1.2, other engines, source integrations, production archive, D1, KV, Worker deployment, and all other automations were left unchanged.

## Current public behaviour references
- Sofascore's public live-scores page describes automatic score/statistics updates without manual refresh: https://www.sofascore.com/
- FotMob's official app listing describes instant live-score alerts and detailed match statistics; Google Play listing reports app update on 2026-12-15: https://play.google.com/store/apps/details?id=com.mobilefootie.wc2010
- These are behavioural references only, not permission or a source contract to ingest third-party data.

## Outcome
This run completed fresh GitHub, Cloudflare, D1 and public-reference lookups. It did not change application code or production resources because the candidate has not passed isolated Preview end-to-end acceptance and safe restore acceptance. The remaining data blocker is 153 completed-match statistics (149 TFF + 4 ESPN); under the existing source constraint these cannot be populated by fabrication or by introducing an unapproved source.
