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
-- own a domain under .example, so the names belong to no one on Bluesky. Some
-- of either kind show their replays.
INSERT OR IGNORE INTO users
  (id, created_at, updated_at, show_name, public_id, show_replays)
VALUES
  ('sample-alice', unixepoch() * 1000, unixepoch() * 1000, 1, 'alice', 1),
  ('sample-bob', unixepoch() * 1000, unixepoch() * 1000, 1, 'bob', 0),
  ('sample-carol', unixepoch() * 1000, unixepoch() * 1000, 1, 'carol', 1),
  ('sample-dave', unixepoch() * 1000, unixepoch() * 1000, 1, 'dave', 1),
  ('sample-1', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL, NULL),
  ('sample-2', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL, 1),
  ('sample-3', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL, NULL),
  ('sample-4', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL, 1),
  ('sample-5', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL, 0),
  ('sample-6', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL, NULL),
  ('sample-7', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL, 1),
  ('sample-8', unixepoch() * 1000, unixepoch() * 1000, NULL, NULL, 1);
INSERT OR IGNORE INTO identities
  (provider, subject, user_id, handle, created_at, updated_at)
SELECT
  'atproto', 'did:web:' || public_id || '.example', id, public_id || '.example', created_at, updated_at
FROM users WHERE id LIKE 'sample-%' AND show_name = 1;

-- Their plays of the puzzles up to today, but for one in six, and dave never
-- plays on a Wednesday. `pace` is a player's usual time, in percent of 40
-- seconds on a 4×4 board, 160 on a 5×5, 360 on a 6×6 and 1,000 on an 8×8.
-- `late` players solve a puzzle that many days after its date. `mix` is there
-- to scatter the times and the puzzles left out, also between genres.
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
WHERE mix % 6 > 0 AND (user_id <> 'sample-dave' OR strftime('%w', date) <> '3');

-- What they did in each play (docs/design.md, section 6.2), for its replay.
-- They go down the board, more or less, and are never wrong. On Skyscrapers
-- and guchopa, they select each empty cell and fill it in. On Zebra Loop, they
-- draw the loop from cell to cell. They ask for their hints and checks on the
-- way.
WITH
  -- Each puzzle's solution as events, by where on the board they are.
  moves (date, genre, tier, spot, step, event) AS (
    SELECT
      date, genre, tier, r.key * n + c.key, step,
      iif(step = 1, format('"s",%d,%d', r.key, c.key), format('"v",%d', c.value))
    FROM
      daily_puzzles,
      json_each(solution, iif(genre = 'guchopa', '$', '$.cells')) AS r,
      json_each(r.value) AS c,
      (SELECT 1 AS step UNION ALL SELECT 2)
    WHERE
      genre IN ('skyscrapers', 'guchopa')
      AND puzzle ->> format(
        '$.%s[%d][%d]', iif(genre = 'guchopa', 'givens', 'board.cells'), r.key, c.key
      ) IS NULL
    UNION ALL
    -- A side of the grid is between a cell and the next one, or the one below.
    SELECT
      date, genre, tier, cell, step,
      format('"l",%d,%d', cell, iif(step = 1, cell + 1, cell + n))
    FROM (
      SELECT
        *, iif(value < n * (n - 1), 1, 2) AS step,
        iif(value < n * (n - 1), value / (n - 1) * n + value % (n - 1), value - n * (n - 1)) AS cell
      FROM daily_puzzles, json_each(solution, '$.lines')
      WHERE genre = 'zebra-loop'
    )
  ),
  -- The events of each play, with how long each took compared to the others.
  events AS (
    SELECT
      id, time_ms, spot + (spot * 7 + time_ms) % 9 AS place, spot, step, event,
      iif(step = 1, 2 + (spot * 37 + time_ms) % 17, 2) AS share
    FROM plays JOIN moves USING (date, genre, tier)
    WHERE user_id LIKE 'sample-%'
    UNION ALL
    SELECT
      id, time_ms, n * n * nth / (hints_used + 1), n * n, nth, '"h"', 5
    FROM plays JOIN daily_puzzles USING (date, genre, tier), (SELECT 1 AS nth UNION ALL SELECT 2 UNION ALL SELECT 3)
    WHERE user_id LIKE 'sample-%' AND nth <= hints_used
    UNION ALL
    SELECT
      id, time_ms, n * n * nth / (checks_used + 1), n * n, nth,
      format('"a",{"type":"%s"}', iif(genre = 'guchopa', 'check', 'CHECK')), 5
    FROM plays JOIN daily_puzzles USING (date, genre, tier), (SELECT 1 AS nth UNION ALL SELECT 2)
    WHERE user_id LIKE 'sample-%' AND nth <= checks_used
  ),
  timed AS (
    SELECT
      id, event, row_number() OVER play AS position,
      time_ms * sum(share) OVER play / sum(share) OVER (PARTITION BY id) AS at
    FROM events
    WINDOW play AS (PARTITION BY id ORDER BY place, spot, step, event)
  )
INSERT OR IGNORE INTO play_logs (play_id, log)
SELECT
  id,
  '{"v":1,"events":[' || group_concat('[' || dt || ',' || event || ']', ',' ORDER BY position) || ']}'
FROM (
  SELECT *, at - lag(at, 1, 0) OVER (PARTITION BY id ORDER BY position) AS dt
  FROM timed
)
GROUP BY id;
