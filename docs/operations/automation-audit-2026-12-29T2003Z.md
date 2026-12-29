# Maç Analiz Merkezi — scheduled audit 2026-12-29 20:03 UTC

## Repository and PR state
- Both repositories still contain `safe/mam-continuous-update-20261129`.
- Worker safe branch compares to `main` as 31 commits ahead, 0 behind.
- Worker PR #80 remains open and draft. Its Cloudflare PR comment records Preview deployment for commit `8284c64b80269f6fea7d06ddfe87332efcb2b28d`, deployment ID `7ee7295c-5793-49eb-b94b-7b240a456ad2`, but labels the Preview URL unavailable.
- GitHub Actions run `52516924070` for that commit completed successfully. The `validate` job passed JS syntax and all listed regression steps; `deploy` was skipped by workflow.
- Frontend PR #110 is closed; Worker PR #79 is closed. Worker PRs #70, #69, #67, #57, #55, #47, #27, #12, #8, and #4 remain open and were not modified.
- No code commit, PR merge, rebase, force push, or unrelated PR change made in this run.

## Live Cloudflare state (read-only)
- Production Worker `odd-sunset-6c83` remains on deployment `ad64cf6e-22c1-462f-b1a5-6bdbcc5874d3`, version `066c4ba9-03c6-4a85-bcad-3c86cafcaec6`.
- Production Worker schedules remain `1 21 * * *` and `*/5 * * * *`.
- Production bindings remain D1 `mac-analiz-arsiv` and KV `MAM_MATCH_HISTORY`.
- All three D1 databases are visible. Current Time Travel bookmark reads succeeded for production, preview, and isolated-test D1. These are same-database rollback points, not independent exports; no restore drill was performed.
- KV recovery manifest `__mam_recovery_manifest_20261228T1005Z__` was read from the recovery namespace: 408/408 exact text values had been verified, split 380 production / 28 preview, with source-key/source-namespace metadata checks. The recovery namespace also contains 826 keys total including additional snapshot data. Backup-key metadata records original expiration and metadata. No restore was executed.
- The current preview D1 is readable and remains unchanged: 11,145 matches, 16 competitions, 9,169 completed; TFF competition 204 has 164 fixtures / 149 completed and all 149 completed fixtures have empty statistics_json; total team-match links 5,988 across 3,345 fixtures; pending identity review rows 1,493; verified-history statistics rows 10,386. All D1 statements in this run were read-only (rows_written=0).

## Code-path review
- Worker `scheduled` handler retains the 5-minute ingestion path, bounded ESPN sync, rolling analysis preparation, 24-hour D1 maintenance checkpoint, and throttled cross-source enrichment.
- Cross-source scan cursor key is v5 and completed scans become due again after 24 hours; each invocation uses bounded keyset windows (240 source rows + 120 ESPN rows).
- The separate B data-center preparation still has daily cron constant `1 21 * * *`, is fail-closed behind both env and KV gates, and remains disabled unless explicitly enabled. The existing 5-minute path continues independently.
- No source change, identity auto-approval, data repair, production write, Cron mutation, or quick-analysis gate change was performed.

## Public behavior check
- Sofascore's public football page states scores/statistics update automatically without manual refresh: https://www.sofascore.com/football/world/2026-12-03
- FotMob Google Play listing was updated 15 Dec 2026 and advertises live scores, instant goal notifications, detailed match stats, xG, shot maps, and live commentary: https://play.google.com/store/apps/details?id=com.mobilefootie.wc2010
- These products were used only as behavioral references. They were not added as MAM data sources.

## Acceptance blockers
- Preview URL `https://7ee7295c-odd-sunset-6c83.m-ahmetisildak34.workers.dev` could not be opened by the available web fetcher in this run; GitHub's latest Cloudflare comment also marks it unavailable.
- TFF's existing raw fixture payloads do not include detailed match statistics. All 149 completed TFF fixtures remain without statistics. Publicly visible alternate stats sources are not configured MAM sources and cannot be ingested under the no-source-change instruction.
- The 1,493 provider-team identity candidates have no safe automatic approval basis; no guessing was performed.
- Full Hosted Preview acceptance and a real D1 restore drill remain unproven.

## Outcome
- No code or production mutation was justified. Existing Cron, production Worker, D1/KV, archive, Poisson v1.2, other engines, and quick-analysis release gate remain unchanged.
- Completion requires a reachable Preview endpoint and an authorized/available source contract for TFF match statistics (or verified official TFF detail data).