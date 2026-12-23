-- Migration number: 0007 	 2026-12-23T15:30:00.000Z
--
-- Who can watch a player's replays (docs/design.md, sections 6.7 and 7).

-- 1: others can watch them. 0: only the player can. NULL: the player hasn't
-- chosen yet, and only they can.
ALTER TABLE users ADD COLUMN show_replays INTEGER;
