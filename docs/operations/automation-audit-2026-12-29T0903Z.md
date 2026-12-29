# Maç Analiz Merkezi scheduled audit — 2026-12-29 09:03 Europe/Istanbul

## Scope and safety
Read-only verification only. No D1/KV writes, no Worker deployment, no Cron changes, no PR merges, no model/data-source changes.

## GitHub state
- Both repositories contain `safe/mam-continuous-update-20261129`.
- Worker PR #80 remains open, draft, mergeable; head `f025bd843c095e39f7bd18eee5a9df1d2703e38d`.
- PR #80 Cloudflare bot comment records a successful Preview deployment at 2026-12-29T05:05:06Z for that commit; preview URL: `https://66643a27-odd-sunset-6c83.m-ahmetisildak34.workers.dev`.
- GitHub Actions run 52453576520: validate job success; deploy job skipped (PR validation workflow). Cloudflare PR preview deployment is separately recorded by the bot.
- Worker PR #79 is merged; frontend PR #110 is merged. No changes made to either.
- Open Worker PRs observed: #80, #78, #74, #73, #72, #71, #70, #69, #67, #57, #55, #47, #27, #12, #8, #4. All protected; no merge/rebase/retarget performed.

## Cloudflare state
- Authenticated Cloudflare account matches the account ID recorded in the PR preview bot metadata.
- D1 databases visible: `mam-statistics-isolated-test`, `mac-analiz-preview`, `mac-analiz-arsiv`.
- KV namespaces visible: `MAM_MATCH_HISTORY`, `MAM_PREVIEW_VERIFIED_SNAPSHOT_20261209`, `MAM_KV_PREVIEW`, `MAM_PREVIEW_RESTORE_TEST_20261210`, `MAM_KV_PREVIEW_BACKUP_20261203`, `MAM_RECOVERY_SNAPSHOT_20261207`.
- Worker `odd-sunset-6c83` production Cron schedules remain `1 21 * * *` and `*/5 * * * *`. No schedule mutation performed.
- D1 reads were performed against `mac-analiz-preview` only. All reported `rows_written=0`, `changed_db=false`.

## Current D1 observations (mac-analiz-preview)
- matches: 11,145
- completed matches (FT/AET/PEN/FINISHED/COMPLETED): 9,169
- completed matches with absent/empty statistics_json: 149
- team-match links: 5,988
- identity review queue: 1,493
- canonical team identities: 216
- The 149 missing-stat rows are all in league_id 204 / Trendyol 1. Lig; other listed leagues returned zero missing statistics in this query.
- The earlier 4 Nations League statistics gap is no longer present in this Preview D1 snapshot.

## Acceptance
- Preview deployment exists, but the preview URL did not return inspectable content through the available web fetch path; authenticated/browser end-to-end acceptance is therefore not claimed.
- No D1 restore drill was run; no restore operation was attempted.
- No claim that the 149 TFF statistics are available from the existing source. No external source was introduced.
- Poisson v1.2, archive, production D1/KV, and fast-analysis gate were not modified.
