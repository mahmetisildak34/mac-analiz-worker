# Maç Analiz Merkezi — scheduled audit 2026-12-29 03:03 Europe/Istanbul

## Prior progress and branch state checked first
- Both repositories and their `safe/mam-continuous-update-20261129` branches exist.
- Frontend safe branch is identical to `main` (0 ahead / 0 behind).
- Worker safe branch is 22 commits ahead / 0 behind `main`; no reset, rebase, force-push, merge, or branch rewrite performed.
- Worker PR #80 remains open, draft, mergeable; head SHA `435e84d61200d425ae48e7e384be87c3398ba23b`. PR #110 and Worker PR #79 remain merged.
- Open Worker PRs enumerated: #80, #78, #74, #73, #72, #71, #70, #69, #67, #57, #55, #47, #27, #12, #8, #4. No PR changed.
- Actions run 52404807607 completed: validation succeeded; 28 named syntax/regression steps passed; deploy job was skipped. No deployment implied.

## Cloudflare live read-only verification
- Account read succeeded; D1 databases present: `mac-analiz-arsiv`, `mac-analiz-preview`, `mam-statistics-isolated-test`.
- Production Worker `odd-sunset-6c83` cron schedules remain exactly `1 21 * * *` and `*/5 * * * *`.
- Production Worker settings still bind D1 `mac-analiz-arsiv`, KV namespace `MAM_MATCH_HISTORY`, and `MAM_DATA_CENTER_B_RELEASE_GATE=false`.
- No Worker version, binding, Cron, D1, or KV resource was mutated.

## Preview D1 SELECT-only recheck
- Preview D1 `mac-analiz-preview` (`704a5c24-491f-455f-b62a-23752083f085`) contains 11,141 `matches` rows across 16 league IDs.
- Completed match statistics gap: ESPN FT 9,023 rows / 4 missing; ESPN AET 1 / 0 missing; TFF FT 149 / 149 missing. Total missing completed-match statistics: 153.
- `mam_team_match_links`: 5,988 side rows across 3,345 provider fixtures.
- `mam_verified_history_link_candidates`: 1,376 side rows across 688 fixtures.
- `mam_verified_history_matches`: 1,502 rows.
- Current D1 Time Travel bookmark returned: `000028bc-00000000-00005150-7f47d1d35487e356b85f0a44d9fbd4bb`. This proves bookmark availability only, not successful restore.
- All SQL was SELECT-only; each successful query reported rows_written=0 and changed_db=false.

## Incremental scan and acceptance
- Worker source retains versioned v5 keyset cursors, 240-row source / 120-row ESPN bounds, completed-only predicates, five-minute advancement guard, and 24-hour due check after both cursor streams complete; v4 cursor retained.
- CI verifies the source-level contract, but no isolated Preview full-cycle observation of v5 completion is available in this run.
- Full Hosted Preview endpoint/browser acceptance remains unproven; prior endpoint inspection returned internal/unavailable. No claim of end-to-end acceptance.
- No isolated D1 restore drill performed. Do not treat Time Travel bookmark presence as restore proof.
- Fast-analysis gate remains false.

## Public behaviour references checked 2026-12-29
- Sofascore official app listing describes real-time match alerts, live score/stat updates and play-by-play/heatmap/shot-map information: https://play.google.com/store/apps/details?id=com.sofascore.results
- FotMob official app listing describes instant live-score notifications and detailed match stats (xG/shot maps); listing reports update on 2026-12-15: https://play.google.com/store/apps/details?id=com.mobilefootie.wc2010
- Behavioural reference only; no third-party source contract or ingestion permission inferred.

## Outcome
No application-code or Cloudflare mutation was justified: the branch's source-level 24-hour mechanism and CI checks are present, while full Preview runtime acceptance and restore acceptance remain absent. The outstanding data blocker is 153 missing completed-match statistics (149 TFF + 4 ESPN), not safely fillable under the current source constraint. No data fabricated, no new source added, and no cron disabled. Poisson v1.2, other engines, archives, production D1/KV/Worker, PRs, and unrelated automations left unchanged.
