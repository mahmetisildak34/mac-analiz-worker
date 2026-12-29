-- Reconcile explicit, verified fixture sides. Historical records and statistics remain authoritative.
CREATE VIEW IF NOT EXISTS mam_verified_history_link_candidates AS
WITH consistent_fixtures AS (
  SELECT provider, provider_fixture_id, MIN(date(kickoff)) AS match_date,
         MIN(julianday(kickoff)) AS kickoff_day, MIN(home_team_id) AS home_team_id,
         MIN(away_team_id) AS away_team_id, MAX(verified_at) AS verified_at
  FROM mam_verified_history_matches
  GROUP BY provider, provider_fixture_id
  HAVING COUNT(*) = COUNT(CASE WHEN status='completed' AND verified=1
    AND julianday(kickoff) IS NOT NULL AND home_team_id<>away_team_id
    AND ((team_id=home_team_id AND opponent_team_id=away_team_id)
      OR (team_id=away_team_id AND opponent_team_id=home_team_id)) THEN 1 END)
    AND MIN(julianday(kickoff))=MAX(julianday(kickoff))
    AND MIN(home_team_id)=MAX(home_team_id) AND MIN(away_team_id)=MAX(away_team_id)
    AND MIN(competition_id)=MAX(competition_id)
    AND MIN(home_score)=MAX(home_score) AND MIN(away_score)=MAX(away_score)
), sides(side) AS (VALUES ('home'), ('away')), team_sides AS (
  SELECT f.*, s.side, CASE s.side WHEN 'home' THEN f.home_team_id ELSE f.away_team_id END AS team_id
  FROM consistent_fixtures f CROSS JOIN sides s
), verified_labels AS (
  SELECT s.*,
    (SELECT n.display_name FROM mam_team_names n
     WHERE n.team_id=s.team_id AND n.verified=1
       AND julianday(n.valid_from)<=s.kickoff_day
       AND (n.valid_to IS NULL OR julianday(n.valid_to)>s.kickoff_day)
     ORDER BY CASE n.name_type WHEN 'current' THEN 0 WHEN 'former' THEN 1 ELSE 2 END,
              n.valid_from DESC,n.name_id LIMIT 1) AS raw_team_name,
    (SELECT CASE WHEN COUNT(DISTINCT p.provider_team_id)=1 THEN MIN(p.provider_team_id) END
     FROM mam_team_provider_ids p
     WHERE p.team_id=s.team_id AND p.provider=s.provider AND p.verified=1
       AND julianday(p.valid_from)<=s.kickoff_day
       AND (p.valid_to IS NULL OR julianday(p.valid_to)>s.kickoff_day)) AS provider_team_id
  FROM team_sides s
  JOIN mam_team_identities i ON i.team_id=s.team_id
)
SELECT l.provider,l.provider_fixture_id,l.side,l.match_date,l.team_id,l.provider_team_id,
       l.raw_team_name,l.verified_at,
       'mam_verified_history_matches' AS verification_source,
       'verified-history-link-reconciliation' AS approved_by
FROM verified_labels l
WHERE l.raw_team_name IS NOT NULL
  AND EXISTS (SELECT 1 FROM verified_labels other
              WHERE other.provider=l.provider AND other.provider_fixture_id=l.provider_fixture_id
                AND other.side<>l.side AND other.raw_team_name IS NOT NULL)
  AND NOT EXISTS (
    SELECT 1 FROM mam_team_match_links old
    WHERE old.provider=l.provider AND old.provider_fixture_id=l.provider_fixture_id
      AND old.verification_source<>'mam_verified_history_matches'
      AND (old.match_date<>l.match_date OR old.team_id<>CASE old.side
        WHEN 'home' THEN l.home_team_id ELSE l.away_team_id END)
  );

INSERT INTO mam_team_identities (team_id,country_code,lifecycle_status,created_at,updated_at)
SELECT 'team:espn:347','GB','active',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM mam_team_provider_ids WHERE lower(provider)='espn' AND provider_team_id='347')
  AND NOT EXISTS (SELECT 1 FROM mam_team_names WHERE normalized_name='cardiffcity')
ON CONFLICT(team_id) DO NOTHING;

INSERT INTO mam_team_names (name_id,team_id,display_name,normalized_name,name_type,verified,source,valid_from,verified_at,approved_by)
SELECT 'team:espn:347:name:20261129',team_id,'Cardiff City','cardiffcity','current',1,
       'https://www.espn.co.uk/football/team/stats/_/id/347/cardiff-city','2026-11-29',CURRENT_TIMESTAMP,'provider-identity-review'
FROM mam_team_identities
WHERE team_id='team:espn:347' AND lifecycle_status='active'
  AND NOT EXISTS (SELECT 1 FROM mam_team_names WHERE team_id='team:espn:347' AND name_type='current')
  AND NOT EXISTS (SELECT 1 FROM mam_team_names WHERE normalized_name='cardiffcity' AND team_id<>'team:espn:347')
  AND NOT EXISTS (SELECT 1 FROM mam_team_provider_ids WHERE lower(provider)='espn' AND provider_team_id='347' AND team_id<>'team:espn:347')
ON CONFLICT DO NOTHING;

INSERT INTO mam_team_provider_ids (provider,provider_team_id,team_id,verified,source,valid_from,verified_at,approved_by)
SELECT 'ESPN','347',team_id,1,'https://www.espn.co.uk/football/team/stats/_/id/347/cardiff-city','2026-11-29',CURRENT_TIMESTAMP,'provider-identity-review'
FROM mam_team_names
WHERE name_id='team:espn:347:name:20261129' AND team_id='team:espn:347'
  AND NOT EXISTS (SELECT 1 FROM mam_team_provider_ids WHERE lower(provider)='espn' AND provider_team_id='347')
ON CONFLICT DO NOTHING;

INSERT INTO mam_team_match_links
  (provider,provider_fixture_id,side,match_date,team_id,provider_team_id,raw_team_name,verified_at,verification_source,approved_by)
SELECT provider,provider_fixture_id,side,match_date,team_id,provider_team_id,raw_team_name,verified_at,verification_source,approved_by
FROM mam_verified_history_link_candidates
WHERE 1
ON CONFLICT(provider,provider_fixture_id,side) DO UPDATE SET
  match_date=excluded.match_date, team_id=excluded.team_id, provider_team_id=excluded.provider_team_id,
  raw_team_name=excluded.raw_team_name, verified_at=excluded.verified_at
WHERE mam_team_match_links.verification_source=excluded.verification_source AND (
  mam_team_match_links.match_date IS NOT excluded.match_date OR mam_team_match_links.team_id IS NOT excluded.team_id
  OR mam_team_match_links.provider_team_id IS NOT excluded.provider_team_id
  OR mam_team_match_links.raw_team_name IS NOT excluded.raw_team_name
  OR mam_team_match_links.verified_at IS NOT excluded.verified_at
);
