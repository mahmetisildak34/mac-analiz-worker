import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import test from "node:test";
import { DatabaseSync } from "node:sqlite";
import { reconcileOverdueFinal } from "../worker.js";


const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const sql = worker.split("\n").find(line => line.includes('const sql = "INSERT INTO matches'));
assert.ok(sql, "ESPN archive upsert SQL must be present");
assert.ok(sql.includes("WHERE (matches.league_id IS NOT excluded.league_id"), "upsert must skip rows when values are unchanged");
for (const field of ["league_name","country","kickoff","status","home_team_id","home_team","away_team_id","away_team","home_goals","away_goals"]) {
  assert.ok(sql.includes(`matches.${field} IS NOT excluded.${field}`), `no-op guard must compare ${field}`);
}
assert.ok(!sql.includes("statistics_json=excluded.statistics_json"), "upsert must not overwrite statistics");
assert.ok(!worker.includes("const quotaState = await env.DB.prepare"), "unused quota state read must remain removed");
assert.ok(worker.includes("const reservation = await env.DB.prepare(\n          \"UPDATE mam_api_quota_guard SET used = used + 1"), "atomic quota reservation must remain in place");
console.log("Archive upsert and quota-read regression tests passed.");

test("overdue final requires a matching completed event and preserves each archive format", async t => {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  sql.exec(`CREATE TABLE matches(source,fixture_id,league_id,kickoff,status,home_team_id,
    away_team_id,home_goals,away_goals,raw_json,updated_at,PRIMARY KEY(source,fixture_id))`);
  const kickoff = "2026-11-29T17:00Z", fixture = "espn-ita.1-401874769";
  const competitors = [{id:"4007",homeAway:"away",score:"0"},{id:"104",homeAway:"home",score:"4"}];
  const match = {id:"401874769",date:kickoff,status:{type:{name:"STATUS_FULL_TIME",completed:true}},competitors};
  const insert = sql.prepare("INSERT INTO matches VALUES (?,?,?,?,?,?,?,?,?,?,NULL)");
  const raw = {id:match.id,competitions:[{competitors:competitors.map(team => ({...team,score:"0"}))}]};
  insert.run("ESPN",fixture,"135",kickoff,"NS","104","4007",0,0,JSON.stringify(raw));
  insert.run("app",fixture,"135",kickoff,"NS","104","4007",null,null,JSON.stringify({fixture:{id:fixture},other:"keep"}));
  const db = {
    prepare(query) { return {bind(...params) { return {first:()=>sql.prepare(query).get(...params),run:()=>sql.prepare(query).run(...params)}; }}; },
    batch(statements) { return statements.map(statement => statement.run()); }
  };
  t.mock.method(globalThis,"fetch",async () => Response.json({header:{id:match.id,competitions:[match]}}));
  const now = new Date("2026-12-03T10:00Z");
  match.status.type.completed=false;
  const cursor=await reconcileOverdueFinal(db,now,null);
  assert.equal(sql.prepare("SELECT count(*) n FROM matches WHERE status='NS'").get().n,2);
  assert.equal(await reconcileOverdueFinal(db,now,cursor),null);
  match.status.type.completed=true;
  competitors[0].id="wrong";
  await reconcileOverdueFinal(db,now,null);
  assert.equal(sql.prepare("SELECT count(*) n FROM matches WHERE status='NS'").get().n,2);
  competitors[0].id="4007";
  await reconcileOverdueFinal(db,now,null);
  const rows=sql.prepare("SELECT * FROM matches ORDER BY source").all();
  for (const row of rows) assert.deepEqual([row.status,row.home_goals,row.away_goals],["FT",4,0]);
  assert.deepEqual(JSON.parse(rows[0].raw_json).competitions[0].competitors.map(team=>team.score),["0","4"]);
  assert.deepEqual(JSON.parse(rows[1].raw_json),{fixture:{id:fixture,status:{short:"FT"}},other:"keep",goals:{home:4,away:0}});
  assert.equal(await reconcileOverdueFinal(db,now,null),null);
});
