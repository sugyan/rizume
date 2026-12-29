-- Migration number: 0014 	 2026-12-29T18:35:00.000Z
--
-- New puzzles for the advanced tiers of Guchopa 2 and Guchopa 3 (docs/design.md,
-- section 5.2).

-- guchopa's engine now calls a puzzle Expert only if nobody has to suppose
-- anything to solve it, and in most of the stored Expert puzzles, which are
-- older, the hints come to a "what if?". As in 0009: daily-gen stores puzzles a
-- week ahead and never changes a row, so this drops the two tiers' puzzles that
-- aren't out yet, and the Daily puzzles workflow, which runs after every deploy,
-- makes new ones. A day that begins within half an hour keeps its puzzles,
-- because the workflow might not get to it in time.
DELETE FROM daily_puzzles
WHERE date > date('now', '+30 minutes')
  AND (genre, tier) IN (VALUES ('guchopa-2', 'advanced'), ('guchopa-3', 'advanced'));
