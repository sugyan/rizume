# Rizume

A daily logic puzzle site. Every day brings new puzzles that can be solved by
pure logic, 理詰め (*rizume*) in Japanese, which gives the site its name.
Everyone gets the same puzzles, so after solving you can compare your time with
other players and watch replays of how they solved them. The genres so far are
Skyscrapers, Zebra Loop, Guchopa 2 and Guchopa 3, and more may follow.

> **Status:** not launched yet. The site is being built in phases, following
> [`docs/design.md`](docs/design.md), which also marks what is decided and what
> is still open. This README describes the planned first version.

## Skyscrapers

Fill an N×N grid with skyscrapers of height 1 to N, so that each row and each
column contains every height exactly once. A clue outside the grid tells how
many skyscrapers are visible from that side, looking along the row or column:
a taller skyscraper hides every shorter one behind it.

## Zebra Loop

Draw one closed loop that passes through every open cell exactly once, moving
up, down, left or right. It never enters a black cell and never crosses a wall.
A number outside the grid tells how many times the loop crosses that whole grid
line.

## Guchopa 2

Fill the grid with rock and paper, so that each row and each column holds as
many of one as of the other, and never more than two of a kind next to each
other. A sign between two cells tells whether their hands are the same (`=`)
or different (`×`).

## Guchopa 3

The same as Guchopa 2 with scissors, too. Each row and each column holds as
many of each hand, and a sign between two different hands opens toward the one
that wins.

## What the site offers

- **Three daily puzzles of each genre,** the same for every player on a given
  day:

  | Tier         | Skyscrapers | Zebra Loop | Guchopa 2 | Guchopa 3 | Difficulty   |
  | ------------ | ----------- | ---------- | --------- | --------- | ------------ |
  | Beginner     | 4×4         | 6×6        | 6×6       | 9×9       | Easy–Medium¹ |
  | Intermediate | 5×5         | 8×8        | 6×6       | 9×9       | Hard²        |
  | Advanced     | 6×6         | 8×8³       | 8×8       | 9×9       | Expert       |

  ¹ Only Easy for all but Skyscrapers. ² Medium for Guchopa 3. ³ 9×9 every
  fourth day. Difficulty is set mainly by the solving techniques a puzzle needs.
- **Leaderboards** for each day's puzzles, and a page of records for each
  player who shows their name.
- **Replays:** moves on the daily puzzles are recorded, so a solve can be
  played back. Players choose whether others can watch theirs.
- **Free play** on 7×7 and 8×8 Skyscrapers boards, on Zebra Loop boards from
  6×6 to 10×10, on Guchopa 2 boards from 4×4 to 12×12, and on 6×6 and 9×9
  Guchopa 3 boards.
- **Login with Google or Bluesky** to keep your records across devices. Playing
  doesn't require an account.

Anti-cheat is kept deliberately light: getting more people to play every day
matters more than a perfectly fair leaderboard.

## Built on

Each genre has an engine of its own,
[sugyan/skyscrapers](https://github.com/sugyan/skyscrapers),
[sugyan/guchopa](https://github.com/sugyan/guchopa) and
[sugyan/zebra-loop](https://github.com/sugyan/zebra-loop): a generator that
turns any seed into a puzzle, and a logic solver that rates each puzzle by the
techniques it needs. Fresh seeds mean the puzzles never run out, and the solver
means every daily puzzle has a solution path that can be explained step by step.

The site runs on Cloudflare's free plan: one Rust Worker
([workers-rs](https://github.com/cloudflare/workers-rs)) for the API and for
logging in, with Bluesky through [atrium](https://github.com/atrium-rs/atrium),
D1 for storage, and a Vite + React frontend served as static assets. Daily
puzzles are generated ahead of time in GitHub Actions.

## Documentation

- [`docs/design.md`](docs/design.md): architecture, data model, HTTP API and
  the phase plan.
- [`docs/engine-spec.md`](docs/engine-spec.md): what the site needs from each
  puzzle's generator and solver.
- [`web/players/README.md`](web/players/README.md): the React components that
  show and play the puzzles, and how to use them on another page.
- [`AGENTS.md`](AGENTS.md): repository layout, commands and conventions for
  contributors, human or agent.

## License

MIT. See [LICENSE](LICENSE).

The hand icons of Guchopa 2 and Guchopa 3
([hands.tsx](web/players/guchopa/symbols/hands.tsx)) are adapted from
[Noto Emoji](https://github.com/googlefonts/noto-emoji) as it was drawn in 2017,
Copyright 2013 Google, Inc., and are under the
[Apache License 2.0](LICENSES/Apache-2.0.txt).

The logo on the button for logging in with Google
([google-g.png](web/src/google-g.png)) is from
[Google's assets for it](https://developers.google.com/identity/branding-guidelines).
It is Google's trademark, which no license here covers.
