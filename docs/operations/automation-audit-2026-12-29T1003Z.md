# Maç Analiz Merkezi — scheduled audit 2026-12-29 10:03 Europe/Istanbul

## GitHub state
- Repositories: `mahmetisildak34/mac-analiz-merkezi` and `mahmetisildak34/mac-analiz-worker`; both safe branches exist.
- Frontend safe branch is identical to `main`. Worker safe branch is 26 commits ahead and 0 behind `main`.
- Frontend PR #110 is merged; Worker PR #79 is merged. Worker PR #80 remains open, draft, mergeable, head `893f35d7614c3f84fa4bf46cd4f99b88bbbd8f5e`.
- Protected Worker PRs #70, #69, #67, #57, #55, #47, #27, #12, #8 and #4 were not modified.
- GitHub Actions run 52461374843 for the PR #80 head: `validate` success, 28 validation/regression steps; `deploy` skipped.

## Cloudflare production state (read-only)
- Worker `odd-sunset-6c83` remains on deployed version `066c4ba9-03c6-4a85-bcad-3c86cafcaec6`.
- Its bindings remain production D1 `mac-analiz-arsiv`, production KV `MAM_MATCH_HISTORY`, and `MAM_DATA_CENTER_B_RELEASE_GATE=false`.
- Cron schedules remain `1 21 * * *` and `*/5 * * * *`.
- No production Worker deployment, D1 write, KV write, schedule change, or production setting change was performed.

## Preview D1 read-only audit
- Preview D1 `mac-analiz-preview` contains 11,145 match rows and 16 distinct league IDs.
- Corrected statistics-gap classification:
  - ESPN FT: 9,019 rows, 0 missing statistics.
  - ESPN AET: 1 row, 0 missing statistics.
  - ESPN CANC: 4 rows, all 4 have no statistics, but they are cancelled and are not completed-match gaps.
  - TFF Trendyol 1. Lig: 149 FT rows, all 149 missing statistics.
  - Therefore the current completed-match statistics gap is 149, not 153. The previous four-match ESPN gap was a status-classification error.
- TFF 1. Lig has 164 stored fixtures total; the remaining 15 are not completed.
- Verified history: 1,502 rows (ESPN 1,194; TFF 298; FAF 10).
- Verified history statistics: 10,386 rows, all from ESPN.
- `mam_team_match_links`: 5,988 rows.
- `mam_verified_history_link_candidates`: 1,376 rows (ESPN 1,058; TFF 298; FAF 20). A left-join check found 0 candidate rows not materialized in `mam_team_match_links`; do not repeat this insertion.
- Identity review queue: 1,493 rows, all `pending`. No automatic approval or guessed canonical identity was applied.
- A broad diagnostic found 8,553 provider sides without a corresponding link row; this includes rows outside the verified candidate set and is not a safe bulk-repair target.

## Data-center B state in Preview
- Preview D1 has 34 B generations, 18,255 generation items and 1,594 payload rows.
- Active generation manifest: `scopeComplete=true`, `minimumHistory=10`, 759 records and 253 ready fixtures.
- The candidate link view is already fully materialized (0 missing candidates).
- Preview KV currently lacks `mam:feature:data-center-b`; the B runtime switch is therefore not enabled for the stage7 preview Worker. No switch was changed in this run.

## Isolated Hosted Preview candidate
- Uploaded Worker version #7 `1337c8cb-4732-4fbf-8139-5ed1d65b857e` to `mam-stage7-preview-20261127` from PR #80 head `893f35d7614c3f84fa4bf46cd4f99b88bbbd8f5e`.
- The upload is a version-only operation. It is bound to Preview D1 `mac-analiz-preview`, Preview KV `MAM_KV_PREVIEW`, and the existing preview release-gate variable. It was not deployed to traffic.
- The initial raw module upload rejected the CommonJS adapter import. The uploaded artifact was adjusted to ESM module boundaries only for the preview upload; repository source was not rewritten. Cloudflare accepted version #7 and reported `has_preview=true`.
- The existing stage7 Preview deployment was not changed. Its Cron schedules remain `1 21 * * *` and `*/5 * * * *`.
- Direct HTTP access to the uploaded Version URL through the available web channel returned an internal/unavailable error. Therefore end-to-end HTTP/cron acceptance is not claimed, and the preview runtime switch remains off.

## Recovery evidence
- Three D1 databases are accessible; current Time Travel bookmarks were read for production, Preview and isolated-test D1.
- Recovery KV namespace `MAM_RECOVERY_SNAPSHOT_20261207` is accessible. Its 2026-12-28 manifest states 408/408 backup keys verified (380 production, 28 Preview) by exact value readback and source namespace/key metadata checks. Sample backup values and the manifest itself were read successfully.
- D1 Time Travel bookmarks and KV snapshots are recovery material, not proof of a completed restore drill. No restore was executed.

## Current public behaviour references
- Sofascore corporate product page describes fast live scores and detailed match statistics: https://corporate.sofascore.com/about
- FotMob official Google Play listing describes instant live-score notifications and detailed match statistics; listing reports an update on 2026-12-15: https://play.google.com/store/apps/details?id=com.mobilefootie.wc2010
- TFF official match detail pages are publicly accessible for the same existing source family, e.g. https://www.tff.org/Default.aspx?macID=318247&pageID=29. No new data source was integrated.

## Outcome
- CI is green and an isolated Preview version has been uploaded, but its HTTP/cron end-to-end acceptance is not complete.
- The completed-match statistics gap is 149 TFF matches, not 153; ESPN completed matches currently have usable statistics.
- No data was deleted, reset, truncated, zipped or overwritten. No production resources or other automations were modified.
- Do not disable the production 00:01 Cron, do not enable fast analysis, and do not publish to production until Preview E2E and recovery acceptance are proven.
