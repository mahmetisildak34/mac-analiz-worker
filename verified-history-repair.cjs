"use strict";

const { createHash } = require("node:crypto");
const identity = require("./b-team-identity-registry.cjs");

const ACTIVE = new Set(["203","204","39","40","140","78","135","61","88","94","2","3","848","5","1","4"]);
const FINAL = new Set(["FT","AET","PEN"]);
const METRIC_UNITS = new Map([
  ["shots","count"],["shotsOnTarget","count"],["corners","count"],["yellowCards","count"],
  ["redCards","count"],["fouls","count"],["offsides","count"],["saves","count"],
  ["totalPasses","count"],["accuratePasses","count"],["passAccuracy","percent"],["possession","percent"],["xg","xg"]
]);
const integer = value => Number.isSafeInteger(value) && value >= 0;
const digest = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");

function fixtureEvidence(capture) {
  if (!capture || typeof capture.captureId !== "string" || !capture.captureId.trim()) return null;
  const provider = String(capture.provider || "").trim().toLowerCase();
  const url = URL.canParse(capture.url) ? new URL(capture.url) : null;
  const hostname = url?.hostname;
  const providerHosts = {
    espn: ["site.api.espn.com","site.web.api.espn.com","sports.core.api.espn.com"],
    tff: ["www.tff.org","tff.org"], uefa: ["www.uefa.com","uefa.com","match.uefa.com"],
    fifa: ["www.fifa.com","www.fifa.plus","inside.fifa.com"]
  };
  if (url?.protocol !== "https:" || !providerHosts[provider]?.includes(hostname) || url.username || url.password) return null;
  const kickoff = Date.parse(capture.kickoff), captured = Date.parse(capture.capturedAt);
  const competitionId = String(capture.competitionId || ""), fixtureId = String(capture.fixtureId || "");
  if (!ACTIVE.has(competitionId) || !fixtureId || !Number.isFinite(kickoff) || !Number.isFinite(captured)) return null;
  const sides = ["home","away"].map(side => {
    const team = capture[side];
    return { providerId: String(team?.providerId ?? "").trim(), name: String(team?.name ?? "").trim() };
  });
  if (sides.some(team=>!team.providerId||!team.name||team.name.includes("\uFFFD")) || sides[0].providerId===sides[1].providerId) return null;
  return {provider, fixtureId, competitionId, kickoff, captured, sides};
}

function planVerifiedHistoryRepair(first, second, registry) {
  const a = fixtureEvidence(first), b = fixtureEvidence(second);
  const pending = reason => ({links:[], history:[], halftime:[], statistics:[], review:[reason]});
  if (!a || !b || first.captureId===second.captureId || a.captured===b.captured) return pending("independent-captures-required");
  const matchSignature = match => [match.provider,match.fixtureId,match.competitionId,match.kickoff,...match.sides.map(team=>team.providerId)];
  if (digest(matchSignature(a))!==digest(matchSignature(b))) return pending("provider-fixture-conflict");

  const kickoff = new Date(a.kickoff).toISOString(), verifiedAt = new Date(Math.max(a.captured,b.captured)).toISOString();
  const teams = a.sides.map(team=>identity.resolveIdentity({
    provider:a.provider, providerTeamId:team.providerId, eventDate:kickoff, competitionId:a.competitionId
  },registry));
  if (teams.some(team=>team.method!=="verified_provider_id"||!team.teamId) || teams[0].teamId===teams[1].teamId) return pending("verified-team-identity-required");
  const result = pending(null);
  result.review = [];
  const shared = {provider:a.provider, providerFixtureId:a.fixtureId, verifiedAt};
  result.links = a.sides.map((team,index)=>({...shared,side:index===0?"home":"away",matchDate:kickoff,
    teamId:teams[index].teamId,providerTeamId:team.providerId,rawTeamName:team.name,verificationSource:first.url}));
  if (!FINAL.has(first.status) && !FINAL.has(second.status)) return result;
  const score = capture => [capture.home?.score,capture.away?.score];
  const full = score(first);
  if (!FINAL.has(first.status) || first.status!==second.status || !full.every(integer) ||
      digest(full)!==digest(score(second)) || Math.min(a.captured,b.captured)<=a.kickoff) {
    result.review.push("final-score-conflict-or-missing");
    return result;
  }

  const [homeTeamId,awayTeamId] = teams.map(team=>team.teamId);
  result.history = teams.map(({teamId},index)=>({...shared,teamId,opponentTeamId:teams[1-index].teamId,
    kickoff,competitionId:a.competitionId,homeTeamId,awayTeamId,homeScore:full[0],awayScore:full[1],status:"completed",verified:1,source:first.url}));
  const half = capture => [capture.home?.halftime,capture.away?.halftime];
  const halftime = half(first);
  if (halftime.every((value,index)=>integer(value)&&value<=full[index])&&digest(halftime)===digest(half(second))) {
    const hash=digest([...matchSignature(a),...full,...halftime]);
    result.halftime = teams.map(({teamId})=>({...shared,teamId,halftimeHome:halftime[0],halftimeAway:halftime[1],verified:1,captureHashA:hash,captureHashB:hash,source:first.url}));
  } else if ([...halftime,...half(second)].some(value=>value!=null)) {
    result.review.push("halftime-conflict-or-missing");
  }
  for (const [index,side] of ["home","away"].entries()) {
    for (const [metric,unit] of METRIC_UNITS) {
      const left = first[side]?.stats?.[metric], right = second[side]?.stats?.[metric];
      if (left==null && right==null) continue;
      if (!left || !right || typeof left.providerMetric!=="string" || !left.providerMetric.trim() ||
          left.providerMetric!==right.providerMetric || left.unit!==unit || right.unit!==unit || left.value!==right.value ||
          !Number.isFinite(left.value) || left.value<0 || (unit==="count"&&!integer(left.value)) ||
          (unit==="percent"&&left.value>100)) {
        result.review.push(side+":"+metric);
        continue;
      }
      const hash = digest([...matchSignature(a),...full,side,metric,unit,left.value,left.providerMetric]);
      result.statistics.push({...shared,teamId:teams[index].teamId,metric,unit,value:left.value,
        providerMetric:left.providerMetric,verified:1,captureHashA:hash,captureHashB:hash,sourceUrl:first.url});
    }
  }
  return result;
}

module.exports = { planVerifiedHistoryRepair };
