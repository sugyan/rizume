-- Migration number: 0009 	 2026-12-26T03:10:00.000Z
--
-- New boards for guchopa's beginner tier and Zebra Loop's advanced tier
-- (docs/design.md, sections 2 and 5.2).

-- daily-gen stores puzzles a week ahead and never changes a row, so the new
-- boards would come only after that week. This drops the two tiers' puzzles that
-- aren't out yet, and the Daily puzzles workflow, which runs after every deploy,
-- makes new ones. A day that begins within half an hour keeps its puzzles,
-- because the workflow might not get to it in time.
DELETE FROM daily_puzzles
WHERE date > date('now', '+30 minutes')
  AND (genre, tier) IN (VALUES ('guchopa', 'beginner'), ('zebra-loop', 'advanced'));
