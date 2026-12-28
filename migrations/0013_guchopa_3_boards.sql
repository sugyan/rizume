-- Migration number: 0013 	 2026-12-28T11:55:00.000Z
--
-- New boards for Guchopa 3's beginner and intermediate tiers (docs/design.md,
-- sections 2 and 5.2).

-- As in 0009: daily-gen stores puzzles a week ahead and never changes a row, so
-- this drops the two tiers' puzzles that aren't out yet, and the Daily puzzles
-- workflow, which runs after every deploy, makes new ones. A day that begins
-- within half an hour keeps its puzzles, because the workflow might not get to
-- it in time.
DELETE FROM daily_puzzles
WHERE date > date('now', '+30 minutes')
  AND (genre, tier) IN (VALUES ('guchopa-3', 'beginner'), ('guchopa-3', 'intermediate'));
