# Maç Analiz Merkezi — scheduled audit 2026-12-29 06:03 Europe/Istanbul

## Pre-work state and protection
- Rechecked both repositories and the existing safe branch through GitHub. Worker PR #80 remains open, draft, and mergeable; head SHA observed: 98c458b2cba666c95b4ad35fa9b4640ba80349eb. Worker PR #79 is merged. Frontend PR #110 was reported merged in the prior run and no change was made to it.
- Worker safe branch remains the PR #80 head; no rebase, force push, merge, reset, or unrelated PR modification performed.
- Existing open PRs were not changed. The deployed Worker name is `odd-sunset-6c83`.

## Cloudflare live read-only state
- Cloudflare account authentication succeeded.
- D1 databases visible: `mac-analiz-arsiv` (production), `mac-analiz-preview`, and `mam-statistics-isolated-test`.
- KV namespaces visible: `MAM_MATCH_HISTORY`, `MAM_KV_PREVIEW`, `MAM_PREVIEW_VERIFIED_SNAPSHOT_20261209`, `MAM_PREVIEW_RESTORE_TEST_20261210`, `MAM_KV_PREVIEW_BACKUP_20261203`, and `MAM_RECOVERY_SNAPSHOT_20261207`.
- Live production Worker remains on deployment `ad64cf6e-22c1-462f-b1a5-6bdbcc5874d3`, version `066c4ba9-03c6-4a85-bcad-3c86cafcaec6`; bindings still point to production D1 `mac-analiz-arsiv` and production KV `MAM_MATCH_HISTORY`.
- Cron schedules remain exactly `1 21 * * *` and `*/5 * * * *`. No Cloudflare resources were mutated.

## Fresh Preview D1 read-only checks
- `matches`: 11,145 rows across 16 competitions; 9,169 completed.
- TFF competition 204: 164 fixtures, 149 completed; 149 completed matches have empty `statistics_json`.
- ESPN completed matches now show zero missing `statistics_json` in the current Preview D1 snapshot (9,019 FT + 1 AET). This supersedes the earlier four-ESPN-statistics gap; do not repeat that repair.
- Verified TFF history contains 149 fixtures / 298 team rows. TFF team-match links contain 328 side rows / 164 fixtures. Total team-match links remain 5,988 side rows / 3,345 fixtures.
- Verified link candidate view returns 1,376 side rows / 688 fixtures.
- Identity review queue: 1,493 pending rows covering 353 distinct provider team IDs; no automatic approval performed.
- TFF raw match payload sample (fixture `tff-318096`) contains verified schedule, match identity, score and TFF match-detail URL, but no team provider IDs and no statistics payload. The same is true of the next sampled TFF fixture.
- All D1 calls in this run were read-only; no rows were written.

## Public data behaviour and source constraint
- Current public search located detailed match stats for Boluspor–Manisa FK (7 Aug 2026) on FotMob, including possession, shots and box touches: https://www.fotmob.com/matches/boluspor-vs-manisa-futbol-kulubu/2t46wty4
- Public results also show the same fixture on Sahadan with detailed stats: https://www.sahadan.com/mac/boluspor-vs-manisa-fk/c0ni80jdwuqytpn9blgk52784/anlatim
- These are not configured MAM sources. No ingestion, provider change, copying, or source substitution was performed because the instruction explicitly prohibits changing data sources.
- TFF's official match detail URL recorded in the existing raw payload was not accessible through the current web fetch attempt: https://www.tff.org/default.aspx?pageID=29&macId=318096

## Acceptance / release gates
- PR #80 still has not demonstrated full Hosted Preview HTTP/browser acceptance. Its Cloudflare PR comment reports Preview URL unavailable.
- No isolated D1 restore drill was performed; merely having D1 databases and KV snapshot namespaces is not proof of a restore.
- The 24-hour incremental logic and cursor v5 remain code-level only; full-cycle execution and end-to-end acceptance remain unproven.
- The 00:01 fallback and five-minute Cron remain enabled.
- Fast-analysis release gate remains false. Poisson v1.2, other engines, existing source integrations, archive, production D1/KV, and production Worker remain untouched.

## Outcome
- No code or production data changes were justified in this run. The key delta is that the four ESPN statistics previously reported missing are now present in Preview; only the 149 TFF completed fixtures remain without statistics.
- Remaining user-level decision: whether to authorize a new match-statistics source (e.g. FotMob/Sahadan), or instead provide/approve an official TFF detail-data contract that supplies the 149 match statistics. Without one of these, filling the statistics would require violating the source constraint or fabricating data.
