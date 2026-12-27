-- Migration number: 0012 	 2026-12-27T02:20:00.000Z
--
-- A new id for guchopa's game of two hands (docs/design.md, section 3.2).

-- The genre `guchopa` becomes `guchopa-2`, beside `guchopa-3`, the game of
-- three hands. Its puzzles, and what players did with them, stay as they are. A
-- play refers to its puzzle, so the puzzles are there under the new id before
-- their plays move, and those under the old one go last. OR REPLACE is for
-- daily-gen, which may have run with the new id already, between the merge of
-- this change and its deploy: the puzzles stored first are the ones to keep.
INSERT OR REPLACE INTO daily_puzzles
  (date, genre, tier, n, difficulty, seed, puzzle, solution, generator_rev, created_at)
SELECT
  date, 'guchopa-2', tier, n, difficulty, seed, puzzle, solution, generator_rev, created_at
FROM daily_puzzles
WHERE genre = 'guchopa';
UPDATE plays SET genre = 'guchopa-2' WHERE genre = 'guchopa';
UPDATE starts SET genre = 'guchopa-2' WHERE genre = 'guchopa';
DELETE FROM daily_puzzles WHERE genre = 'guchopa';
