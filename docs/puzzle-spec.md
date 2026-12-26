# What Rizume needs from a puzzle

Rizume offers several kinds of puzzles, called genres here. Each has a
repository of its own, with a generator, a solver and a player, and so will
each new one. This document says what Rizume needs from all of them. A need is
then worded once, here, instead of in a request to each repository, and a new
genre fits the site from its start.

It is for whoever works on one of those repositories, or starts one, and can
be read on its own. How the site uses it all is in [design.md](design.md).
(Proposed, after the owner's idea of 2026-12-26.)

Everything here is needed, unless it says *should*: the site can do without
that, but its players or its own code pay for it. The rest is up to the genre:
its rules, its board and input, its tools, its techniques, and how its code is
laid out.

## 1. Using this document, and changing it

- A genre's repository links here from its `AGENTS.md` or `CLAUDE.md`, and
  copies nothing, so that there is only one version of a rule:

  > This puzzle is on Rizume. What Rizume needs from the generator, the
  > solver, the WebAssembly module and the player is in
  > https://github.com/sugyan/rizume/blob/main/docs/puzzle-spec.md. Read it
  > before you change what one of them offers to a host.

- A new need starts with a pull request to this document. After that, each
  repository that lacks it gets one issue, which links here.
- A rule that doesn't suit a genre is changed here first. Open an issue in
  this repository.
- A genre doesn't know Rizume. What the site needs is a prop, an export or a
  function that any other host could use as well.
- The names here are for new genres. A genre that has the same thing under
  another name keeps it (section 11): a new name would cost both sides a
  change, and no player would notice.

## 2. Who does what

|                | Rizume                                           | The genre                                                |
| -------------- | ------------------------------------------------ | -------------------------------------------------------- |
| Puzzles        | Which size and difficulty comes on which day     | A puzzle from a seed, with one solution and a difficulty |
| The page       | URLs, headings, and when the rules open          | The player, and the rules in a dialog                    |
| A play         | The timer, and the cover on the board in a pause | The board, its input and tools, Undo, Redo and Reset     |
| Help           | Whether to offer it, and what it costs           | Check and Hint                                           |
| Records        | Times, ranks and replays                         | A report of each action, and the reducer to replay them  |
| A solved board | The celebration and the result                   | A finished board that keeps still                        |
| Texts          | Every language but English                       | Every text in English, and a way to replace it           |
| Looks          | Whether the page is light or dark                | Colors for both                                          |

## 3. Repository and names

- The repository is public on GitHub, under the MIT license like Rizume. The
  site uses commits of its `main`.
- The genre's id is its generic name as a lowercase slug, such as
  `zebra-loop`, and never a brand. It ends up in URLs and in stored rows, where
  it can't change any more, so the owner settles it first (design.md, 3.2).
- The crates are `<id>-core`, `<id>-solver`, `<id>-generator` and `<id>-wasm`,
  and the npm package is `<id>-player`. None has to be on crates.io or npm.
- The crates build with the `rust-version` in Rizume's `Cargo.toml`.

## 4. Puzzles as data

- `Puzzle`, `Solution` and `Board`, what somebody has put on the board so far,
  have one JSON form each, the one that serde writes with the crates' feature
  `serde`. The generator, the solver, the WebAssembly module and the player all
  take and return it, and the site stores puzzles and solutions in it.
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

## 5. Generator

`generate(n: usize, seed: u64, Option<Difficulty>, &Params)` returns a
`Generated` with the `puzzle`, its `solution`, its `difficulty`, and `exact`,
which says whether that is the difficulty asked for, or else a `GenerateError`.

- The same seed, size and difficulty make the same puzzle, natively and in
  WebAssembly. The site makes the daily puzzles natively, and a link to a
  puzzle in free play has only these three.
- `GENERATOR_VERSION`, a `u32`, goes up whenever a seed makes another puzzle,
  since shared links then lead to another one. Tests pin the puzzles of a few
  seeds, in WebAssembly too, so that it can't happen unnoticed.
- A puzzle has exactly one solution, and the logic solver finds it without
  guessing. The hardest step on its way is the puzzle's difficulty. (Whether a
  genre without such a solver can join is open: design.md, 13.)
- A puzzle that missed the difficulty asked for is never passed off as one that
  has it: `generate` fails, or `exact` is false.
- It *should* take well under a second for every size that free play offers.
  The site calls it in the page, which stands still until it is done.
- It *should* make the same puzzles whatever versions the site's `Cargo.lock`
  has, for example with a random number generator of its own. Otherwise two lock
  files have to be kept in step.

## 6. Solver and hints

- The solver finds the solution from the puzzle alone, and returns one only if
  there is exactly one. The site sends a daily puzzle without its solution, and
  the page works it out as it loads, so on daily boards that takes a few
  milliseconds.
- There is a hint for every board that a player can make until the puzzle is
  solved. If entries are wrong, it names them and nothing else. Otherwise it is
  the logic solver's next step on the board as it is, or one entry of the
  solution where that solver has none.
- A hint is data: the technique's id, the cells and numbers that it is about,
  what follows, and what to put on the board. Rust sends no sentences, since the
  player makes them from its texts (8.5).

## 7. WebAssembly module

`wasm-pack build --release --target web` builds it in the crate `<id>-wasm`,
and nothing else is needed for that. It has these functions:

| Function                                | Returns                                                        |
| --------------------------------------- | -------------------------------------------------------------- |
| `generate_puzzle(n, seed, difficulty?)` | `{ puzzle, solution, difficulty, exact }`                      |
| `solve_puzzle(puzzle)`                  | `{ status, solution? }`, with `solution` if it is the only one |
| `next_hint(puzzle, solution, board)`    | The hint                                                       |
| `generator_version()`                   | The `GENERATOR_VERSION`                                        |

- They take and return JSON text, but for `n`, the seed, which is a `bigint`,
  and the difficulty.
- `generate_puzzle` calls `generate` with the default `Params`, as the site
  does natively, so that both make the same puzzle.

## 8. Player

React components for playing a puzzle and for showing one.

### 8.1 Exports

- `Player`, a puzzle to play; `PuzzleApp`, free play with the form that asks for
  a puzzle; `HowToPlayModal`, the rules in a dialog; and `BoardView`, a board
  that only shows a game, for replays.
- `createInitialState(puzzle, solution)` and `gameReducer`, which play a stored
  play back.
- `PUZZLE_SIZES`, `DIFFICULTIES` and `parseSeed`, with which the site reads a
  link to a puzzle.
- `defaultMessages`, and the types of all that goes in or comes out.
- `<id>-player/styles.css`.
- The interface of an engine, but no engine. The site has its own, which calls
  the WebAssembly: `generatePuzzle(n, seed, difficulty?)` and
  `requestHint(puzzle, solution, board)`, with promises, and `randomSeed()`.

### 8.2 Props

| `Player`                                  |                                                                                                                                                                            |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `puzzle`, `solution`                      | As the engine returns them. Another puzzle starts a new game, but the same one in new objects doesn't                                                                      |
| `difficulty`                              | The difficulty that the player shows                                                                                                                                       |
| `engine`                                  | Where hints come from                                                                                                                                                      |
| `messages`                                | All of its texts (8.5)                                                                                                                                                     |
| `assist`                                  | `"hint"`, the default, has Check and Hint, `"check"` only Check, and `"none"` neither, nor their keys                                                                      |
| `celebrate`                               | With `false`, a solved board keeps still: nothing moves, scrolls or opens. The site celebrates every genre in the same way. A player that never celebrates doesn't need it |
| `showTitle`                               | With `false`, there is no heading with the puzzle's name. The page has its own                                                                                             |
| `onShowHowToPlay`                         | Adds a "?" button that calls it. The page then shows the rules                                                                                                             |
| `onAction`, `onHintRequest`, `onComplete` | What happens in the play (8.3)                                                                                                                                             |

`PuzzleApp` has `engine`, `messages`, `celebrate`, `showTitle` and `onComplete`
too, and:

| `PuzzleApp`                        |                                                                              |
| ---------------------------------- | ---------------------------------------------------------------------------- |
| `initialRequest`                   | `{ n, seed, difficulty? }`, the puzzle to start with instead of the form     |
| `onGenerated(n, seed, difficulty)` | Called for each puzzle from the form, so that the page can put it in its URL |
| `onCleared()`                      | Called when the form comes back                                              |

`HowToPlayModal` takes `messages` and `onClose`. `BoardView` takes the puzzle,
what the player saw on the board, wrong entries included, and `label`, its
accessible name.

### 8.3 What the player reports

- `onAction` gets every action that reaches the reducer, in order. That
  includes those that change nothing, and those that the player sends by
  itself.
- An action is plain JSON with a `type`, and holds all that the reducer needs,
  which reads no clock and draws no random number. Played back from
  `createInitialState`, the actions give the same game.
- The actions that every player has are `UNDO`, `REDO`, `RESET` and `CHECK`. A
  Hint that finds wrong entries sends a `CHECK` as well. The site counts hints
  and checks, and a play with either has no rank.
- One thing that somebody does is one action: a stroke, and not each cell of
  it. The site keeps the first 64 KiB of a play.
- What an action does never changes, since plays are replayed for years. There
  can be new actions. A test replays stored plays, which nobody edits to make
  it pass.
- The state has the board in one field, the entries that a check found wrong,
  and `completed`.
- `onHintRequest` is called each time somebody asks for a hint, before the
  engine answers and whatever it answers. Showing more of an open hint is not
  asking again.
- `onComplete` is called when the board is the solution. One that is only full
  doesn't count.
- The player does nothing else to the page. It keeps nothing in the browser's
  storage, sends nothing, leaves the URL and the title alone, and takes keys
  only while the focus is in it. While it is hidden or `inert`, it reports
  nothing.

### 8.4 Controls

- Under the board come the genre's own input and tools. Below them are the
  controls that every player has, in two groups that look different: Undo, Redo
  and Reset, which only change the board, and Check and Hint, which use the
  solution. No other control uses it.
- Check and Hint show how often they were used. Reset asks first, and leaves
  these counts as they are.
- Check marks the wrong entries. So does Hint if there are any. Otherwise it
  shows the next step: where it is, the technique, why it holds, what follows,
  and a button that puts it on the board.
- A hint *should* come in stages, with the place first, so that somebody can
  take less help.
- The board *should* mark what breaks a rule as soon as it does. That tells
  only what the rules tell, so it isn't help.

### 8.5 Texts

- The repository has English and no other language. The translations are in
  Rizume, which adds a language without a change to any genre.
- `messages` replaces every text: labels, accessible names, hints, rules and
  errors. It is a nested object, and `defaultMessages` is the English one.
- A text with values in it is a function that returns the whole sentence, since
  another language may put its parts in another order. What stands between two
  sentences is a text too: Japanese has no space there.
- They can change during a play, also while a hint is open. So the player keeps
  what happened, and never the sentence about it.
- A test finds texts that a component has of its own, for example by rendering
  all of them with marked messages.

### 8.6 Looks

- The player is as wide as the page lets it be, from 320 pixels on, and goes by
  the width of its container and not of the window. It never makes the page
  scroll sideways. Margins, background and headings are the page's.
- On a phone, the board and all its buttons *should* fit in the window
  together, about 360×740 pixels.
- The page decides whether it is dark, not the system. With Tailwind, the player
  uses `dark:` and leaves it to the page what that means. Otherwise it takes
  `theme`, which is `"auto"`, `"light"` or `"dark"`.
- `styles.css` is a source for Tailwind 4, which the page builds together with
  its own, or finished CSS without Tailwind in a cascade layer of its own. A
  finished Tailwind build won't do, since two of them on a page override each
  other.
- Classes, custom properties and keyframes start with the genre's name. All
  genres are in one stylesheet.
- Everything can be done by touch alone. It *should* be possible by keyboard
  alone too.

## 9. Builds

- Each build of the player is a commit on the branch `player-dist` with a tag,
  `player-dist-` and the first 8 characters of its source commit. The site pins
  the tag, which never moves. Without one, GitHub may delete a build that the
  site still uses.
- The site takes the engine and the player from the same commit. A build can
  therefore be started by hand, for a commit that changed only the engine.
- It needs no build step when it is installed. It holds JavaScript with its
  types, or TypeScript that passes the options in the site's
  `web/tsconfig.app.json`. React 19 is a peer dependency.
- The commit or pull request says what changes for a page: seeds that make
  other puzzles, new actions, and texts, props or exports that are new, renamed
  or gone.

## 10. Adding a genre

1. The owner settles the id. The new repository links to this document from the
   start. Zebra Loop comes closest to all of it, and makes a good example.
2. Free play comes first. It stores nothing, so everything can still change. It
   can start without `solve_puzzle`, `BoardView` and the reports (8.3).
3. Daily puzzles and replays need those too. From the first stored puzzle and
   play on, the JSON and the actions stay as they are (4, 8.3).

In Rizume, a genre takes its pins in `Cargo.toml` and `web/package.json`, a
line in `scripts/build-engine-wasm.sh`, its engine, pages, actions and texts
under `web/src/`, and its daily puzzles in `crates/gen/`.

## 11. Where the genres stand

As of 2026-12-26. A pull request that moves a genre's pins brings its part up
to date.

**Skyscrapers** (at 635d2cb) lacks:

- `GENERATOR_VERSION`, and tests of what a seed makes (5).
- A hint for every board. Without a difficulty, `generate` also makes puzzles
  that the logic solver can't solve, about 2% on 6×6 and 9% on 7×7, and hints
  run out there (5, 6).
- `PUZZLE_SIZES` and `parseSeed`. The site has its own copies (8.1).
- `showTitle`. The puzzle's name is always there as a heading (8.2).
- Stored plays that a test replays. Its README even says that another build may
  make something else of the same actions (8.3).
- Keys only while the focus is in the player. It takes them from the whole
  window, so the site keeps them from it while a dialog is open (8.3).
- Redo (8.4).
- A width that goes by its container, and margins that are left to the page
  (8.6).
- A stylesheet for a page that has Tailwind itself. The site imports the source
  by its path in the package instead (8.6).
- Tags for its builds. Each one replaces the one before (9).
- *Should:* speed. In WebAssembly, a Hard or Expert puzzle took up to 4 seconds
  on 7×7, and from 2 to more than 25 on 8×8 (5).
- *Should:* seeds that don't depend on the versions of `rand`, `rand_chacha` and
  `latin-sampler` (5).
- *Should:* hints in stages, and marks on full lines that don't match their
  clues (8.4).
- *Should:* a way to the board by keyboard. The first cell takes a click (8.6).

**guchopa** (at 48410d9) lacks:

- A game that goes on when the same puzzle comes in new objects (8.2).
- Stored plays that a test replays (8.3).
- A look of their own, and counts, for Check and Hint (8.4).

**Zebra Loop** (at 8f27663) lacks:

- A `CHECK` when Hint finds wrong marks. The site counts only a hint then
  (8.3).
- English alone. It still has Japanese and a `lang` prop, until the site has
  those texts (8.5).

What the first two do in another way can stay:

- Skyscrapers: the WebAssembly is in `skyscrapers-generator`, and takes and
  returns JavaScript values. The player has a form of its own for a puzzle,
  which `convertPuzzleResult` makes. `BoardView` is `PuzzleGrid`, without a
  `label`. Classes and colors don't start with the genre's name.
- guchopa: the WebAssembly has `generate`, `solve`, `hint` and `info`, with
  JavaScript values, and the sizes come from `info`. `createInitialState` is
  `createGame`, `BoardView` is `Board` with `interactive={false}`,
  `HowToPlayModal` is `HowToPlay`, which the player's own button opens,
  `onComplete` is `onSolved`, and the types of the actions are in lower case.
  `onGenerated` gets the request, for the first puzzle too. There is never a
  title, and a solved board keeps still only with `completionBanner="show"` as
  well.
