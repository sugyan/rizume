# Players

The React components that show and play Rizume's puzzles, with a folder for each
genre. guchopa's serves two, `guchopa-2` and `guchopa-3`: a puzzle's `rules` say
how many hands it has. What every player has is in `shared/`. The site takes them
in as they are. Other pages can install them as the package `puzzle-players`, as
the demo page in an engine's repository does.

## On another page

The package isn't on the npm registry: npm installs it from this repository.
Every change to the players on `main` is built and tagged with `players-` and
the first 8 digits of its commit. Pick one of the
[tags](https://github.com/sugyan/rizume/tags):

```bash
npm install github:sugyan/rizume#players-0123abcd
```

The package needs React 19. The puzzles and hints come from the genre's engine,
whose WebAssembly the page brings along:

```tsx
import init, { generate_puzzle, next_hint } from "skyscrapers-generator";
import { PuzzleApp, wasmEngine } from "puzzle-players/skyscrapers";
import "puzzle-players/skyscrapers/styles.css";

const engine = wasmEngine(async () => {
  await init();
  return { generate_puzzle, next_hint };
});

export function App() {
  return <PuzzleApp engine={engine} />;
}
```

A large puzzle can take an engine many seconds, and the page stands still while
the WebAssembly runs in it. `wasmEngine` also takes functions that answer with a
promise, so they can call a web worker instead, as those of the site's free play
do ([worker.ts](../src/engine/worker.ts)). The one that makes a puzzle gets a
signal as well, which aborts when somebody cancels.

`PuzzleApp` is free play on a page that stores no puzzles: the form for a new one,
the game and the rules. `Player` is the game alone, for a puzzle that the page
has: another puzzle starts another game, and an equal one in a new object
doesn't. `PuzzleGrid`, `Board` in guchopa, is a board to look at. Their types say
what they take, and the type of `wasmEngine` what it calls of the WebAssembly.

The stylesheets are finished ones:

- **Skyscrapers' and Zebra Loop's** have Tailwind's reset in them. They are dark
  when the system is. Zebra Loop's player gets at most as high as the window: a
  page with something above it sets `--zebra-player-max-height` to what is left.
- **guchopa's** leaves the rest of the page alone: its rules are in the cascade
  layer `guchopa` and inside `.guchopa-player`. A page changes the colors and the
  sizes with the custom properties in [tokens.css](guchopa/styles/tokens.css),
  except in what every player has, and picks light or dark with `theme`.

guchopa's hands are drawn after Noto Emoji and are under the Apache License 2.0. A
page that shows them passes on `third-party-notices.txt`, which is in the package,
as the site does.

## What every player keeps to

- **It stands alone.** Nothing in here imports the site's code, which other
  pages don't have. A player sends nothing, leaves the URL alone and stores
  nothing but in a `storage` that the page gives it. It calls the page back, and
  the page does the rest.
- **A play can be played back.** `onAction` reports every action that reaches
  the reducer. The site stores them and replays them for years
  (docs/design.md, 6.2), so what an action does can't change any more. There
  can be new ones.
- **Help is apart from the rest.** Under the board comes the genre's own input,
  and below that the bar that every player has
  ([Controls.tsx](shared/Controls.tsx)). Undo and Reset only change the board.
  Check and Hint use the solution, look different and show how often they were
  used, and a page can leave them out with `assist`. No other control uses the
  solution. Redo has keys (Ctrl+Y and the like) and no button.
- **Check gives its answer in one way.** Right under the bar it says that nothing
  is wrong so far, or how many entries are, until the board changes
  ([CheckResult.tsx](shared/CheckResult.tsx)). The board marks which. Hint checks
  first, and has no step while an entry is wrong.
- **A hint is told in parts.** It stands right under the board. First it names the
  technique and says where to look, and a player who needs no more closes it
  there. "Next" leads on to why and what follows, and the last part has the button
  that does it on the board ([HintPanel.tsx](shared/HintPanel.tsx)). The board
  marks in yellow what a part is about.
- **A solved board is told in one way.** The board turns green, and the same place
  says so. In `PuzzleApp` a button beside it asks for the next puzzle, with the
  same settings and another seed ([Solved.tsx](shared/Solved.tsx)). The page stays
  where it is.
- **It can be played by keyboard alone.** The board is one stop for Tab, and the
  arrow keys move on it. The keys work only while the focus is in the player, so
  the rest of the page keeps its own. What takes the focus for a player has the
  attribute `data-takes-keys`: `PuzzleApp` gives it the focus with every puzzle,
  and a page that has covered a player does so afterwards, as the site does after a
  pause ([CoveredBoard.tsx](../src/CoveredBoard.tsx)). The rules say what the keys
  do.
- **Nothing is thrown away without a question.** Reset asks first, and so does
  "New puzzle" while the board has something on it. The dialogs that ask and the
  one with the rules look the same in every player
  ([Dialog.tsx](shared/Dialog.tsx)).
- **Free play asks for a puzzle in one way.** The form
  ([GenerateForm.tsx](shared/GenerateForm.tsx)) recommends three puzzles, each a
  size with a difficulty that suits it (`PRESETS`), and picks the easiest at
  first. A button under them opens everything else: the size, then what only this
  genre asks for, then the difficulty, with all options in sight. It is open from
  the start where none of the three is picked. A puzzle that takes longer than a
  second can be cancelled, unless the engine holds up the page
  ([use-generator.ts](shared/use-generator.ts)). The form of a page that has
  puzzles already, as the site's free play does, has a button for one of them
  (`ready`).
- **It says what puzzle it is in one way.** Over the board stand its name, as the
  heading of the page, the difficulty, "?" for the rules and "New puzzle". Under a
  puzzle of the form stands what gives it again: what was chosen, and the seed
  ([Frame.tsx](shared/Frame.tsx)).
- **All its texts can be replaced.** `defaultMessages` has them in English,
  those for screen readers included, and no component has one of its own. A page
  passes others as `messages`: the site's translations are in `src/i18n/`. A
  text with values in it is a function that builds the whole sentence, since
  another language may put its parts in another order. The state holds what
  happened and never the sentence about it, so the texts can change during a
  play. guchopa's hands have their names in `symbols`, with the order in which
  a language says them, such as グー, チョキ, パー: the buttons, the number keys
  and the places in a note follow it.
- **The page can celebrate instead.** A player whose board does more than turn
  green, as Skyscrapers' and guchopa's do, leaves that out with
  `celebrate={false}`.
- **The board has few kinds of marks,** so that each is easy to spot. In
  Skyscrapers, a cell's fill says what it is, such as a given, a hint or an
  error, and a ring that it is selected. A clue that a full row or column breaks
  has the fill of an error, too. Look at a new color in light and dark.
- **A button always does the same.** There is no mode to keep in mind: where a
  cell takes an entry or notes, as in Skyscrapers and in guchopa with three hands,
  the entries have a row of buttons and the notes a smaller one below it. With
  Shift, the keys of the entries write notes. The switch for automatic candidates
  stands at the end of the notes' row.
- **Candidates stand back.** Where an empty cell shows what it can still take, as
  in Skyscrapers and in guchopa with three hands, that is smaller and paler than
  an entry, so that a look tells which cells are filled. A double tap on a cell
  with a single candidate enters it.
