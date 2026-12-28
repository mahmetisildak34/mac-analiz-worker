# Maç Analiz Merkezi — scheduled audit 2026-12-29 02:03 Europe/Istanbul

## GitHub state checked before work
- Both repositories are accessible: `mahmetisildak34/mac-analiz-merkezi` and `mahmetisildak34/mac-analiz-worker`.
- Both safe branches `safe/mam-continuous-update-20261129` exist.
- Frontend safe branch is identical to `main` (0 ahead / 0 behind).
- Worker safe branch is 21 commits ahead / 0 behind `main`; 13 changed files. No reset, rebase, force-push, merge, or branch rewrite performed.
- PR #80 remains open, draft, and mergeable. PR #110 and Worker PR #79 are merged. Existing open Worker PRs were enumerated; no PR was modified.
- GitHub Actions run 52385391064 for the checked Worker head completed with `validate: success` (28 named syntax/regression steps); `deploy: skipped`. This is not evidence of a new Preview deployment or production deployment.

## Cloudflare live read-only verification
- Authenticated Cloudflare account read succeeded.
- Deployed Worker `odd-sunset-6c83` is on version `066c4ba9-03c6-4a85-bcad-3c86cafcaec6`; deployment ID `ad64cf6e-22c1-462f-b1a5-6bdbcc5874d3`.
- Live production bindings remain D1 `mac-analiz-arsiv` and KV `MAM_MATCH_HISTORY`.
- Cron schedules remain `1 21 * * *` and `*/5 * * * *`; no schedule or deployed Worker version was changed.
- The deployed version has an enabled preview endpoint: `https://066c4ba9-odd-sunset-6c83.m-ahmetisildak34.workers.dev`. Direct HTTP inspection through the available web channel returned an internal/unavailable error, so endpoint acceptance is not claimed.

## Preview D1 SELECT-only audit
- Preview database: `mac-analiz-preview` (`704a5c24-491f-455f-b62a-23752083f085`).
- `matches`: 11,141 rows across 16 league IDs.
- Completed match statistics gap: ESPN FT 9,023 rows / 4 missing; ESPN AET 1 / 0 missing; TFF FT 149 / 149 missing. Total missing completed-match statistics: 153.
- `mam_team_match_links`: 5,988 side rows across 3,345 provider fixtures.
- `mam_verified_history_link_candidates`: 1,376 side rows across 688 fixtures.
- All successful SQL statements were SELECT-only; Cloudflare D1 metadata reports `rows_written=0`. No Preview or production data was changed.

## Incremental mechanism and release gates
- The Worker safe branch includes the independent v5 cross-source scan cursor and completed-only ESPN predicates; legacy v4 cursor remains preserved.
- CI regression suite passes, but the v5 cursor has not been observed completing a full 24-hour cycle in the isolated Preview Worker.
- Full Hosted Preview HTTP/browser acceptance is not established; the direct endpoint inspection failed.
- The 408/408 KV backup-copy exact-readback and three D1 Time Travel bookmark evidence remains the prior recovery evidence. No D1 restore drill was performed in this run; bookmark presence is not restore proof.
- Existing TFF feed supplies fixtures/scores, not the per-match statistics absent from 149 completed TFF fixtures. Four ESPN completed fixtures also remain without usable stats. No stats were fabricated and no source/provider was added.
- Fast-analysis gate remains disabled. Keep both production Cron triggers and all other automations unchanged.

## Current public behaviour references (checked 2026-12-29)
- Sofascore's official live scores page describes automatic live score and statistics updates without manual refresh: https://www.sofascore.com/
- FotMob's official Google Play listing describes instant live-score alerts and detailed match statistics; listing reports an update on 2026-12-15: https://play.google.com/store/apps/details?id=com.mobilefootie.wc2010
- These are product-behaviour references only, not a provider API contract or permission to ingest third-party data.

## Outcome
No code or data mutation was justified by this run's evidence. No D1, KV, production Worker, Cron, PR, Poisson v1.2, other engine, or unrelated automation was modified. Production release remains gated on complete Preview end-to-end acceptance, a real isolated D1 restore drill, a full 24-hour incremental repair cycle, and resolution of the 153 missing completed-match statistics under the existing source constraint.
