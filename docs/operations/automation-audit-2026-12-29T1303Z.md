# Maç Analiz Merkezi — scheduled audit 2026-12-29 13:03 Europe/Istanbul

## GitHub state checked before work
- Both repositories and the named safe branches were checked. Frontend safe branch is identical to main (0 ahead / 0 behind). Worker safe branch is 27 commits ahead / 0 behind main.
- Frontend PR #110 and Worker PR #79 are closed/merged. Worker PR #80 remains open, draft, and its latest recorded Cloudflare preview comment reports a successful Preview deployment for commit 891c950117b72d06a524b380d6e6961cba6d2ccb at https://4a9572bb-odd-sunset-6c83.m-ahmetisildak34.workers.dev.
- GitHub Actions run 52470052350 for commit 891c950 completed successfully (Deploy Cloudflare Worker workflow). PR #80 was not merged or modified. Named protected PRs #70, #69, #67, #57, #55, #47, #27, #12, #8, #4 were not modified.
- No repository source change was justified by the fresh data evidence; this record is the only change in this run.

## Cloudflare production state
- Authenticated Cloudflare account and read live D1/KV inventories.
- Production Worker odd-sunset-6c83 remains on deployment ad64cf6e-22c1-462f-b1a5-6bdbcc5874d3 / version 066c4ba9-03c6-4a85-bcad-3c86cafcaec6.
- Live Worker architecture readback still shows production D1 mac-analiz-arsiv and production KV MAM_MATCH_HISTORY. Cron triggers remain */5 * * * * and 1 21 * * *.
- No production Worker, Cron, D1, KV, or release-gate setting was mutated.

## Fresh Preview D1 read-only audit
All SQL calls were SELECT-only; Cloudflare metadata reported rows_written=0 and changed_db=false.
- matches: 11,145 rows, 16 distinct leagues.
- Completed-match statistics:
  - ESPN AET: 1, missing stats 0.
  - ESPN FT: 9,019, missing stats 0.
  - TFF FT: 149, missing stats 149.
  - Therefore 149 completed-match statistics remain missing, all in TFF; the four cancelled ESPN fixtures are not completed-stat gaps and must not be counted.
- mam_team_match_links: 5,988 side rows, 3,345 provider fixtures, 215 canonical teams.
- mam_verified_history_link_candidates: 1,376 side rows. Prior audit established 0 candidate rows missing from mam_team_match_links; do not repeat that insertion.
- mam_team_identity_review_queue: 1,493 pending rows covering 353 distinct provider team IDs. No automatic approval or guessed canonical identity was applied.

## Hosted Preview and recovery
- GitHub's Cloudflare bot comment confirms the PR #80 Preview version deployed for commit 891c950. Direct web fetch of its Preview URL returned an internal/unavailable response in this run, so endpoint/HTTP/browser acceptance remains unproven. CI success is not a substitute for end-to-end acceptance.
- Three D1 databases and six KV namespaces remain visible. The previous recovery manifest documents 408/408 exact KV backup-value readbacks (380 production + 28 Preview) and three D1 Time Travel bookmarks. This run did not repeat all 408 readbacks and did not perform a D1 restore.
- A D1 restore drill was not attempted because the user explicitly prohibits resets/table clearing; a restore would be destructive to the isolated test database unless a separately preserved drill target is established. No such safe disposable target was confirmed.
- The preview Worker version is separate from production; production remains unchanged.

## Public behaviour references refreshed
- Sofascore official widget documentation says widget data is live and changes with on-field events: https://corporate.sofascore.com/widgets
- Sofascore's official API availability FAQ says it does not share provider data sources as API endpoints because of provider agreements: https://sofascore.helpscoutdocs.com/article/129-sports-data-api-availability
- FotMob's official Google Play listing advertises instant live-score notifications and detailed match statistics, and reports an app update dated 2026-12-15: https://play.google.com/store/apps/details?id=com.mobilefootie.wc2010
- These are behaviour references only. No provider, design, or data-source integration was changed.

## Outcome and remaining gates
- The completed-statistics gap is exactly 149 TFF FT matches. Existing TFF fixture/score payloads do not contain match-level statistics; filling them without a permitted source would fabricate data or violate the instruction not to change sources.
- The 24-hour incremental logic remains represented in the PR #80 branch and CI passes, but the Preview endpoint could not be HTTP-verified. No full 24-hour cycle/late-statistics recheck was observed in this run.
- Do not disable the 1 21 * * * fallback Cron, do not change the */5 * * * * Cron, and do not enable fast analysis. Poisson v1.2 and all other engines remain unchanged.
- No data was deleted, reset, truncated, exported as ZIP, or overwritten. No production publication was made.
