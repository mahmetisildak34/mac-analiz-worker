import assert from "node:assert/strict";
import test from "node:test";
import repair from "../verified-history-repair.cjs";

const registry = ["236","357"].map(id=>({teamId:"team:espn:"+id,providerIds:[
  {provider:"espn",providerTeamId:id,verified:true}
]}));
const evidence = {
  captureId:"first",capturedAt:"2026-11-29T18:00Z",provider:"espn",
  url:"https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/summary?event=101",
  competitionId:"39",fixtureId:"espn-eng.1-101",kickoff:"2026-11-29T14:00Z",status:"FT",
  home:{providerId:"236",name:"Home",score:1,halftime:0,stats:{totalPasses:{value:218,unit:"count",providerMetric:"totalPasses"}}},
  away:{providerId:"357",name:"Away",score:0,halftime:0}
};
const second = {...evidence,captureId:"second",capturedAt:"2026-11-29T18:05Z"};

test("verified fixture captures produce both team links, histories, and unit-checked stats",()=>{
  const result=repair.planVerifiedHistoryRepair(evidence,second,registry);
  assert.equal(result.links.length,2);
  assert.equal(result.history.length,2);
  assert.equal(result.halftime.length,2);
  assert.equal(result.statistics.length,1);
  assert.deepEqual(result.review,[]);
  assert.equal(result.statistics[0].captureHashA,result.statistics[0].captureHashB);
  const conflict=repair.planVerifiedHistoryRepair(evidence,{...second,home:{...second.home,score:2}},registry);
  assert.equal(conflict.links.length,2);
  assert.equal(conflict.history.length,0);
  assert.deepEqual(conflict.review,["final-score-conflict-or-missing"]);
  assert.equal(repair.planVerifiedHistoryRepair(evidence,evidence,registry).links.length,0);
  assert.equal(repair.planVerifiedHistoryRepair(evidence,second,registry.slice(0,1)).links.length,0);
});
