import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "../worker.js";

test("daily TFF sync serves decoded First League fixtures separately from Süper Lig", async t => {
  const snapshots = new Map();
  const env = {
    MAM_KV: {
      async put(key, value) { snapshots.set(key, value); },
      async get(key, type) {
        const value = snapshots.get(key);
        return value && type === "json" ? JSON.parse(value) : value ?? null;
      }
    }
  };
  const special = { "İ": 0xdd, "Ğ": 0xd0, "ğ": 0xf0, "ı": 0xfd, "Ş": 0xde };
  const calls = [];
  t.mock.method(globalThis, "fetch", async url => {
    const { searchParams } = new URL(url);
    const isFirstLeague = searchParams.get("pageID") === "142";
    const round = Number(searchParams.get("hafta") || 16);
    if (isFirstLeague) calls.push(round);
    const html = isFirstLeague
      ? `<td class=haftaNoActive><a href=Default.aspx?pageID=142&hafta=${round}#mac> ${round}</a></td>
         <tr class="haftaninMaclariTr">
           <td><span id="fixture_lblTarih">29.11.2026</span><span id="fixture_lblSaat">13:30</span></td>
           <td><span id="fixture_Label4">PENDİKSPOR A.Ş.</span></td>
           <td><a href="Default.aspx?pageId=29&macId=318241">3 - 0</a></td>
           <td><span id="fixture_Label1">IĞDIR FK</span></td>
           <td>Detaylar</td>
         </tr>`
      : round <= 9
        ? `<tr>29.11.2026 19:00 Gençlerbirliği ${round} - Göztepe ${round} Detaylar</tr>`
        : "<table></table>";
    return new Response(Uint8Array.from(html, char => special[char] ?? char.charCodeAt(0)), {
      headers: { "Content-Type": "text/html; charset=windows-1254" }
    });
  });

  const request = new Request("https://local.test/api/first-league/fixtures");
  const cold = await worker.fetch(request, env);
  assert.equal(cold.status, 200);
  assert.equal((await cold.json()).fixtures.length, 1);
  assert.equal(snapshots.size, 0);
  assert.deepEqual(calls.splice(0), [16]);

  await worker.scheduled({ cron: "*/5 * * * *", scheduledTime: Date.parse("2026-11-29T03:00:00Z") }, env);
  const response = await worker.fetch(request, env);
  assert.equal(response.status, 200);
  const { fixtures } = await response.json();
  assert.deepEqual(calls, [16, 15, 17]);
  assert.equal(fixtures.length, 1);
  assert.equal(fixtures[0].fixture.id, "tff-match-318241");
  assert.equal(fixtures[0].fixture.date, "2026-11-29T13:30:00+03:00");
  assert.equal(fixtures[0].league.id, 204);
  assert.equal(fixtures[0].teams.home.name, "PENDİKSPOR");
  assert.equal(fixtures[0].teams.away.name, "IĞDIR FK");
  assert.equal(fixtures[0].fixture.status.short, "NS");
  const superLig = JSON.parse(snapshots.get("superlig:fixtures:2026-27"));
  assert.equal(superLig.count, 9);
  assert.equal(superLig.fixtures[0].teams.home.name, "Gençlerbirliği 1");
});
