import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { runInNewContext } from "node:vm";
import test from "node:test";

const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const source = worker.slice(worker.indexOf("async function syncEspnFixturesToD1("),
  worker.indexOf("async function buildPriorityLeagueStatus("));

test("recent ESPN boards revisit partial days, protect finals and stay within the request budget", async () => {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`CREATE TABLE matches (
    source TEXT, fixture_id TEXT, league_id TEXT, league_name TEXT, country TEXT, kickoff TEXT,
    status TEXT, home_team_id TEXT, home_team TEXT, away_team_id TEXT, away_team TEXT,
    home_goals INTEGER, away_goals INTEGER, statistics_json TEXT, raw_json TEXT, updated_at TEXT,
    PRIMARY KEY (source, fixture_id)
  );
  INSERT INTO matches(source,fixture_id,league_id,kickoff,status,home_goals,away_goals,statistics_json) VALUES
    ('ESPN','espn-eng.1-101','39','2026-11-29T12:00Z','NS',0,0,'keep'),
    ('ESPN','espn-eng.1-102','39','2026-11-29T13:00Z','FT',2,1,'keep');`);
  const times = [];
  const keys = new Map([
    ["mam:espn-summary-queue:v1", []], ["mam:espn-summary-deferred:v1", []],
    ["mam:espn-summary-done:v1", ["ESPN:espn-eng.1-101","ESPN:espn-eng.1-102","ESPN:espn-eng.1-103"]],
    ["mam:espn-summary-discovery-last:v1", Date.now()]
  ]);
  const kv = {
    async get(key, type) { const value = keys.get(key); return value === undefined ? null :
      type === "json" && typeof value === "string" ? JSON.parse(value) : value; },
    async put(key, value) { keys.set(key, value); },
    async delete(key) { keys.delete(key); }
  };
  const DB = {
    prepare(sql) {
      return { sql, bind(...args) { return { sql, args }; } };
    },
    async batch(statements) {
      return statements.map(({sql,args})=>({meta:{changes:sqlite.prepare(sql).run(...args).changes}}));
    }
  };
  const fixture = (id, status, scores) => ({
    id:String(id),date:"2026-11-29T14:00Z",status:{type:status},
    competitions:[{competitors:["home","away"].map((homeAway, i)=>({
      homeAway,team:{id:String(i+1),displayName:homeAway},score:scores[i]
    }))}]
  });
  const final = {state:"post",completed:true,name:"STATUS_FINAL"};
  const sync = runInNewContext(source + "\nsyncEspnFixturesToD1", {
    Date,ESPN_BASE:"https://espn.test",console:{log(){}},Response,
    fetch: async value => {
      const url = new URL(value);
      times.push(url);
      return Response.json({events:url.pathname.includes("/eng.1/")&&url.searchParams.get("dates").includes("-")?[
        fixture(101,final,[1,1]),
        fixture(102,final,[9,9]),
        fixture(103,{state:"in",name:"STATUS_HALFTIME"},[0,1]),
        fixture(104,{state:"post",completed:true,name:"STATUS_CANCELED"},[0,0]),
        fixture(105,final,[null,null])
      ]:[]});
    }
  });
  try {
    const start = new Date("2026-11-29T15:00:00Z");
    for (let tick=0; tick<4; tick++) {
      await sync({DB,MAM_KV:kv},1,0,10,new Date(start.getTime()+tick*300000));
    }
    const recent=times.filter(url=>url.searchParams.get("dates")==="20261128-20261129");
    assert.equal(new Set(recent.map(url=>url.pathname)).size,16);
    assert.ok(times.length<=40);
    const repeated = await sync({DB,MAM_KV:kv},1,0,10,new Date(start.getTime()+20*60000));
    assert.equal(repeated.saved,0,"the next cycle must not rewrite an unchanged fixture");

    const rows=sqlite.prepare("SELECT fixture_id,status,home_goals,away_goals,statistics_json FROM matches ORDER BY fixture_id").all();
    assert.deepEqual(rows.map(r=>Object.values(r)),[
      ["espn-eng.1-101","FT",1,1,"keep"],
      ["espn-eng.1-102","FT",2,1,"keep"],
      ["espn-eng.1-103","HT",0,1,null],
      ["espn-eng.1-104","CANC",null,null,null]
    ]);
  } finally { sqlite.close(); }
});
