# Maç Analiz Merkezi — Preview acceptance record

**Run date:** 2026-12-28  
**Scope:** isolated Preview only; production Worker, production D1 and Cron schedules were not changed.

## GitHub state checked first

- Frontend repository: `mahmetisildak34/mac-analiz-merkezi`; branch `safe/mam-continuous-update-20261129` is identical to `main`.
- Worker repository: `mahmetisildak34/mac-analiz-worker`; branch `safe/mam-continuous-update-20261129` is 4 commits ahead of `main`, 0 behind; 11 changed files retained.
- PR #110 and Worker PR #79 are already merged. Existing open Worker PRs were left untouched.
- No merge, deployment, or production branch update was performed.

## Preview D1 migration acceptance

Applied the already-reviewed `migrations/0009_verified_history_links.sql` to the Preview D1 database only and recorded the migration in `d1_migrations`. A Cloudflare D1 Time Travel bookmark was read immediately before the Preview write.

Post-apply read-only checks:
- Migration marker `0009_verified_history_links.sql` exists.
- Verified-history link candidate view returns 1,376 side rows across 688 fixtures.
- Existing team-match links: 5,988 side rows across 3,345 fixtures.
- Unresolved verified candidates: 0.
- Verified history source: 1,502 rows across 756 fixtures.
- No production D1 statements were written.

## Fresh KV recovery copy

The previous recovery manifest dated 2026-12-07 was stale relative to the live production cursor. A new non-expiring copy was written to the existing recovery KV namespace under prefix:

`mam-recovery-20261228T1005Z:`

- Production KV: 380 keys copied.
- Preview KV: 28 keys copied.
- Total: 408/408 exact value readbacks verified.
- Original expiration and metadata are retained in each backup key's metadata.
- Fresh D1 Time Travel bookmarks for production, Preview, and isolated test D1 were stored in the new recovery manifest key:
  `__mam_recovery_manifest_20261228T1005Z__`
- The D1 restore operation itself was not run; no database was restored or reset.

## Remaining data-quality blockers

Read-only Preview inventory:
- 11,141 match rows, 16 distinct league IDs, 2,110 rows with empty statistics payloads across all statuses/sources.
- For completed matches specifically: ESPN has 9,024 completed rows and 4 without statistics; TFF has 149 completed rows and 149 without statistics.
- The existing TFF integration provides fixture/score data, not match statistics. With the current data-source constraint, those 149 statistics cannot be safely fabricated or populated from the current TFF payload.
- The Worker cross-source scan state currently has its source cursor marked complete while its missing-row cursor remains incomplete. The last recorded run found no usable source statistics in its scanned source batch. This needs targeted investigation before enabling any fast-analysis gate.

## Schedule and release safety

Production Worker Cron triggers remain unchanged: `1 21 * * *` and `*/5 * * * *`. The current Worker `scheduled()` handler processes only the `*/5 * * * *` event; the 21:01 UTC trigger returns immediately. The 5-minute path has a 24-hour last-run guard for D1 maintenance and a 6-hour throttle for cross-source enrichment, but this run did not claim full 24-hour historical repair acceptance.

No Cron was disabled. No other automation was changed. No production Worker deploy, D1 write, KV overwrite, table clearing, reset, or ZIP operation occurred.

## Public behaviour references consulted

- Sofascore describes its widgets as live and updating as match events change: https://corporate.sofascore.com/widgets
- Sofascore states it does not publish provider API endpoints: https://sofascore.helpscoutdocs.com/article/129-sports-data-api-availability
- FotMob has no documented public developer API; community integrations describe fresh polling/live-fixture behaviour, but these are not an official source contract.

**Acceptance status:** Preview verified-history link migration passed its database checks and the fresh KV recovery copy passed exact readback verification. Full 24-hour incremental historical repair, completed-statistics coverage, Hosted Preview end-to-end acceptance, and a D1 restore drill remain incomplete. Production release remains gated.

## Follow-up verification — 2026-12-28 15:03 Europe/Istanbul

This follow-up is additive; it does not change the prior acceptance record.

### GitHub state rechecked
- Frontend safe branch exists and is identical to `main` (0 ahead, 0 behind).
- Worker safe branch exists and is now 5 commits ahead of `main`, 0 behind; compare reports 12 changed files. This supersedes the earlier four-commit/11-file snapshot above.
- PR #110 and Worker PR #79 are merged; neither was modified.
- Worker PRs #70, #69, #67, #57, #55, #47, #27, #12, #8 and #4 remain open and were not modified. No merge or deployment was attempted.

### Cloudflare live inventory and Preview read-only checks
- Account inventory still contains three D1 databases: `mac-analiz-arsiv`, `mac-analiz-preview`, and `mam-statistics-isolated-test`.
- Six KV namespaces are present, including the production history namespace and the preview/recovery namespaces. No KV values were overwritten in this follow-up.
- Deployed Worker `odd-sunset-6c83` remains on version `066c4ba9-03c6-4a85-bcad-3c86cafcaec6`; the observed schedules remain `*/5 * * * *` and `1 21 * * *`. Production was not changed.
- Preview D1 confirms migration marker `0009_verified_history_links.sql`; verified-link candidate view returns 1,376 sides / 688 fixtures; persisted team-match links remain 5,988 sides / 3,345 fixtures; verified history remains 1,502 rows / 756 fixtures.
- Preview completed-statistics audit still reports ESPN 9,024 completed rows with 4 missing statistics and TFF 149 completed rows with 149 missing statistics. The database still contains 16 league IDs and 11,141 match rows.
- No daily retry rows were present in `mam_daily_history_retry_state` at this read.

### Decision
- Do not enable the fast-analysis gate: statistics completeness is not met.
- Do not disable or alter the 21:01 UTC schedule or any other Cron. Existing code's 24-hour D1 maintenance guard and 6-hour enrichment throttle are not proof that the full historical repair has passed acceptance.
- No safe write can populate the 149 TFF statistics rows from the currently stored TFF fixture/score payload. Existing-source ESPN cross-source enrichment also has only four missing completed rows, and the existing scan recorded no usable source statistics in its scanned batch. No new data source was introduced and no statistics were fabricated.
- Full Hosted Preview end-to-end acceptance, a D1 restore drill, 24-hour incremental repair acceptance, and the remaining statistics backlog are still open. Production release remains gated.


## Follow-up verification — 2026-12-28 17:04 Europe/Istanbul

### GitHub branch and protected PR checks
- Frontend safe branch remains identical to `main` (0 ahead / 0 behind).
- Worker safe branch is 6 commits ahead of `main`, 0 behind; current compare lists 12 changed files. Existing changes were retained; no reset, rebase, merge, or deploy was performed.
- PR #110 and Worker PR #79 are both closed/merged. Their merged states were read from GitHub and left unchanged.
- Existing open Worker PRs were enumerated and left untouched. In particular, no changes were made to any of the named PRs #70, #69, #67, #57, #55, #47, #27, #12, #8, or #4.
- The open PR titled “Sürekli fikstür güncellemesi ve gün içi analiz hazırlığı” remains separate from this safe branch; no attempt was made to duplicate or supersede it.

### Cloudflare live configuration
- Cloudflare account inventory still reports three D1 databases: `mam-statistics-isolated-test`, `mac-analiz-preview`, and `mac-analiz-arsiv`.
- Six KV namespaces are present, including the existing production history namespace and the recovery/preview namespaces.
- Deployed Worker schedule readback remains `*/5 * * * *` and `1 21 * * *`. No schedule or deployed Worker version was changed.
- Preview D1 table inventory includes `matches`, `mam_team_match_links`, `mam_verified_history_matches`, `mam_verified_history_statistics`, and the daily retry/checkpoint tables.

### Read-only Preview audit
All queries below were SELECT-only; D1 metadata reported `rows_written: 0` and `changed_db: false`.
- `matches`: 11,141 rows across 16 league IDs.
- ESPN: 9,023 FT + 1 AET; 4 FT rows have empty statistics. (The 9,024 completed ESPN total is unchanged.)
- TFF: 149 FT rows, all 149 with empty statistics; 74 NS rows also have empty statistics.
- `mam_team_match_links`: 5,988 side rows, 3,345 distinct provider fixtures, 215 canonical teams.
- `mam_daily_history_retry_state`: 0 rows. This confirms no persisted daily retry backlog is currently queued; it does not prove all historical data has been repaired.
- No Preview or production data was written, deleted, reset, or exported.

### Public reference refresh
- Sofascore's current App Store listing (version-history entries dated 2026-12-14 and 2026-12-07) advertises detailed match statistics, live auto-refresh, and match-event updates: https://apps.apple.com/cg/app/sofascore-live-sports-scores/id1176147574
- FotMob's current App Store listing shows incremental app releases on 2026-12-08 and 2026-12-03, with behind-the-scenes reliability updates and fixture-table features: https://apps.apple.com/in/app/fotmob-football-live-scores/id488575683
- These public product descriptions support event-driven/ongoing refresh as a UX reference, but do not publish a guaranteed polling interval or an API contract that can be transplanted into this system. Existing data sources and architecture were not changed.

### Decision for this run
- The six-commit safe branch was preserved. No code change was made because the current evidence does not establish a safe, isolated change that would resolve the TFF completed-statistics gap; the current TFF source payload has no stats to map.
- No D1 restore drill was attempted; no recovery restore endpoint was called. The prior fresh KV readback evidence remains the latest recorded backup-copy verification, not a restore proof.
- Do not disable the 21:01 UTC schedule, do not modify the five-minute schedule, and do not enable the fast-analysis gate. Full 24-hour incremental repair acceptance, a real D1 restore drill, and the 149 missing TFF completed-match statistics remain outstanding.


## Follow-up verification — 2026-12-28 18:03 Europe/Istanbul

### GitHub state
- Frontend safe branch still compares identical to `main` (0 ahead / 0 behind).
- Worker safe branch compares 7 commits ahead / 0 behind; 12 changed files. No reset, rebase, force-push, or merge.
- PR #110 and Worker PR #79 are closed/merged. PR #80 (“Sürekli fikstür güncellemesi ve gün içi analiz hazırlığı”) remains open and draft, with the safe branch as its head; it is not modified in this run.
- The named existing Worker PRs #70, #69, #67, #57, #55, #47, #27, #12, #8, and #4 remain open and untouched.
- GitHub Actions for head `220b14e99b0bc70e71e1b3f83aec47bf361cea85` returned one completed successful `Deploy Cloudflare Worker` workflow. No separate regression-test workflow or status check was returned for that head in this lookup.

### Cloudflare read-only verification
- D1 inventory: `mac-analiz-preview`, `mac-analiz-arsiv`, and `mam-statistics-isolated-test`; six KV namespaces remain present.
- Production Cron readback remains `1 21 * * *` and `*/5 * * * *`. No schedules or deployed versions were changed.
- Preview D1 SELECT-only audit: 11,141 rows across 16 league IDs; 9,173 completed rows; 153 completed rows have empty statistics payloads. ESPN has 4 missing completed-stat rows; TFF league 204 has 149/149 completed rows without stats. The TFF league 203 fixture cache has 59 unstarted rows; no stats are expected for those.
- Team-match links remain 5,988 side rows across 3,345 provider fixtures and 215 canonical teams. `mam_daily_history_retry_state` remains empty. All D1 query metadata reported `rows_written: 0` and `changed_db: false`.
- Recovery KV namespace `e4bfca40c00a4abe9ba0fca387832f12` returned 408 backup keys under `mam-recovery-20261228T1005Z:`. Manifest `__mam_recovery_manifest_20261228T1005Z__` reports 380 production + 28 Preview keys, 408 exact readbacks, and three D1 Time Travel bookmarks. This is backup-copy verification only; a D1 restore drill remains unperformed.

### Public source check
- The official TFF 2026/27 1. Lig page exposes round fixtures and scorelines, not per-match possession/shots or a match-statistics payload: https://www.tff.org/?pageID=142
- A public 2026/27 1. Lig statistics page identifies FotMob as its source and displays aggregate team/player metrics, including possession and shots: https://ilk11ler.com/lig/trendyol-1-lig-98/istatistikler
- This does not establish a permitted per-match source contract or authorize adding FotMob to the existing provider set. No data source was added and no missing statistics were fabricated.

### Decision
- The new five-minute incremental-preview path is present on the open draft PR, but a successful deploy workflow alone is not end-to-end acceptance. The preview endpoint could not be fetched through the public web inspection channel in this run.
- Keep both production Cron triggers and the fast-analysis gate unchanged.
- Remaining release blockers: full Hosted Preview end-to-end proof, a safe D1 restore drill, completion of 24-hour incremental historical-repair acceptance, and 149 TFF completed-match statistics. The last item requires either a currently permitted source that actually supplies match-level stats or explicit authorization to add a provider; the current official TFF payload does not.

## Follow-up verification — 2026-12-28 20:03 Europe/Istanbul

### GitHub state checked before any work
- Worker safe branch compares 10 commits ahead / 0 behind main; 13 changed files. No branch rewrite, merge, or deploy was performed.
- Frontend safe branch remains identical to main (0 ahead / 0 behind).
- PR #80 remains open, draft, mergeable, and points from the Worker safe branch to main; head SHA: 3f5ebec0243f9094fc9b41e8632217f1f72d4d07.
- Protected PRs #70, #69, #67, #57, #55, #47, #27, #12, #8 and #4 remain open and were not modified. PR #110 and Worker PR #79 remain merged.
- GitHub Actions run 52332868238 for PR #80 head 3f5ebec0243f9094fc9b41e8632217f1f72d4d07 completed successfully for the Worker deploy workflow (2026-12-28 16:06 UTC). This is not complete Preview end-to-end acceptance.

### Cloudflare read-only checks
- Account inventory returned the same three D1 databases: mac-analiz-preview, mac-analiz-arsiv, and mam-statistics-isolated-test.
- Production Worker odd-sunset-6c83 still has Cron triggers 1 21 * * * and */5 * * * *; both are unchanged. Deployed settings retain D1 binding DB to mac-analiz-arsiv and MAM_DATA_CENTER_B_RELEASE_GATE=false.
- Preview schema read confirms matches.statistics_json (not statistics). An initial read-only probe using the wrong column name failed with SQLITE_ERROR and made no changes.
- Corrected SELECT-only audit: 11,141 total matches across 16 league IDs; completed ESPN rows show 4 missing statistics (league 5); TFF league 204 has 149 completed rows and all 149 lack statistics.
- mam_team_match_links: 5,988 side rows / 3,345 provider fixtures / 215 canonical teams.
- mam_daily_history_retry_state: 0 rows. This is an empty retry-state table, not evidence that historical repair has completed.
- All successful D1 reads reported changed_db=false and rows_written=0. No D1 or KV writes were made in this run.

### Current public-source check
- Sofascore's official widget page says embedded widgets display live stats and update as on-field actions change: https://corporate.sofascore.com/widgets
- Sofascore support says it cannot share provider API endpoints: https://sofascore.helpscoutdocs.com/article/129-sports-data-api-availability (last updated 2025-11-06).
- FotMob public material describes live match updates and in-depth stats, but the reviewed material does not define an official public match-statistics API contract or grant redistribution rights.
- No public-source evidence authorizes adding FotMob/Sofascore as a production provider under the existing source constraint. No provider, design, D1 schema, or production configuration was changed.

### Decision
- Do not promote PR #80 or enable fast analysis. The 149 TFF completed-match statistics remain absent, and the four ESPN rows remain absent.
- Keep the 21:01 and five-minute Cron triggers intact. A successful workflow run and code-level 24-hour cursor logic do not prove a complete 24-hour historical repair cycle or Hosted Preview end-to-end acceptance.
- A real D1 restore drill is still outstanding; KV exact-readback and D1 bookmark records are backup evidence, not proof that restore works.
- No code/data mutation was safe in this run. Production, archives, Poisson v1.2, all other engines, and other automations remain untouched.

## Follow-up verification — 2026-12-28 21:03 Europe/Istanbul

### GitHub and preview deployment
- Rechecked both safe branches before work: frontend remains identical to `main`; Worker safe branch is 11 commits ahead / 0 behind, with 13 changed files. No rebase, force-push, merge, or production deploy was performed.
- PR #80 remains open, draft, and mergeable at head `a689256e02eb6745481d98589edb7e83396fdca5`. PR #110 and Worker PR #79 are already merged. The named Worker PRs #70, #69, #67, #57, #55, #47, #27, #12, #8 and #4 remain open and were not modified.
- GitHub Actions run 52343546756 completed successfully: the `validate` job passed all 28 listed steps; the `deploy` job was skipped. Cloudflare's PR bot separately reports a preview deployment for commit `a689256` at `https://e5af00f8-odd-sunset-6c83.m-ahmetisildak34.workers.dev`. The public web inspection channel could not fetch the root or the read-only archive endpoints, so this is deployment evidence, not end-to-end API acceptance.

### Preview D1 read-only audit
All D1 statements in this run were SELECT-only; successful query metadata reported `changed_db=false` and `rows_written=0`.
- Preview `matches`: 11,141 rows across 16 league IDs.
- ESPN: 10,918 rows / 9,024 completed; 4 completed rows lack statistics.
- TFF: 223 rows / 149 completed; all 149 completed rows lack statistics. Total completed rows missing statistics: 153.
- `mam_team_match_links`: 5,988 side rows across 3,345 fixtures; 216 canonical team identities.
- `mam_verified_history_link_candidates`: 1,376 side candidates across 688 fixtures; 0 candidates remain unresolved.
- `mam_verified_history_matches`: 1,502 rows across 756 fixtures; `mam_verified_history_statistics`: 10,386 rows.
- The production archive D1 was also read without writes: 225,881 match rows / 526 league IDs; its `mam_team_match_links` table currently has 0 rows. The verified-link migration remains Preview-only; it was not applied to production.

### Recovery evidence and cursor state
- Recovery namespace `e4bfca40c00a4abe9ba0fca387832f12` still contains the 2026-12-28 recovery prefix and manifest. The manifest reports 380 production + 28 Preview KV values (408 total) with exact readback verification and three D1 Time Travel bookmark IDs (production, Preview, isolated test). The manifest and D1 recovery-points value were read successfully in this run; the current Preview and production cursor backup values were also read successfully.
- Current Preview cross-source cursor: source complete, missing-row cursor complete; no `completedAt` field is present. The last stored scan report (17:55 UTC) says 0 source rows scanned, 0 missing ESPN rows scanned, 0 updates, scan complete. The code's missing-`completedAt` guard will schedule a fresh bounded 24-hour rescan on the next eligible invocation. Production cursor remains source-complete / missing-row-incomplete.
- A D1 restore operation was deliberately not run: the available Time Travel bookmarks and KV readback prove recoverability metadata and backup-copy integrity, not a successful restore drill. No database was restored, reset, or overwritten.

### Cron and release gate
- Preview and production Worker schedule readbacks both show `1 21 * * *` and `*/5 * * * *`. The current Worker `scheduled()` handler returns immediately for any cron other than `*/5 * * * *`; the five-minute trigger performs the rolling scoreboard, maintenance, analysis-preparation and bounded enrichment work. Neither Cron was changed or disabled.
- Sofascore's official widget documentation says live widgets update as on-field actions change: https://corporate.sofascore.com/widgets. Its current App Store listing includes match statistics and event updates (version-history entry dated 2026-12-14): https://apps.apple.com/cg/app/sofascore-live-sports-scores/id1176147574. FotMob's public app listing advertises instant live-score alerts and detailed match stats; Google Play lists an app update on 2026-12-15: https://play.google.com/store/apps/details?id=com.mobilefootie.wc2010. These are product-behaviour references only, not a documented source API/redistribution contract.
- No new provider or design was introduced. No code, D1 data, KV values, Cron schedule, Poisson model, or production resource was changed in this follow-up. The audit record itself is the only intended GitHub mutation.

### Decision
- The 24-hour cursor logic, five-minute trigger, Preview migration, verified team-link reconciliation, and backup manifest have concrete repository/Cloudflare evidence. However, a successful CI validation and Cloudflare preview deployment do not substitute for reachable Hosted Preview endpoint acceptance or a D1 restore drill.
- The 149 TFF completed-match statistics remain unavailable in the currently permitted TFF fixture/score payload; the four ESPN completed-match statistics also remain missing. No statistics were fabricated and no source was changed.
- Keep PR #80 draft, both Cron triggers, and the fast-analysis gate unchanged. Production release remains gated on reachable Preview end-to-end acceptance, a safe isolated D1 restore drill, a complete 24-hour repair cycle, and resolution of all 153 missing completed-match statistics under the existing source constraint.


## Follow-up correction — 2026-12-28 21:03 Europe/Istanbul

### Preserve the 00:01 fallback until rolling acceptance
- A fresh review of PR #80's diff found that its candidate config removed `1 21 * * *` and its scheduled handler had removed the `DAILY_B_CRON_UTC` branch before the 24-hour rolling mechanism had passed acceptance. This contradicted the release instruction.
- Restored `1 21 * * *` alongside `*/5 * * * *` in `wrangler.jsonc`, and restored the daily B handler branch in `worker.js`. The handler remains fail-closed because both the environment release gate and KV runtime switch are still off; no B release was enabled.
- Updated `tests/data-center-gate.test.mjs` to assert both Cron entries remain and the daily fallback remains disabled before Preview acceptance.
- GitHub Actions run 52354645787 first exposed the stale test expectations (the old tests explicitly required removing the daily Cron). The test and config assertions were corrected. Follow-up run 52354758157 completed successfully: JavaScript syntax plus all 24 regression-test steps passed; the validation job conclusion is `success`. No deploy job ran.
- Current PR #80 head is `a7b7b676a042add2c4ffdc7fbab769e2235e2999`, still open and draft. The live Cloudflare schedule readback remains `1 21 * * *` and `*/5 * * * *`; no production schedule was changed.

### Remaining acceptance blockers
- The preview URL is reported as deployed by Cloudflare's PR bot, but direct HTTP inspection of the preview root and public archive endpoints still fails in the available inspection channel. Hosted Preview end-to-end acceptance is therefore not claimed.
- Preview data audit remains 153 completed matches without statistics (TFF 149/149, ESPN 4/9,024). The TFF payload currently allowed by the source constraint contains fixtures and scores but not those statistics.
- Three D1 Time Travel bookmarks and the 408/408 KV backup readback are available; no D1 restore drill was run. Do not merge or production-deploy until preview endpoint acceptance, restore safety, the 24-hour cycle, and statistics coverage are all proven.
- No production Worker, D1, KV, Cron, Poisson v1.2, other engine, or other automation was changed.


## Follow-up — 2026-12-28 23:03 Europe/Istanbul

### Live GitHub and Cloudflare audit
- Rechecked both safe branches: frontend safe branch is identical to main; Worker safe branch was 16 commits ahead / 0 behind before this follow-up. Existing changes retained; PR #110 and Worker PR #79 remain merged; no other named PR was modified.
- Cloudflare account inventory read-only: three D1 databases remain present (archive, Preview, isolated test) and six KV namespaces remain present. Production Worker schedule readback is still exactly `1 21 * * *` and `*/5 * * * *`; production D1 and Worker bindings remain unchanged.
- Preview D1 SELECT-only audit: 11,141 matches / 16 organizations; 153 completed matches lack statistics; 5,988 team-match side links across 3,345 fixtures; 1,376 verified-history candidates and 1,502 verified-history rows. Query metadata reported 0 rows written.
- ESPN status breakdown confirms 9,023 FT rows with 4 missing statistics, 1 AET row with none missing, and 1,883 NS rows with no statistics (expected before completion).
- Live production KV checkpoint read (no write): v4 source cursor is complete at 2026-11-18; missing-stat cursor is incomplete and has advanced into future fixtures (2027-01-28). Its last report scanned 120 rows, of which none yielded usable source statistics. Preview v4 cursor is complete. This demonstrates avoidable work paging through unstarted fixtures in the missing-stat scan.

### Safe-branch correction
- Added a new independent checkpoint key `mam:cross-source-scan-cursors:v5`; the v4 key and its contents are left untouched for audit/rollback.
- Both source and missing-ESPN bounded queries now select only completed statuses (`FT`, `AET`, `PEN`). This prevents the historical-statistics repair loop from paging through 1,883 not-started ESPN fixtures and makes newly completed fixtures eligible on the next daily rescan.
- Added regression assertions for the v5 checkpoint and completed-only query predicate. No D1, KV, Worker deployment, Cron, production resource, data source, or fast-analysis setting was changed.
- CI has not yet run for these commits; do not treat this change as accepted until branch checks pass and the Preview cursor is observed advancing against the v5 key.

### Remaining gates
- TFF league 204 still has 149/149 completed fixtures without statistics; the currently permitted TFF fixture/score feed has no match-level statistics. ESPN has 4 additional completed matches missing statistics. No provider was changed and no values were fabricated.
- Full Hosted Preview HTTP acceptance and a real isolated D1 restore drill remain outstanding. Keep both production Cron triggers and the fast-analysis gate unchanged.


### Follow-up CI result — 2026-12-28 23:03 Europe/Istanbul
- GitHub Actions run 52375182857 for the safe-branch update completed the `validate` job successfully: Worker JavaScript syntax plus all 24 regression steps passed, including the cross-source matching and data-center release-gate checks. The deploy job was skipped; no production deployment occurred.
- The Preview URL root was checked again through the public web inspection channel and returned an inaccessible/internal-error response. This remains a tooling/endpoint reachability limitation, not a successful Hosted Preview HTTP acceptance.
- Worker safe branch now compares 19 commits ahead / 0 behind main; frontend safe branch remains identical to main. The completed-only v5 change is committed and CI-validated, but has not been deployed to the Preview Worker and the v5 KV checkpoint has not yet been observed running.
