# Maç Analiz Merkezi — scheduled audit (2026-12-29 08:03 Europe/Istanbul)

## Scope and safety
- Read-only inspection only in this run. No D1/KV writes, no Worker deployment, no Cron changes, no PR merge, no data deletion/reset.
- Confirmed safe branch exists in both repositories: `safe/mam-continuous-update-20261129`.
- Worker PR #80 remains open and draft. The requested historical PRs remain separate; no changes made to them.
- PR #80 was updated at 2026-12-29T03:05:36Z. Its Cloudflare bot comment reports a branch preview deployment for commit `8a795b4559d32bcdcb122b7c9c80be219ff65665` and URL `https://01cc02eb-odd-sunset-6c83.m-ahmetisildak34.workers.dev`.
- Attempted public preview URL inspection via web open; the request returned an internal access error. Therefore HTTP/API end-to-end Preview acceptance is NOT claimed.

## Cloudflare live inventory
- D1 inventory: `mac-analiz-preview` (UUID `704a5c24-491f-455f-b62a-23752083f085`), `mac-analiz-arsiv` (UUID `b3103550-8f93-4109-8a24-e0095c49e666`), and `mam-statistics-isolated-test` (UUID `fb9b42cc-8d96-4911-b193-0983527ee593`).
- KV inventory: six namespaces currently visible, including `MAM_MATCH_HISTORY`, `MAM_PREVIEW_VERIFIED_SNAPSHOT_20261209`, `MAM_KV_PREVIEW`, `MAM_PREVIEW_RESTORE_TEST_20261210`, `MAM_KV_PREVIEW_BACKUP_20261203`, `MAM_RECOVERY_SNAPSHOT_20261207`.
- Deployed Worker architecture inspection confirms production Worker `odd-sunset-6c83` is bound to production D1 `mac-analiz-arsiv` and KV `MAM_MATCH_HISTORY`; schedules observed are `*/5 * * * *` and `1 21 * * *`. No schedule was changed.
- Production deployment inventory latest deployment remains dated 2026-11-29T15:32:00Z. The PR preview comment and deployed production version are distinct facts; no production deployment was made in this run.

## Read-only Preview D1 checks
Database queried: `mac-analiz-preview`. Its schema includes `matches`, `mam_team_match_links`, `mam_team_identity_review_queue`, `mam_verified_history_matches`, and the rolling-analysis generation/staging tables.

Observed match rows by source/status:
- ESPN AET: 1 (stats present)
- ESPN CANC: 4 (cancelled; not completed fixtures)
- ESPN FT: 9,019 (stats present)
- ESPN HT: 2 (stats present)
- ESPN LIVE: 9
- ESPN NS: 1,883
- TFF FT: 149 (statistics_json missing)
- TFF NS: 78

Other read-only counts:
- `mam_team_match_links`: 5,988
- `mam_team_identity_review_queue`: 1,493
- `mam_verified_history_matches`: 1,502
- `mam_b_generations`: 34

Correction to older summaries: the four ESPN rows previously called missing completed-match statistics are currently `CANC`, not completed. Do not count them as completed-statistics gaps. The confirmed completed-statistics gap in this Preview DB is the 149 TFF FT rows.

## Current acceptance status
- The Preview D1 is populated and schema-readable.
- PR #80's Cloudflare branch preview is reported deployed by the GitHub bot, but the Preview HTTP endpoint could not be inspected in this run; end-to-end acceptance remains unverified.
- No actual D1 restore drill was performed.
- No TFF statistics were fabricated or imported from an additional provider.
- No production write/deployment or quick-analysis activation occurred.
