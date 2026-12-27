# Players

The React components that show and play Rizume's puzzles, with a folder for each
genre. The site takes them in as they are. Other pages can install them as the
npm package `puzzle-players`, as the demo page in an engine's repository does.

## On another page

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

`PuzzleApp` is all of free play: the form for a new puzzle, the game and the
rules. `Player` is the game alone, for a puzzle that the page has, and
`PuzzleGrid` a board to look at. Their types say what they take.

The stylesheet is a finished one, with Tailwind's reset in it. It is dark when
the system is.

## What every player keeps to

- **It stands alone.** Nothing in here imports the site's code, which other
  pages don't have. A player stores nothing, sends nothing and leaves the URL
  alone: it calls the page back, and the page does the rest.
- **A play can be played back.** `onAction` reports every action that reaches
  the reducer. The site stores them and replays them for years
  (docs/design.md, 6.2), so what an action does can't change any more. There
  can be new ones.
- **Help is apart from the rest.** Under the board comes the genre's own input,
  and below that the controls that every player has. Undo and Reset only change
  the board. Check and Hint use the solution, look different and show how often
  they were used, and a page can leave them out with `assist`. No other control
  uses the solution.
- **All its texts can be replaced.** `defaultMessages` has them in English,
  those for screen readers included, and no component has one of its own. A page
  passes others as `messages`: the site's translations are in `src/i18n/`. A
  text with values in it is a function that builds the whole sentence, since
  another language may put its parts in another order. The state holds what
  happened and never the sentence about it, so the texts can change during a
  play.
- **The page can celebrate instead.** With `celebrate={false}`, a solved board
  only turns green.
- **The board has few kinds of marks,** so that each is easy to spot. In
  Skyscrapers, a cell's fill says what it is, such as a given, a hint or an
  error, and a ring that it is selected. Look at a new color in light and dark.
