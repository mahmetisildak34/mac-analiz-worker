# Maç Analiz Merkezi — scheduled audit 2026-12-29 14:03 Europe/Istanbul

## GitHub state checked first
- Repositories remain accessible: `mahmetisildak34/mac-analiz-merkezi` and `mahmetisildak34/mac-analiz-worker`.
- Both contain `safe/mam-continuous-update-20261129`.
- Worker safe branch head before this audit: `3ff6512fcb8492237966455f30501c0860fb9563`.
- Frontend PR #110 and Worker PR #79 are merged.
- Worker PR #80 remains open, draft, mergeable, based on `main`; head is `3ff6512fcb8492237966455f30501c0860fb9563`.
- Protected Worker PRs #70, #69, #67, #57, #55, #47, #27, #12, #8 and #4 are all still open. No PR was changed.
- Latest Actions run for the Worker head: run 52497194940. `validate` succeeded; `Workers Builds: odd-sunset-6c83` succeeded; `deploy` was skipped. This is not a production deploy.
- Cloudflare PR comment says branch build was deployed but its Preview URL was unavailable. A public GET attempt to the supplied preview host was not accessible. Hosted Preview HTTP/browser acceptance therefore remains unproven.

## Cloudflare live state (read-only)
- Worker `odd-sunset-6c83` production deployment remains version `066c4ba9-03c6-4a85-bcad-3c86cafcaec6`, deployment `ad64cf6e-22c1-462f-b1a5-6bdbcc5874d3`.
- Production Cron triggers remain exactly `1 21 * * *` and `*/5 * * * *`.
- Production bindings remain D1 `mac-analiz-arsiv` and KV `MAM_MATCH_HISTORY`; release gate `MAM_DATA_CENTER_B_RELEASE_GATE=false`.
- Worker preview subdomain setting reports `enabled=true` and `previews_enabled=true`; despite this, the current PR bot comment says the Preview URL is unavailable.
- No Worker, Cron, D1 or KV resource was mutated.

## Current Preview D1 evidence
All queries were SELECT-only; each returned `rows_written=0` and `changed_db=false`.
- `matches`: 11,145 rows across 16 league IDs.
- Status distribution: ESPN FT 9,019; ESPN AET 1; ESPN CANC 4; ESPN HT 2; ESPN LIVE 9; ESPN NS 1,883; TFF FT 149; TFF NS 78.
- Completed-match statistics gap is now 149, all TFF FT. ESPN completed-match statistics gap is 0. This corrects the earlier 153 figure; the four ESPN gaps are no longer present in the current Preview D1.
- `mam_team_match_links`: 5,988 side rows (ESPN 5,638; FAF 22; TFF 328).
- `mam_verified_history_link_candidates`: 1,376 side rows (ESPN 1,058; FAF 20; TFF 298).
- `mam_verified_history_matches`: 1,502 rows.
- Current Preview D1 Time Travel bookmark was readable. Current bookmarks for production archive D1 and isolated test D1 were also readable. No restore was attempted.

## KV and recovery evidence
- Six KV namespaces are present, including production, Preview, Preview backup, verified snapshot, restore-test and recovery snapshot namespaces.
- The 2026-12-28 recovery manifest in the recovery snapshot reports 408 total backup keys and 408/408 verified by exact text-value readback plus source-key/source-namespace metadata checks.
- The same manifest records D1 Time Travel bookmarks for production, Preview and isolated test databases.
- The manifest explicitly says the restore procedure was not executed. The backups are present and the manifest is readable, but a full D1/KV restore drill is not proven.
- The older Preview backup, verified snapshot and restore-test namespaces each expose the same 29 top-level state keys. No KV values were written or deleted.

## 24-hour update / release gate
- The safe-branch source and prior CI evidence contain the independent v5 cross-source cursor path and completed-only predicates; the older v4 cursor remains preserved.
- A complete v5 cycle has not been observed on an isolated Hosted Preview Worker. Since the Preview URL is unavailable and HTTP acceptance failed, the 24-hour mechanism is not accepted end-to-end.
- The 00:01 Cron remains enabled. The five-minute Cron remains enabled. Fast-analysis release gate remains false.
- Poisson v1.2, other engines, provider integrations, archive schema and production resources were not changed.

## Public behavioural references checked 2026-12-29
- Sofascore Google Play listing reports an update on 2026-12-28 and describes real-time alerts, live play-by-play statistics, shot maps and detailed box scores: https://play.google.com/store/apps/details?id=com.sofascore.results
- FotMob Google Play listing reports an update on 2026-12-15 and describes detailed match statistics (including xG and shot maps), live text commentary and score updates: https://play.google.com/store/apps/details?id=com.mobilefootie.wc2010
- These are behavioural references only, not approval to add or ingest a new data provider.

## Outcome
No application-code or production change was justified in this run: the remaining blocker is TFF's 149 completed matches with no detailed statistics in the existing data flow, and the Hosted Preview URL is unavailable despite successful branch build. The existing-source constraint prevents fabricating or importing unapproved third-party statistics. This audit records the corrected current gap (149, not 153), confirms the protected PR and Cron states, and preserves the distinction between successful CI/build and failed/unavailable end-to-end Preview acceptance.
