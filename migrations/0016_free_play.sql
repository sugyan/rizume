-- Migration number: 0016 	 2027-01-01T13:30:00.000Z
--
-- The puzzles that players solve in free play, and their plays (docs/design.md,
-- sections 3.4 and 7).

-- One puzzle of free play, from its first completion on. A browser made it, so
-- other players get it only once daily-gen has checked it.
CREATE TABLE free_puzzles (
  id          TEXT PRIMARY KEY,           -- daily_core::free::puzzle_id, in the puzzle's link
  genre       TEXT NOT NULL,
  n           INTEGER NOT NULL,           -- board size
  style       TEXT NOT NULL,              -- the kind of guchopa's clues, or '' in other genres
  difficulty  TEXT,                       -- the engine's rating; NULL if it has none
  puzzle      TEXT NOT NULL,              -- JSON, as in daily_puzzles
  solution    TEXT NOT NULL,              -- JSON, as in daily_puzzles
  checked_rev TEXT,                       -- the engine's commit that daily-gen last checked it with
  created_at  INTEGER NOT NULL            -- epoch ms
);
-- The puzzles that a player can get, by what they ask for. Ids are spread evenly,
-- so a random one is a place in this index to start looking from.
CREATE INDEX free_puzzles_offered ON free_puzzles (genre, n, style, difficulty, id)
  WHERE checked_rev IS NOT NULL;

-- One completed puzzle of free play. As in `plays`, a player has one play per
-- puzzle, the first completion.
CREATE TABLE free_plays (
  user_id     TEXT NOT NULL REFERENCES users (id),
  puzzle_id   TEXT NOT NULL REFERENCES free_puzzles (id),
  id          TEXT NOT NULL,              -- random; tells players which play on a leaderboard is theirs
  time_ms     INTEGER NOT NULL,           -- timed play, without pauses
  hints_used  INTEGER NOT NULL,
  checks_used INTEGER NOT NULL,
  created_at  INTEGER NOT NULL,           -- epoch ms
  help        INTEGER NOT NULL GENERATED ALWAYS AS (  -- as in `plays`
    CASE WHEN hints_used > 0 THEN 2 WHEN checks_used > 0 THEN 1 ELSE 0 END
  ) VIRTUAL,
  PRIMARY KEY (user_id, puzzle_id)
) WITHOUT ROWID;
-- A puzzle's plays in the order its leaderboard lists them.
CREATE INDEX free_plays_ranking ON free_plays (puzzle_id, help, time_ms);
-- A player's plays in the order they were stored.
CREATE INDEX free_plays_latest ON free_plays (user_id, created_at);

-- How many puzzles of free play a player has solved in a genre. Counted with each
-- play, since a player can have thousands of them.
CREATE TABLE free_totals (
  user_id        TEXT NOT NULL REFERENCES users (id),
  genre          TEXT NOT NULL,
  solved         INTEGER NOT NULL,
  last_date      TEXT NOT NULL,           -- the site's day of the last play, YYYY-MM-DD
  solved_on_last INTEGER NOT NULL,        -- how many on that day, for the daily limit
  PRIMARY KEY (user_id, genre)
) WITHOUT ROWID;

-- What free play stored on a day, for the daily limits.
CREATE TABLE free_days (
  date    TEXT PRIMARY KEY,               -- the site's day, YYYY-MM-DD
  puzzles INTEGER NOT NULL,               -- new puzzles
  plays   INTEGER NOT NULL
) WITHOUT ROWID;
