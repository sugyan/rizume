-- Migration number: 0008 	 2026-12-26T03:00:00.000Z
--
-- The board size of each play (docs/design.md, sections 6.3 and 7).

-- The size of the play's puzzle, `daily_puzzles.n`. A tier's board can change
-- size, and a player's usual time only counts plays on boards of one size. 0
-- stands for a play stored by the Worker from before this column, while the new
-- one was being deployed.
ALTER TABLE plays ADD COLUMN n INTEGER NOT NULL DEFAULT 0;

UPDATE plays SET n = (
  SELECT puzzle.n FROM daily_puzzles AS puzzle
  WHERE puzzle.date = plays.date
    AND puzzle.genre = plays.genre
    AND puzzle.tier = plays.tier
);
