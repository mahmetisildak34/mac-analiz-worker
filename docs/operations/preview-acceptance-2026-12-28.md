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
