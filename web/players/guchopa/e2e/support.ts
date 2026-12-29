/*
 * What the browser tests know about the puzzles: the engine makes them in Node,
 * from the seeds that are written down here, and tells what else it offers. A
 * test opens the link of a puzzle and finds its board and its solution here, so
 * no test carries a board of its own.
 */
import { readFileSync } from "node:fs";
import { expect, type Locator, type Page } from "@playwright/test";
import { generate, info, initSync } from "guchopa-wasm";
import type { Preset } from "../../shared/preset";
import { PRESETS } from "../app/options";
import type {
  Cell,
  Difficulty,
  EngineInfo,
  GenerateRequest,
  GenerateResult,
  Hand,
  Puzzle,
  Rules,
  Sign,
  SizeInfo,
  Style,
  Technique,
} from "../engine/types";
import { defaultMessages, type SignRelation } from "../messages";

const ENGINE = new URL(
  "../../../vendor/guchopa-wasm/guchopa_wasm_bg.wasm",
  import.meta.url,
);

initSync({ module: readFileSync(ENGINE) });

/** The names of the hands as the board reads them out. */
export const HAND_NAMES = ["rock", "paper", "scissors"] as const;

/** The names of the difficulties in the form, on the badge and under the player. */
export const TIER_NAMES: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  expert: "Expert",
  master: "Master",
};

/** The name of a recommended puzzle in the form. */
export function presetName({ tier, size, difficulty }: Preset): string {
  const { tiers } = defaultMessages.form;
  return `${tiers[tier]} ${size}×${size} · ${TIER_NAMES[difficulty]}`;
}

/** The names of the clue styles in the form and under the player. */
export const STYLE_NAMES: Record<Style, string> = {
  mixed: "Mixed",
  "sign-heavy": "Mostly signs",
  classic: "Hands only",
};

const TWO: Rules = { hands: 2 };
const THREE: Rules = { hands: 3 };

/**
 * The puzzles that the tests play. The three-hand game has one of every size
 * and style that the form offers, in one of their difficulties.
 */
const PUZZLES = {
  small: { rules: TWO, size: 4, seed: "0" },
  easy: {
    rules: TWO,
    size: 6,
    difficulty: "easy",
    style: "classic",
    seed: "1",
  },
  hard: { rules: TWO, size: 6, difficulty: "hard", style: "mixed", seed: "1" },
  expert: {
    rules: TWO,
    size: 4,
    difficulty: "expert",
    style: "sign-heavy",
    seed: "3",
  },
  master: {
    rules: TWO,
    size: 6,
    difficulty: "master",
    style: "sign-heavy",
    seed: "4",
  },
  large: {
    rules: TWO,
    size: 10,
    difficulty: "expert",
    style: "sign-heavy",
    seed: "1",
  },
  largest: { rules: TWO, size: 12, seed: "1" },
  "three-hands-small-mixed": {
    rules: THREE,
    size: 6,
    difficulty: "medium",
    style: "mixed",
    seed: "0",
  },
  "three-hands-small-sign-heavy": {
    rules: THREE,
    size: 6,
    difficulty: "hard",
    style: "sign-heavy",
    seed: "3",
  },
  "three-hands-small-classic": {
    rules: THREE,
    size: 6,
    difficulty: "easy",
    style: "classic",
    seed: "2",
  },
  "three-hands-large-mixed": {
    rules: THREE,
    size: 9,
    difficulty: "easy",
    style: "mixed",
    seed: "1",
  },
  "three-hands-large-sign-heavy": {
    rules: THREE,
    size: 9,
    difficulty: "expert",
    style: "sign-heavy",
    seed: "4",
  },
  "three-hands-large-classic": {
    rules: THREE,
    size: 9,
    difficulty: "hard",
    style: "classic",
    // The largest one there is.
    seed: "18446744073709551615",
  },
} as const satisfies Record<string, GenerateRequest>;

type Name = keyof typeof PUZZLES;

/** A puzzle that the engine makes. */
export interface Generated {
  name: Name;
  request: GenerateRequest;
  result: GenerateResult;
  puzzle: Puzzle;
  solution: Hand[][];
  /** The link that opens the puzzle. */
  link: string;
}

/** The link that opens the puzzle of a request on the page of the tests. */
export function linkTo(request: GenerateRequest): string {
  const query = new URLSearchParams();
  if (request.rules.hands !== 2)
    query.set("hands", String(request.rules.hands));
  query.set("size", String(request.size));
  if (request.difficulty !== undefined)
    query.set("difficulty", request.difficulty);
  if (request.style !== undefined) query.set("style", request.style);
  query.set("seed", request.seed);
  return `/?${query}`;
}

/** The puzzle of that name in `PUZZLES`. */
export function generated(name: Name): Generated {
  const request: GenerateRequest = PUZZLES[name];
  const result = generate(request) as GenerateResult;
  return {
    name,
    request,
    result,
    puzzle: result.puzzle,
    solution: result.solution,
    link: linkTo(request),
  };
}

/** All of `PUZZLES`. */
export function allGenerated(): Generated[] {
  return (Object.keys(PUZZLES) as Name[]).map(generated);
}

/**
 * More puzzles. Each shows something that only some seeds show, so they were
 * searched for; all were found with one
 * version of the generator, and `foundPuzzles` says so plainly when the
 * engine has another one, instead of letting a test fail on a board that is
 * no longer there.
 */
const FOUND = {
  generatorVersion: 4,
  /**
   * A puzzle and a right entry after which every what-if of the board is
   * longer than the 4 deductions that a puzzle of the engine asks for: the
   * hint is a chain of `deductions` all the same, and it places `placed`.
   * Found by asking for the hint after every single right entry of the 6x6
   * master puzzles of the seeds from 0 to 4,999: 13 of the mixed puzzles have
   * such an entry, and 41 of the sign-heavy ones. No chain among them is
   * longer than this one. The tests of the player in Node have a hint of 13
   * deductions, the sample `whatIfBeyond`.
   */
  beyond: {
    request: {
      rules: { hands: 2 },
      size: 6,
      difficulty: "master",
      style: "sign-heavy",
      seed: "138",
    },
    entry: { cell: { row: 5, col: 2 }, hand: 0 },
    deductions: 7,
    placed: { cell: { row: 2, col: 1 }, hand: 1 },
  },
  /**
   * Puzzles whose hints from the givens come to a technique that is
   * explained in stages. Found by following the hints of the seeds from 0
   * on: a `last-pair` is rare among the medium puzzles of 6x6, one in the
   * first 60 seeds, while 27 of the first 40 hard puzzles of 8x8 have a
   * `group-count`. Every expert puzzle has a `rectangle`. This one has a
   * single one, whose sides are known by the ways to complete a line, by a
   * count and by a sign, and it is the shortest game of 6x6 with three kinds
   * of sides in the first 60 seeds.
   */
  staged: {
    "last-pair": {
      rules: { hands: 2 },
      size: 6,
      difficulty: "medium",
      style: "mixed",
      seed: "13",
    },
    "group-count": {
      rules: { hands: 2 },
      size: 8,
      difficulty: "hard",
      style: "mixed",
      seed: "1",
    },
    rectangle: {
      rules: { hands: 2 },
      size: 6,
      difficulty: "expert",
      style: "mixed",
      seed: "43",
    },
  },
  /**
   * Games of the three-hand game that the tests win by hints alone, one of
   * every size: a master puzzle, which needs a what-if, and an expert one,
   * which needs a `long-line-fit`. Among the puzzles of their kind with mixed
   * clues of the seeds from 0 to 60 these take the fewest frames, 84 for 27
   * hints and 175 for 61. Both come to steps that rule hands out and to a
   * `line-count`.
   */
  hinted: [
    {
      rules: { hands: 3 },
      size: 6,
      difficulty: "master",
      style: "mixed",
      seed: "1",
    },
    {
      rules: { hands: 3 },
      size: 9,
      difficulty: "expert",
      style: "mixed",
      seed: "34",
    },
  ],
  /**
   * A three-hand game whose hint after `followed` others has a frame that is
   * much longer than the room under the board of a phone, and frames of a few
   * lines around it. Found among the same small puzzles, of which none has a
   * longer frame: the seed 59 comes to a what-if whose last deduction needs 463
   * pixels in the font of the system, where a window of 360 by 740 has 364
   * under the board. The puzzles of 9x9 have frames of up to 526 pixels, all of
   * them deeper in a game.
   */
  long: {
    request: {
      rules: { hands: 3 },
      size: 6,
      difficulty: "master",
      style: "mixed",
      seed: "59",
    },
    followed: 3,
  },
} as const satisfies {
  generatorVersion: number;
  beyond: {
    request: GenerateRequest;
    entry: { cell: Cell; hand: Hand };
    deductions: number;
    placed: { cell: Cell; hand: Hand };
  };
  staged: Record<
    Extract<Technique, "last-pair" | "group-count" | "rectangle">,
    GenerateRequest
  >;
  hinted: readonly GenerateRequest[];
  long: { request: GenerateRequest; followed: number };
};

/** The puzzles that the tests know by their seeds, for the generator that they were found with. */
export function foundPuzzles(): Omit<typeof FOUND, "generatorVersion"> {
  expect(
    engineInfo().generatorVersion,
    "the seeds of e2e/support.ts were chosen for another version of the generator: " +
      "look for new ones and write the version down with them",
  ).toBe(FOUND.generatorVersion);
  return FOUND;
}

/** The difficulties whose techniques include a what-if, from the ladder of the engine. */
export function whatIfDifficulties(): Difficulty[] {
  return engineInfo()
    .techniques.filter(({ technique }) => technique.startsWith("what-if"))
    .map(({ difficulty }) => difficulty);
}

/** What the engine offers. */
export function engineInfo(): EngineInfo {
  return info() as EngineInfo;
}

/** The sizes of a game that the engine offers, in its order; those of the two-hand game unless stated. */
export function offeredSizes(hands: Rules["hands"] = 2): SizeInfo[] {
  const game = engineInfo().games.find(({ rules }) => rules.hands === hands);
  if (game === undefined)
    throw new Error(`the engine offers no game with ${hands} hands`);
  return game.sizes;
}

/** The difficulties that the engine offers for a size and a style; none where it has no such puzzles. */
export function offeredDifficulties(size: number, style: Style): Difficulty[] {
  const styles =
    offeredSizes().find((item) => item.size === size)?.styles ?? [];
  return styles.find((item) => item.style === style)?.difficulties ?? [];
}

/** The settings of the form, with the difficulties that go with the size and the style. */
export interface StartSettings {
  size: number;
  style: Style;
  difficulty: Difficulty;
  difficulties: Difficulty[];
}

/** The settings that the form starts with: those of the first recommended puzzle. */
export function startSettings(): StartSettings {
  const { size, difficulty } = first(PRESETS[2], "recommended puzzle");
  const style = "mixed";
  const difficulties = offeredDifficulties(size, style);
  return { size, style, difficulty, difficulties };
}

/** An option of the form by its whole name. */
export function option(page: Page, name: string): Locator {
  return page.getByRole("radio", { name, exact: true });
}

/** The difficulties, easiest first. */
export const TIERS: readonly Difficulty[] = [
  "easy",
  "medium",
  "hard",
  "expert",
  "master",
];

/**
 * The difficulty that takes the place of one that a size and a style do not
 * offer: the hardest offered one below it, or else the easiest one.
 */
export function nearestDifficulty(
  offered: readonly Difficulty[],
  wanted: Difficulty,
): Difficulty {
  const below = offered.filter(
    (tier) => TIERS.indexOf(tier) < TIERS.indexOf(wanted),
  );
  return below.at(-1) ?? first(offered, "difficulty in what the engine offers");
}

/** The cell of the board on show at a place. */
export function cellAt(page: Page, { row, col }: Cell): Locator {
  return page.getByRole("gridcell", {
    name: new RegExp(`^Row ${row + 1}, column ${col + 1},`),
  });
}

function cellsOf(puzzle: Puzzle): Cell[] {
  return puzzle.givens.flatMap((cells, row) =>
    cells.map((_, col) => ({ row, col })),
  );
}

/** The cells without a given, in row-major order. */
export function emptyCells(puzzle: Puzzle): Cell[] {
  return cellsOf(puzzle).filter(
    ({ row, col }) => puzzle.givens[row]?.[col] == null,
  );
}

/** The cells with a given, in row-major order. */
export function givenCells(puzzle: Puzzle): Cell[] {
  return cellsOf(puzzle).filter(
    ({ row, col }) => puzzle.givens[row]?.[col] != null,
  );
}

/** The first item of a list that the test cannot do without. */
export function first<T>(items: readonly T[], what: string): T {
  const [item] = items;
  if (item === undefined) throw new Error(`there is no ${what}`);
  return item;
}

/** The hand of a cell in a full board. */
export function handAt(
  solution: readonly (readonly Hand[])[],
  { row, col }: Cell,
): Hand {
  const hand = solution[row]?.[col];
  if (hand === undefined)
    throw new Error(`the solution has no cell in row ${row}, column ${col}`);
  return hand;
}

/** What a sign says of the cell before it, on its left or above it, and of the one behind it. */
const RELATIONS: Record<
  Sign,
  [before: SignRelation["relation"], behind: SignRelation["relation"]]
> = {
  same: ["same", "same"],
  differ: ["differ", "differ"],
  "first-wins": ["wins", "loses"],
  "second-wins": ["loses", "wins"],
};

/** The signs around a cell from its own point of view: left, right, above, below. */
function signsAround(puzzle: Puzzle, { row, col }: Cell): SignRelation[] {
  const { right, down } = puzzle.signs;
  const around: [SignRelation["neighbour"], Sign | null | undefined][] = [
    ["left", right[row]?.[col - 1]],
    ["right", right[row]?.[col]],
    ["above", down[row - 1]?.[col]],
    ["below", down[row]?.[col]],
  ];
  return around.flatMap(([neighbour, sign]) => {
    if (sign == null) return [];
    const [before, behind] = RELATIONS[sign];
    const isBehind = neighbour === "left" || neighbour === "above";
    return [{ relation: isBehind ? behind : before, neighbour }];
  });
}

/**
 * The accessible name of a cell without a note that holds `hand`, which is
 * the given of the puzzle unless the test says what was entered.
 */
export function cellName(
  puzzle: Puzzle,
  cell: Cell,
  entered?: Hand | null,
): string {
  const given = puzzle.givens[cell.row]?.[cell.col] ?? null;
  const hand = given ?? entered ?? null;
  return defaultMessages.cellLabel({
    ...cell,
    hand: hand === null ? null : HAND_NAMES[hand],
    candidates: [],
    given: given !== null,
    flagged: false,
    conflict: false,
    signs: signsAround(puzzle, cell),
  });
}

/** The accessible names of all cells of a puzzle without entries, in row-major order. */
export function boardNames(puzzle: Puzzle): string[] {
  return cellsOf(puzzle).map((cell) => cellName(puzzle, cell));
}

/** The accessible names of all cells of a puzzle with its solution entered, in row-major order. */
export function solvedNames(
  puzzle: Puzzle,
  solution: readonly (readonly Hand[])[],
): string[] {
  return cellsOf(puzzle).map((cell) =>
    cellName(puzzle, cell, handAt(solution, cell)),
  );
}

/** The accessible names of all cells of the board on show, in row-major order. */
export function shownNames(page: Page): Promise<(string | null)[]> {
  return page
    .getByRole("gridcell")
    .evaluateAll((cells) =>
      cells.map((item) => item.getAttribute("aria-label")),
    );
}

/** The signs of a puzzle as the board marks them: "row,col,dir,sign", sorted. */
export function signMarks(puzzle: Puzzle): string[] {
  const marks = (grid: readonly (readonly (string | null)[])[], dir: string) =>
    grid.flatMap((signs, row) =>
      signs.flatMap((sign, col) =>
        sign === null ? [] : [`${row},${col},${dir},${sign}`],
      ),
    );
  return [
    ...marks(puzzle.signs.right, "right"),
    ...marks(puzzle.signs.down, "down"),
  ].sort();
}

/** The signs of the board on show, in the form of `signMarks`. */
export async function shownSigns(page: Page): Promise<string[]> {
  const marks = await page
    .locator(".guchopa-sign")
    .evaluateAll((signs) =>
      signs.map((sign) =>
        ["row", "col", "dir", "sign"]
          .map((name) => sign.getAttribute(`data-${name}`))
          .join(","),
      ),
    );
  return marks.sort();
}

/**
 * Types the whole solution into the board, starting with the focus on the
 * top left cell: the selection walks the rows like a snake, and every cell
 * gets the key of its hand. Givens ignore the keys.
 */
export async function typeFromCorner(
  page: Page,
  solution: readonly (readonly Hand[])[],
) {
  for (const [row, hands] of solution.entries()) {
    const leftToRight = row % 2 === 0;
    const columns = hands.map((_, col) =>
      leftToRight ? col : hands.length - 1 - col,
    );
    for (const [step, col] of columns.entries()) {
      if (step > 0)
        await page.keyboard.press(leftToRight ? "ArrowRight" : "ArrowLeft");
      const hand = handAt(solution, { row, col });
      await page.keyboard.press(String(hand + 1));
      await expect(cellAt(page, { row, col })).toHaveAccessibleName(
        new RegExp(`^Row ${row + 1}, column ${col + 1}, ${HAND_NAMES[hand]}`),
      );
    }
    await page.keyboard.press("ArrowDown");
  }
}

/** Types the whole solution into the board with the keys of `typeFromCorner`. */
export async function typeSolution(
  page: Page,
  solution: readonly (readonly Hand[])[],
) {
  await cellAt(page, { row: 0, col: 0 }).focus();
  await typeFromCorner(page, solution);
}

/**
 * What the page and its workers put on the console as an error or a
 * warning, and what the page threw, from now on. The list fills while the
 * test goes on.
 */
export function consoleProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") {
      problems.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on("pageerror", (error) => {
    problems.push(`thrown: ${error.message}`);
  });
  return problems;
}
