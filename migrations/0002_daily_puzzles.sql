-- Migration number: 0002 	 2026-12-09T00:03:17.944Z
--
-- Daily puzzles (docs/design.md, sections 5 and 7). daily-gen, run by the
-- daily-gen workflow, is the only writer: it inserts each date's puzzles
-- ahead of time and never changes a row. The API serves a date's puzzles
-- only once that date has begun in the site's day.
CREATE TABLE daily_puzzles (
  date          TEXT NOT NULL,            -- YYYY-MM-DD in the site's day
  genre         TEXT NOT NULL,            -- genre id (section 3); v1: 'skyscrapers'
  tier          TEXT NOT NULL,            -- tier id within the genre (5.1)
  n             INTEGER NOT NULL,         -- board size
  difficulty    TEXT NOT NULL,            -- solver rating; skyscrapers: easy | medium | hard | expert | master
  seed          TEXT NOT NULL,            -- skyscrapers: u64 as decimal text (does not fit SQLite's i64)
  puzzle        TEXT NOT NULL,            -- JSON; skyscrapers: generate_puzzle's `puzzle`
  solution      TEXT NOT NULL,            -- JSON; skyscrapers: generate_puzzle's `solution`
  generator_rev TEXT NOT NULL,            -- engine commit; skyscrapers: sugyan/skyscrapers
  created_at    INTEGER NOT NULL,         -- epoch ms
  PRIMARY KEY (date, genre, tier)
);
