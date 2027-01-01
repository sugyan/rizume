-- Sample data to try the site with: past days, made-up players who solved
-- their puzzles, and visitors who only had a look. For the databases of
-- previews (.github/workflows/preview.yml) and of local development
-- (AGENTS.md), never for the real site's. Runs after the migrations and
-- daily-gen's SQL. It changes no row that is already there, so it can run
-- again.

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
-- `late` players solve a puzzle that many days after its date. `since` is how
-- many days ago a player began. Those who show their names have pages with
-- their records, so they play from the first day. The others began the day
-- before yesterday, which saves nearly half of all plays: previews share the
-- daily limit on rows written with the real site (docs/design.md, section
-- 9.1). `mix` is there to scatter the times and the puzzles left out, also
-- between genres.
WITH
  players (user_id, pace, hints, checks, late, since) AS (VALUES
    ('sample-alice', 55, 0, 0, 0, 8),
    ('sample-bob', 95, 0, 0, 0, 8),
    ('sample-carol', 130, 0, 2, 0, 8),
    ('sample-dave', 160, 0, 0, 0, 8),
    ('sample-1', 70, 0, 0, 0, 2),
    ('sample-2', 80, 0, 0, 0, 2),
    ('sample-3', 103, 0, 0, 0, 2),
    ('sample-4', 112, 0, 0, 0, 2),
    ('sample-5', 141, 0, 0, 0, 2),
    ('sample-6', 200, 0, 0, 0, 2),
    ('sample-7', 90, 3, 1, 0, 2),
    ('sample-8', 100, 0, 0, 1, 2)
  ),
  solved AS (
    SELECT *, unixepoch(date) / 86400 + n * 5 + length(genre || tier) + pace AS mix
    FROM players, daily_puzzles
    WHERE date BETWEEN date('now', -since || ' days') AND date('now', -late || ' days')
  )
INSERT OR IGNORE INTO plays
  (id, user_id, date, genre, tier, n, time_ms, hints_used, checks_used, official, created_at)
SELECT
  lower(hex(randomblob(16))), user_id, date, genre, tier, n,
  (n - 3) * (n - 3) * 4 * pace * (75 + mix * 37 % 51),
  hints, checks, late = 0, (unixepoch(date) + late * 86400) * 1000
FROM solved
WHERE mix % 6 > 0 AND (user_id <> 'sample-dave' OR strftime('%w', date) <> '3');

-- What they did in each play (docs/design.md, section 6.2), for its replay, if
-- they show theirs. They go down the board, more or less, and are never wrong.
-- On Skyscrapers and guchopa, they select each empty cell and fill it in. On
-- Zebra Loop, they draw the loop from cell to cell. They ask for their hints
-- and checks on the way.
--
-- D1 counts every row that a query goes over, also in the tables it makes for
-- itself, and a preview's rows count toward the same daily limit as the real
-- site's (section 9.1). So this works out a puzzle's moves once for all its
-- plays, puts those of a play in order once, and skips the plays that have a
-- log already.
WITH
  -- The plays that need a log.
  replays AS MATERIALIZED (
    SELECT * FROM plays
    WHERE
      user_id IN (SELECT id FROM users WHERE id LIKE 'sample-%' AND show_replays = 1)
      AND NOT EXISTS (SELECT 1 FROM play_logs WHERE play_id = plays.id)
  ),
  puzzles AS (
    SELECT * FROM daily_puzzles
    WHERE (date, genre, tier) IN (SELECT date, genre, tier FROM replays)
  ),
  -- The moves that solve each puzzle: where on the board they are, and their
  -- events, with a %d for each time. The first event takes `think`, and the
  -- second, if there is one, `fill`, as shares of the play's time.
  moves AS MATERIALIZED (
    SELECT *, 2 + spot * 37 % 17 AS think
    FROM (
      SELECT
        date, genre, tier, r.key * n + c.key AS spot,
        format('[%%d,"s",%d,%d],[%%d,"v",%d]', r.key, c.key, c.value) AS events, 2 AS fill
      FROM
        puzzles,
        json_each(solution, iif(genre = 'skyscrapers', '$.cells', '$')) AS r,
        json_each(r.value) AS c
      WHERE
        genre IN ('skyscrapers', 'guchopa-2', 'guchopa-3')
        AND puzzle ->> format(
          '$.%s[%d][%d]', iif(genre = 'skyscrapers', 'board.cells', 'givens'), r.key, c.key
        ) IS NULL
      UNION ALL
      -- A side of the grid is between a cell and the next one, or the one
      -- below.
      SELECT
        date, genre, tier, cell, format('[%%d,"l",%d,%d]', cell, cell + iif(across, 1, n)), 0
      FROM (
        SELECT
          *, value < n * (n - 1) AS across,
          iif(value < n * (n - 1), value / (n - 1) * n + value % (n - 1), value - n * (n - 1)) AS cell
        FROM puzzles, json_each(solution, '$.lines')
        WHERE genre = 'zebra-loop'
      )
    )
  ),
  totals AS (
    SELECT date, genre, tier, sum(think + fill) AS total FROM moves GROUP BY date, genre, tier
  )
INSERT OR IGNORE INTO play_logs (play_id, log)
SELECT id, '{"v":1,"events":[' || (
  SELECT group_concat(
    format(events, time_ms * think / total, time_ms * fill / total), ','
    ORDER BY place, spot, events
  )
  FROM (
    SELECT spot + (spot * 7 + time_ms) % 9 AS place, spot, events, think, fill
    FROM moves
    WHERE (moves.date, moves.genre, moves.tier) = (play.date, play.genre, play.tier)
    UNION ALL
    SELECT n * n * nth / (hints_used + 1), n * n, '[%d,"h"]', 5, 0
    FROM (SELECT 1 AS nth UNION ALL SELECT 2 UNION ALL SELECT 3)
    WHERE nth <= hints_used
    UNION ALL
    SELECT
      n * n * nth / (checks_used + 1), n * n,
      format('[%%d,"a",{"type":"%s"}]', iif(genre LIKE 'guchopa-%', 'check', 'CHECK')), 5, 0
    FROM (SELECT 1 AS nth UNION ALL SELECT 2)
    WHERE nth <= checks_used
  )
) || ']}'
FROM (
  -- The total of the play: each hint and check takes 5.
  SELECT replays.*, total + 5 * (hints_used + checks_used) AS total
  FROM replays JOIN totals USING (date, genre, tier)
) AS play;

-- Puzzles of free play (docs/design.md, section 3.4): the daily ones of the
-- first three days again, as if players' browsers had made them, with the same
-- plays. Ids are spread evenly, as hashes are.
INSERT OR IGNORE INTO free_puzzles
  (id, genre, n, style, difficulty, puzzle, solution, checked_rev, created_at)
SELECT
  format('%08x%024x', rowid * 2654435761 % 4294967296, rowid), genre, n,
  iif(genre LIKE 'guchopa-%', 'mixed', ''), difficulty, puzzle, solution, generator_rev,
  unixepoch(date) * 1000
FROM daily_puzzles
WHERE date < date((SELECT min(date) FROM daily_puzzles), '+3 days');
INSERT OR IGNORE INTO free_plays
  (user_id, puzzle_id, id, time_ms, hints_used, checks_used, created_at)
SELECT
  user_id, format('%08x%024x', puzzle.rowid * 2654435761 % 4294967296, puzzle.rowid),
  lower(hex(randomblob(16))), time_ms, hints_used, checks_used, plays.created_at
FROM daily_puzzles AS puzzle JOIN plays USING (date, genre, tier)
WHERE
  date < date((SELECT min(date) FROM daily_puzzles), '+3 days')
  AND user_id LIKE 'sample-%';
INSERT OR IGNORE INTO free_totals (user_id, genre, solved, last_date, solved_on_last)
SELECT user_id, genre, count(*), date(max(free_plays.created_at) / 1000, 'unixepoch'), 0
FROM free_plays JOIN free_puzzles ON free_puzzles.id = puzzle_id
WHERE user_id LIKE 'sample-%'
GROUP BY user_id, genre;

-- Who opened the site and who started a puzzle, for the owner's page
-- (docs/design.md, section 6.8). The players came on the days they played, some
-- from Bluesky. Others only had a look: one from each site on every day whose
-- number `every` divides.
INSERT OR IGNORE INTO visits (user_id, date, referrer)
SELECT DISTINCT
  user_id, date(created_at / 1000, 'unixepoch'), iif(user_id < 'sample-5', 'go.bsky.app', NULL)
FROM plays WHERE user_id LIKE 'sample-%';
INSERT OR IGNORE INTO visits (user_id, date, referrer)
SELECT format('sample-%s-%s', date, site), date, site
FROM
  (SELECT DISTINCT date FROM daily_puzzles WHERE date BETWEEN date('now', '-8 days') AND date('now')),
  (
    SELECT 'go.bsky.app' AS site, 1 AS every
    UNION ALL SELECT NULL, 1
    UNION ALL SELECT 'bsky.app', 2
    UNION ALL SELECT 'google.com', 2
    UNION ALL SELECT 't.co', 3
  )
WHERE unixepoch(date) / 86400 % every = 0;

-- Each player has a start for one of the puzzles they solved on a day, which is
-- enough to count the people and saves rows. One of those who had a look gave
-- up on a puzzle. The smallest id or seed, both random, picks the puzzle:
-- SQLite takes the other columns from the row that has it.
INSERT OR IGNORE INTO starts (user_id, date, genre, tier, created_at)
SELECT user_id, date, genre, tier, created_at
FROM (SELECT *, min(id) FROM plays WHERE user_id LIKE 'sample-%' GROUP BY user_id, date)
UNION ALL
SELECT format('sample-%s-go.bsky.app', date), date, genre, tier, unixepoch(date) * 1000
FROM (
  SELECT *, min(seed) FROM daily_puzzles
  WHERE date BETWEEN date('now', '-8 days') AND date('now')
  GROUP BY date
);
