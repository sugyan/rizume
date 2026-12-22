-- Migration number: 0005 	 2026-12-22T00:10:00.000Z
--
-- The leaderboard of each daily puzzle (docs/design.md, sections 6.3 and 7).

-- A play's help level (6.5): 0 for no help, 1 for checks only, 2 for any
-- hint. SQLite works it out from the counts, so no writer can get it wrong.
-- Only official plays at level 0 are ranked.
ALTER TABLE plays ADD COLUMN help INTEGER NOT NULL GENERATED ALWAYS AS (
  CASE WHEN hints_used > 0 THEN 2 WHEN checks_used > 0 THEN 1 ELSE 0 END
) VIRTUAL;

-- Replaces the index of 0004, which couldn't tell plays with help apart. A
-- puzzle's plays are one range of it, in the order its leaderboard lists
-- them: the ranked ones first, fastest first, then the others.
DROP INDEX plays_ranking;
CREATE INDEX plays_ranking
  ON plays (date, genre, tier, official DESC, help, time_ms);
