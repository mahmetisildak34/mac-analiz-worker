import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import worker, { rollingScoreboards } from "../worker.js";
import adapter from "../a4-b-data-center-adapter.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const wrangler = JSON.parse(fs.readFileSync(path.join(root, "wrangler.jsonc"), "utf8"));
const workerSource = fs.readFileSync(path.join(root, "worker.js"), "utf8");
function guardedDb() {
  const tracker = { calls: 0 };
  tracker.DB = { prepare() { tracker.calls++; throw new Error("DB must not be reached while B is disabled"); } };
  return tracker;
}

test("B release gate requires both exact environment approval and KV runtime switch, failing closed on errors", async () => {
  assert.equal(await adapter.isDataCenterEnabled({}), false);
  assert.equal(await adapter.isDataCenterEnabled({ MAM_DATA_CENTER_B_RELEASE_GATE: "true" }), false);
  assert.equal(await adapter.isDataCenterEnabled({ MAM_DATA_CENTER_B_RELEASE_GATE: "false", MAM_KV: { get: async () => "on" } }), false);
  assert.equal(await adapter.isDataCenterEnabled({ MAM_DATA_CENTER_B_RELEASE_GATE: "true", MAM_KV: { get: async () => "off" } }), false);
  assert.equal(await adapter.isDataCenterEnabled({ MAM_DATA_CENTER_B_RELEASE_GATE: "true", MAM_KV: { get: async () => { throw Error("KV unavailable"); } } }), false);
  assert.equal(await adapter.isDataCenterEnabled({ MAM_DATA_CENTER_B_RELEASE_GATE: "true", MAM_KV: { get: async () => "on" } }), true);
});

test("daily preparation exits before D1 access when either switch is closed", async () => {
  const releaseClosed = guardedDb();
  let kvReads = 0;
  await worker.scheduled({ cron: adapter.DAILY_B_CRON_UTC }, {
    MAM_DATA_CENTER_B_RELEASE_GATE: "false",
    MAM_KV: { async get() { kvReads++; return "on"; } },
    DB: releaseClosed.DB
  }, {});
  assert.equal(kvReads, 0, "the release gate short-circuits before KV or D1 when env approval is absent");
  assert.equal(releaseClosed.calls, 0);

  const runtimeClosed = guardedDb();
  await worker.scheduled({ cron: adapter.DAILY_B_CRON_UTC }, {
    MAM_DATA_CENTER_B_RELEASE_GATE: "true",
    MAM_KV: { async get() { throw Error("obsolete trigger touched KV"); } },
    DB: runtimeClosed.DB
  }, {});
  assert.equal(runtimeClosed.calls, 0);
});

test("fixture-bundle endpoint returns fast no-store 503 and never reads D1 when disabled or KV fails", async () => {
  const request = new Request("https://worker.test/api/data-center/fixture-bundle?provider=espn&fixtureId=fixture-1");
  const closedEnvironments = [
    { DB: null },
    { MAM_DATA_CENTER_B_RELEASE_GATE: "false", MAM_KV: { async get() { return "on"; } } },
    { MAM_DATA_CENTER_B_RELEASE_GATE: "true", MAM_KV: { async get() { return "off"; } } },
    { MAM_DATA_CENTER_B_RELEASE_GATE: "true", MAM_KV: { async get() { throw Error("KV unavailable"); } } }
  ];
  for (const env of closedEnvironments) {
    const tracker = guardedDb();
    const response = await worker.fetch(request, { ...env, DB: tracker.DB }, {});
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.match(await response.text(), /B snapshot is unavailable/);
    assert.equal(tracker.calls, 0, "closed B must not touch D1");
  }
});

test("an opened gate reaches only the B read and keeps D1 failure on the existing fallback response", async () => {
  let d1Reads = 0;
  const response = await worker.fetch(
    new Request("https://worker.test/api/data-center/fixture-bundle?provider=espn&fixtureId=fixture-1"),
    { MAM_DATA_CENTER_B_RELEASE_GATE: "true", MAM_KV: { async get() { return "on"; } },
      DB: { prepare() { d1Reads++; throw Error("isolated unavailable-schema simulation"); } } },
    {}
  );
  assert.ok(d1Reads > 0, "the two-key gate permits the endpoint to attempt the B read");
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
});

test("both release defaults remain false and the five-minute cron is preserved", () => {
  assert.equal(wrangler.vars.MAM_DATA_CENTER_B_RELEASE_GATE, "false");
  assert.equal(wrangler.previews.vars.MAM_DATA_CENTER_B_RELEASE_GATE, "false");
  assert.deepEqual(wrangler.triggers.crons, ["*/5 * * * *", adapter.DAILY_B_CRON_UTC]);
  assert.ok(workerSource.includes('if (event?.cron !== "*/5 * * * *") return;'));
});

test("three ticks refresh every ESPN competition across the Istanbul date boundary", () => {
  const ids = new Set();
  for (const minute of ["20:55", "21:00", "21:05"]) {
    const jobs = rollingScoreboards(new Date("2026-11-29T" + minute + ":00Z"));
    assert.equal(jobs.length, 15);
    const expected = minute === "20:55" ? ["20261128","20261129","20261130"] : ["20261129","20261130","20261201"];
    assert.deepEqual([...new Set(jobs.map(job => job.date))], expected);
    for (const job of jobs) ids.add(job.league[0]);
  }
  assert.equal(ids.size, 15);
  assert.ok(!ids.has("204")); // First League uses the separate official TFF refresh.
});

test("00:01 preparation fallback stays scheduled but fail-closed until Preview acceptance", async () => {
  assert.ok(wrangler.triggers.crons.includes(adapter.DAILY_B_CRON_UTC));
  assert.match(workerSource, /if \(event\?\.cron === bAdapter\.DAILY_B_CRON_UTC\)/);
  const tracker = guardedDb();
  await worker.scheduled({ cron: adapter.DAILY_B_CRON_UTC }, {
    DB: tracker.DB, MAM_DATA_CENTER_B_RELEASE_GATE: "false",
    MAM_KV: { async get() { throw Error("closed release gate must not reach KV"); } }
  }, {});
  assert.equal(tracker.calls, 0, "the retained fallback remains disabled until both release gates are approved");
});


test("rolling scoreboards honor the reduced maintenance budget without splitting a league window", () => {
  const tick = new Date("2026-12-07T03:00:00Z");
  const jobs = rollingScoreboards(tick, 10);
  assert.equal(jobs.length, 9);
  assert.equal(new Set(jobs.map(job => job.league[0])).size, 3);
  for (const id of new Set(jobs.map(job => job.league[0]))) {
    assert.equal(jobs.filter(job => job.league[0] === id).length, 3);
  }
  assert.equal(rollingScoreboards(tick, 0).length, 0);
  assert.equal(rollingScoreboards(tick, 16).length, 15);
  assert.match(workerSource, /rollingScoreboards\(scheduledAt, scoreboardBatchLimit\)/);
});
