import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "../worker.js";

test("three daily TFF refreshes publish intact Turkish names from Windows-1254", async t => {
  const values = new Map();
  const env = {
    MAM_KV: {
      async get(key) { return values.get(key) ?? null; },
      async put(key, value) { values.set(key, value); }
    }
  };
  const specialBytes = new Map([["Ğ", 0xd0], ["İ", 0xdd], ["Ş", 0xde],
    ["ğ", 0xf0], ["ı", 0xfd], ["ş", 0xfe]]);
  let day = 1;
  t.mock.method(globalThis, "fetch", async url => {
    const round = Number(new URL(url).searchParams.get("hafta"));
    const html = round <= 9
      ? `<tr>1${day}.12.2026 20:00 Gençlerbirliği ${round} - Göztepe ${round} Detaylar</tr>`
      : "<table></table>";
    const bytes = Uint8Array.from(html, char => specialBytes.get(char) ?? char.charCodeAt(0));
    return new Response(bytes, { headers: { "Content-Type": "text/html; charset=windows-1254" } });
  });

  for (day = 1; day <= 3; day++) {
    await worker.scheduled({
      cron: "*/5 * * * *",
      scheduledTime: Date.parse(`2026-11-2${day}T03:00:00Z`)
    }, env, {});
    const snapshot = JSON.parse(values.get("superlig:fixtures:2026-27"));
    assert.equal(snapshot.count, 9);
    assert.equal(new Set(snapshot.fixtures.map(match => match.fixture.id)).size, 9);
    for (const [i, fixture] of snapshot.fixtures.entries()) {
      assert.equal(fixture.fixture.date, `2026-12-1${day}T20:00:00+03:00`);
      assert.equal(fixture.teams.home.name, `Gençlerbirliği ${i + 1}`);
      assert.equal(fixture.teams.away.name, `Göztepe ${i + 1}`);
    }
  }
});
