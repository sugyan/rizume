-- Sample data to try the site with: past days, and made-up players who solved
-- their puzzles. For the databases of previews
-- (.github/workflows/preview.yml) and of local development (AGENTS.md), never
-- for the real site's. Runs after the migrations and daily-gen's SQL. It
-- changes no row that is already there, so it can run again.

-- The puzzles of today and the next 7 days, again 8 days earlier and 8 days
-- later. The archive gets days to show, and a preview has puzzles for two
-- weeks.
INSERT OR IGNORE INTO daily_puzzles
  (date, genre, tier, n, difficulty, seed, puzzle, solution, generator_rev, created_at)
SELECT
  date(date, shift), genre, tier, n, difficulty, seed, puzzle, solution, generator_rev, created_at
FROM daily_puzzles, (SELECT '-8 days' AS shift UNION ALL SELECT '+8 days')
WHERE date BETWEEN date('now') AND date('now', '+7 days');

-- Four players who show their names, and eight who are Anonymous. Nobody can
-- own a domain under .example, so the names belong to no one on Bluesky.
INSERT OR IGNORE INTO users (id, created_at, updated_at, show_name, public_id) VALUES
  ('sample-alice', unixepoch() * 1000, unixepoch() * 1000, 1, 'alice'),
  ('sample-bob', unixepoch() * 1000, unixepoch() * 1000, 1, 'bob'),
  ('sample-carol', unixepoch() * 1000, unixepoch() * 1000, 1, 'carol'),
  ('sample-dave', unixepoch() * 1000, unixepoch() * 1000, 1, 'dave'),
  ('sample-1', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL),
  ('sample-2', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL),
  ('sample-3', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL),
  ('sample-4', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL),
  ('sample-5', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL),
  ('sample-6', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL),
  ('sample-7', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL),
  ('sample-8', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL);
INSERT OR IGNORE INTO identities
  (provider, subject, user_id, handle, created_at, updated_at)
SELECT
  'atproto', 'did:web:' || public_id || '.example', id, public_id || '.example', created_at, updated_at
FROM users WHERE id LIKE 'sample-%' AND show_name = 1;

-- Their plays of the puzzles up to today, but for one in six. `pace` is a
-- player's usual time, in percent of 40 seconds on a 4×4 board, 160 on a 5×5,
-- 360 on a 6×6 and 1,000 on an 8×8. `late` players solve a puzzle that many
-- days after its date. `mix` is there to scatter the times and the puzzles
-- left out, also between genres.
WITH
  players (user_id, pace, hints, checks, late) AS (VALUES
    ('sample-alice', 55, 0, 0, 0),
    ('sample-bob', 95, 0, 0, 0),
    ('sample-carol', 130, 0, 2, 0),
    ('sample-dave', 160, 0, 0, 0),
    ('sample-1', 70, 0, 0, 0),
    ('sample-2', 80, 0, 0, 0),
    ('sample-3', 103, 0, 0, 0),
    ('sample-4', 112, 0, 0, 0),
    ('sample-5', 141, 0, 0, 0),
    ('sample-6', 200, 0, 0, 0),
    ('sample-7', 90, 3, 1, 0),
    ('sample-8', 100, 0, 0, 1)
  ),
  solved AS (
    SELECT *, unixepoch(date) / 86400 + n * 5 + length(genre) + pace AS mix
    FROM players, daily_puzzles
    WHERE date <= date('now', -late || ' days')
  )
INSERT OR IGNORE INTO plays
  (id, user_id, date, genre, tier, time_ms, hints_used, checks_used, official, created_at)
SELECT
  lower(hex(randomblob(16))), user_id, date, genre, tier,
  (n - 3) * (n - 3) * 4 * pace * (75 + mix * 37 % 51),
  hints, checks, late = 0, (unixepoch(date) + late * 86400) * 1000
FROM solved
WHERE mix % 6 > 0;
