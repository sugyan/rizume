-- Migration number: 0004 	 2026-12-17T15:00:00.000Z
--
-- Plays and their replay logs (docs/design.md, sections 6 and 7).

-- One completed daily puzzle. A user has at most one play per puzzle: the
-- first completion. Anonymous players have plays too; their `users` row is
-- created with their first play.
CREATE TABLE plays (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users (id),
  date        TEXT NOT NULL,              -- the puzzle's date, YYYY-MM-DD
  genre       TEXT NOT NULL,
  tier        TEXT NOT NULL,
  time_ms     INTEGER NOT NULL,           -- timed play, without pauses
  hints_used  INTEGER NOT NULL DEFAULT 0,
  checks_used INTEGER NOT NULL DEFAULT 0,
  official    INTEGER NOT NULL,           -- 1 = submitted on the puzzle's date (ranked, makes streaks)
  created_at  INTEGER NOT NULL,           -- epoch ms
  -- Also serves a user's history, a day's results and the streak.
  UNIQUE (user_id, date, genre, tier),
  FOREIGN KEY (date, genre, tier) REFERENCES daily_puzzles (date, genre, tier)
);
-- The leaderboard of each puzzle (Phase 4).
CREATE INDEX plays_ranking ON plays (date, genre, tier, official, time_ms);

-- Replay logs, kept apart so that queries on plays never read them.
CREATE TABLE play_logs (
  play_id TEXT PRIMARY KEY REFERENCES plays (id),
  log     TEXT NOT NULL                   -- JSON, section 6.2; stored as the browser sent it
);
