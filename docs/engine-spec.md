# What Rizume needs from a puzzle's engine

Rizume offers several kinds of puzzles, called genres here. A genre's engine
makes its puzzles, solves them and gives hints. It is written in Rust and has a
repository of its own. Rizume runs it natively, to make the daily puzzles, and
as WebAssembly in the browser. This document says what every engine has to
offer, so that a new genre fits the site from its start.

What shows a puzzle and takes the input, the genre's player, is no part of the
engine. It belongs in this repository (design.md, 3.2).

Everything here is needed, unless it says *should*: the site can do without
that, but its players or its own code pay for it. The rest is up to the engine:
the rules of its puzzle, its techniques, and how its code is laid out.

## 1. Using this document, and changing it

- Rizume depends on the engines, and no engine depends on Rizume (owner,
  2026-12-27). So their repositories don't link here, and what the site needs of
  one is something that any other program could use as well. Only a demo page
  there may use the players that Rizume publishes.
- A new need starts with a pull request to this document. After that, each
  repository that lacks it gets one issue, which says all of it in its own
  words.
- The names here are for new engines. One that has the same thing under another
  name keeps it (section 8): a new name would cost both sides a change, and
  nobody who plays would notice.

## 2. Repository and names

- The repository is public on GitHub, under the MIT license like Rizume. The
  site uses commits of its `main`, by their `rev`.
- The genre's id is its generic name as a lowercase slug, such as
  `zebra-loop`, and never a brand. It ends up in URLs and in stored rows, where
  it can't change any more, so the owner settles it first (design.md, 3.2).
- The crates are `<id>-core`, `<id>-solver`, `<id>-generator` and `<id>-wasm`.
  None has to be on crates.io.
- They build with the `rust-version` in Rizume's `Cargo.toml`.
- A commit or pull request says what changes for the site: seeds that make
  other puzzles, and functions, fields, techniques or reasons that are new,
  renamed or gone.

## 3. Puzzles as data

- `Puzzle`, `Solution` and `Board`, what somebody has put on the board so far,
  have one JSON form each, the one that serde writes with the crates' feature
  `serde`. The generator, the solver and the WebAssembly module all take and
  return it, and the site stores puzzles and solutions in it.
- A puzzle holds neither its seed nor anything about its solution: the site
  sends it to everyone before they solve it.
- A solution has exactly one form, so two solutions are the same when their
  JSON is. A list without an order of its own is sorted. The server compares
  what the browser sends with the stored solution.
- What was written once can be read forever, since old puzzles are played and
  replayed for years.
- The size is one number, `n` for a board of n×n, which the site stores and
  shows as 6×6. A board of another shape needs a change here first.
- The difficulties are `easy`, `medium`, `hard`, `expert` and `master`, in this
  order and in lower case. A genre may lack some.
- A seed is a `u64`. JavaScript has it as a `bigint`, and JSON as its decimal
  digits in a string.

## 4. Generator

`generate(n: usize, seed: u64, Option<Difficulty>, &Params)` returns a
`Generated` with the `puzzle`, its `solution`, its `difficulty`, and `exact`,
which says whether that is the difficulty asked for, or else a `GenerateError`.

- The same seed, size and difficulty make the same puzzle, natively and in
  WebAssembly, for as long as the site stays on one commit of the engine.
- Another commit may make another puzzle of a seed. That needs no version
  number: the engine's pull request says so (2). The site stores the daily
  puzzles and those that somebody has solved in free play, so only links with a
  seed lead to other puzzles then (design.md, 3.3).
- A puzzle has exactly one solution, and the logic solver finds it without
  guessing. (Whether a genre without such a solver can join is open: design.md,
  13.)
- The hardest kind of step on the solver's way is the puzzle's difficulty. How
  many steps there are has no part in it.
- A supposition is an entry that is tried, and followed until a rule breaks. A
  puzzle that needs one is `master`, and no other is. Neither how many it needs
  nor how long they are makes a difference, and listing the ways to fill a single
  row or column doesn't count as one. So a tier without Master never asks for a
  supposition, in any genre.
- What tells the other difficulties apart is up to the engine, since its
  techniques are its own.
- A puzzle that missed the difficulty asked for is never passed off as one that
  has it: `generate` fails, or `exact` is false.
- It *should* take well under a second for every size that free play offers.
  The site calls it in a web worker, so that the page goes on and somebody can
  cancel, but they still have to wait.
- It *should* make the same puzzles whatever versions the site's `Cargo.lock`
  has, for example with a random number generator of its own. Otherwise two lock
  files have to be kept in step.

## 5. Solver and hints

- The solver finds the solution from the puzzle alone, and returns one only if
  there is exactly one. The site sends a puzzle without its solution, and the
  page works it out as it loads, so on daily boards that takes a few
  milliseconds.
- Natively, the logic solver rates any puzzle and not only those of `generate`.
  daily-gen rates the puzzles of free play with it, which come from players'
  browsers and may be anything (design.md, 3.4). So it is quick with every
  puzzle, and what breaks the rules is an error and never a panic.
- There is a hint for every board that somebody can make until the puzzle is
  solved. If entries are wrong, it names them and nothing else. Otherwise it is
  the logic solver's next step on the board as it is, or one entry of the
  solution where that solver has none.
- A hint is data: the technique's id, the cells and numbers that it is about,
  what follows, and what to put on the board. It has no sentences, since the
  site makes them in each of its languages (design.md, 3.5).

## 6. WebAssembly module

`wasm-pack build --release --target web` builds it in the crate `<id>-wasm`,
and nothing else is needed for that. It has these functions:

| Function                                | Returns                                                        |
| --------------------------------------- | -------------------------------------------------------------- |
| `generate_puzzle(n, seed, difficulty?)` | `{ puzzle, solution, difficulty, exact }`                      |
| `solve_puzzle(puzzle)`                  | `{ status, solution? }`, with `solution` if it is the only one |
| `next_hint(puzzle, solution, board)`    | The hint                                                       |

- They take and return JSON text, but for `n`, the seed, which is a `bigint`,
  and the difficulty.
- `generate_puzzle` calls `generate` with the default `Params`, as the site
  does natively, so that both make the same puzzle.

## 7. Adding a genre

1. The owner settles the id.
2. The engine comes first, in its own repository. Zebra Loop's comes closest to
   all of this, and makes a good example.
3. Free play comes next, with the genre's
   [player](../web/players/README.md). From the first puzzle that somebody solves
   there on, the site stores them (design.md, 3.4), and their JSON stays as it is
   (3). While it may still change, the page can be the player's own `PuzzleApp`,
   which stores no puzzles.
4. Then come the daily puzzles and their replays.

## 8. Where the engines stand

As of 2027-01-01. A pull request that moves an engine's pin brings its part up
to date.

**Skyscrapers** lacks:

- A hint for every board. Without a difficulty, `generate` also makes puzzles
  that the logic solver can't solve, about 2% on 6×6 and 9% on 7×7, and hints
  run out there (4, 5).
- *Should:* speed. In WebAssembly, a Hard or Expert puzzle took up to 4 seconds
  on 7×7, and from 2 to more than 25 on 8×8 (4).
- *Should:* seeds that don't depend on the versions of `rand`, `rand_chacha` and
  `latin-sampler` (4).

**guchopa** and **Zebra Loop** lack nothing.

What two of them do in another way can stay:

- Skyscrapers: the WebAssembly is in `skyscrapers-generator`, and takes and
  returns JavaScript values.
- guchopa: the WebAssembly has `generate`, `solve`, `hint` and `info`, with
  JavaScript values, and the sizes come from `info`. This one engine serves two
  genres, `guchopa-2` and `guchopa-3`: a puzzle's `rules` say how many hands it
  has.
