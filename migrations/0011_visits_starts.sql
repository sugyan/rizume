-- Migration number: 0011 	 2026-12-26T23:00:00.000Z
--
-- Who opens the site, and who starts a puzzle (docs/design.md, sections 6.8
-- and 7), which only the owner's page counts. A visitor has no row in `users`
-- before their first login or play, so `user_id` refers to none.

-- One visitor on one day.
CREATE TABLE visits (
  user_id  TEXT NOT NULL,                 -- uid from the session cookie
  date     TEXT NOT NULL,                 -- the site's day, YYYY-MM-DD
  referrer TEXT,                          -- host of the site they followed a link from, if any
  PRIMARY KEY (user_id, date)
) WITHOUT ROWID;
-- The visits of the latest days.
CREATE INDEX visits_date ON visits (date);

-- One daily puzzle that a visitor started, solved or not.
CREATE TABLE starts (
  user_id    TEXT NOT NULL,               -- uid from the session cookie
  date       TEXT NOT NULL,               -- the puzzle's date, YYYY-MM-DD
  genre      TEXT NOT NULL,
  tier       TEXT NOT NULL,
  created_at INTEGER NOT NULL,            -- the first time they did, epoch ms
  PRIMARY KEY (user_id, date, genre, tier)
) WITHOUT ROWID;
-- The starts of the latest days.
CREATE INDEX starts_created ON starts (created_at);
