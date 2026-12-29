import type { Difficulty, Hand, Puzzle, Step, Style } from "../engine/types";
import { parsePuzzle, parseSolution } from "./text";
import { threeHandFixtures } from "./three-hands";

/** A canned puzzle with its unique solution. */
export interface Fixture {
  /** A short name for test titles and demo menus. */
  name: string;
  puzzle: Puzzle;
  solution: Hand[][];
  /**
   * The difficulty the puzzle is presented with, which is its rating, as
   * `guchopa rate` of the command-line tool prints it. With two hands, `easy`
   * means that the four easy techniques (pair, sandwich, sign, full quota)
   * solve the puzzle, which the tests of this module verify. The ratings
   * above that need the engine: src/engine/guchopa.test.ts holds them to it.
   * A three-hand puzzle has the rating of its `steps`. `generate` of the
   * fixture engine never serves a fixture without a difficulty.
   */
  difficulty?: Difficulty;
  /** The style that the puzzle is served as. Omitted = "mixed". */
  style?: Style;
  /**
   * The hints of a game that is played by its hints alone, from the givens to
   * the solution. Every three-hand fixture has them. For the two-hand game
   * there are sample steps instead.
   */
  steps?: readonly Step[];
}

/** The smallest board: 4x4 with two givens and three signs. */
const easy4: Fixture = {
  name: "4x4 easy",
  difficulty: "easy",
  puzzle: parsePuzzle(`
    +---------+
    | .=. . . |
    |         |
    | .xR . . |
    |         |
    | . . . . |
    |       x |
    | P . . . |
    +---------+
  `),
  solution: parseSolution("RRPP / PRPR / RPRP / PPRR"),
};

/** A gentle 6x6 puzzle with signs of both kinds in both directions. */
const easy6: Fixture = {
  name: "6x6 easy",
  difficulty: "easy",
  puzzle: parsePuzzle(`
    +-------------+
    | .=. . . . . |
    |           = |
    | . R .x. . . |
    |       =   x |
    | . . . P P . |
    |             |
    | . .=. . . . |
    |             |
    | . R . . . P |
    |         =   |
    | P . . .x. . |
    +-------------+
  `),
  solution: parseSolution(
    "RRPRPP / PRRPRP / RPRPPR / RPPRPR / PRPRRP / PPRPRR",
  ),
};

/** A sparse 6x6 puzzle that needs more than the easy techniques. */
const medium6: Fixture = {
  name: "6x6 medium",
  difficulty: "medium",
  puzzle: parsePuzzle(`
    +-------------+
    | . . R . . . |
    |             |
    | . . . . . . |
    |   =     x   |
    | . . .x. . . |
    |         x x |
    | . .x. . . R |
    |   x         |
    | . P . . . . |
    |         x   |
    | R . . P . . |
    +-------------+
  `),
  solution: parseSolution(
    "PRRPRP / RPPRPR / RPRPRP / PRPRPR / PPRRPR / RRPPRP",
  ),
};

/**
 * A 6x6 puzzle with one given and five signs, on which one right entry of a
 * player leads to a very long what-if. That is a sample step, an answer of
 * the engine, and so is the puzzle itself: `generate` for mixed clues, the
 * difficulty `master` and the seed 3891 with version 3 of the generator.
 */
const master6: Fixture = {
  name: "6x6 master",
  difficulty: "master",
  puzzle: parsePuzzle(`
    +-------------+
    | . . . . . . |
    | =           |
    | .=. . . .x. |
    |           = |
    | . . . . . . |
    |             |
    | . . . . . . |
    |             |
    | . P . . . . |
    |             |
    | . . . . .=. |
    +-------------+
  `),
  solution: parseSolution(
    "PRRPRP / PPRRPR / RPPRPR / RRPPRP / PPRPRR / RRPRPP",
  ),
};

/**
 * A 6x6 puzzle with three givens. It carries the sample steps of a
 * `last-pair`, which are written by hand: its rows and columns need two
 * more of a hand where they hold an empty = pair. The first hint of the
 * engine is a `last-pair` as well, the one in row 2 that the sample
 * `lastPairSign` has; a `rectangle` later on makes the puzzle an expert one.
 */
const lastPair6: Fixture = {
  name: "6x6 last pair",
  difficulty: "expert",
  puzzle: parsePuzzle(`
    +-------------+
    | . . . P . . |
    |             |
    | . .=. .x. R |
    |             |
    | . . . . . . |
    |             |
    | . R . . . . |
    |             |
    | .=. . . . . |
    | =     =     |
    | .=. . . . . |
    +-------------+
  `),
  solution: parseSolution(
    "RRPPRP / RPPRPR / PRRPRP / RRPPRP / PPRRPR / PPRRPR",
  ),
};

/**
 * A 6x6 puzzle that needs a `rectangle`, as every two-hand puzzle of the
 * difficulty `expert` does: `generate` for mixed clues, that difficulty and
 * the seed 263 with version 4 of the generator. The board that the hints lead
 * to before it is the one of a sample step.
 */
const rectangle6: Fixture = {
  name: "6x6 rectangle",
  difficulty: "expert",
  puzzle: parsePuzzle(`
    +-------------+
    | R . . . . . |
    |             |
    | . .=. . R . |
    |       =     |
    | . .=. . . . |
    |             |
    | . . . . . P |
    | x           |
    | . . . R . . |
    |             |
    | .x. . . R . |
    +-------------+
  `),
  solution: parseSolution(
    "RPPRPR / PRRPRP / PRRPPR / RPPRRP / PRPRPR / RPRPRP",
  ),
};

/**
 * A 6x6 puzzle whose `rectangle`, a sample step, comes when the lower two rows
 * are full: `generate` for mixed clues, the difficulty `expert` and the seed
 * 1256 with version 4 of the generator.
 */
const rectangleCount6: Fixture = {
  name: "6x6 rectangle, count",
  difficulty: "expert",
  puzzle: parsePuzzle(`
    +-------------+
    | . . .x.x. . |
    |             |
    | P . . . . . |
    |     x   = = |
    | . P . . . . |
    |   x x       |
    | .x. . P . . |
    |             |
    | . . P . .x. |
    | x   x       |
    | R . . . P . |
    +-------------+
  `),
  solution: parseSolution(
    "RPPRPR / PRRPRP / RPPRRP / PRRPPR / PRPRRP / RPRPPR",
  ),
};

/**
 * A 6x6 puzzle with a single given that needs three `rectangle` steps, which
 * are sample steps: `generate` for mostly signs, the difficulty `expert` and
 * the seed 79 with version 4 of the generator.
 */
const rectangleSigns6: Fixture = {
  name: "6x6 rectangle, signs",
  difficulty: "expert",
  style: "sign-heavy",
  puzzle: parsePuzzle(`
    +-------------+
    | P=. . . . . |
    |         =   |
    | . . . .=. . |
    |       x     |
    | . .x. . . . |
    |             |
    | .x. . . . . |
    |             |
    | . . . . . . |
    |     = x x   |
    | . . . . .=. |
    +-------------+
  `),
  solution: parseSolution(
    "PPRPRR / PRPRRP / RPRPPR / RPRRPP / PRPPRR / RRPRPP",
  ),
};

/**
 * A 6x6 puzzle with one given whose first hint, a sample step, is a what-if
 * that leaves a row without room for its last paper: `generate` for mixed
 * clues, the difficulty `master` and the seed 39 with version 4 of the
 * generator.
 */
const noRoom6: Fixture = {
  name: "6x6 no room",
  difficulty: "master",
  puzzle: parsePuzzle(`
    +-------------+
    | . . . R . . |
    |         =   |
    | . . . . .=. |
    |             |
    | . .x. . . . |
    | x           |
    | . . . . . . |
    |     =       |
    | . . . . .x. |
    |             |
    | . . . .=. . |
    +-------------+
  `),
  solution: parseSolution(
    "PRPRRP / PPRPRR / RPRRPP / PRPRPR / RRPPRP / RPRPPR",
  ),
};

/** An 8x8 puzzle. */
const easy8: Fixture = {
  name: "8x8 easy",
  difficulty: "easy",
  puzzle: parsePuzzle(`
    +-----------------+
    | . . . . . R R . |
    |             =   |
    | . . .x. . . . . |
    |                 |
    | . .x. . . . P . |
    |   =   x         |
    | . . P R . R P . |
    |       x x x     |
    | P=. . .x. . . . |
    |                 |
    | . . . . P=. . . |
    |                 |
    | . R=. . . . . . |
    |                 |
    | . .=P . P .x. . |
    +-----------------+
  `),
  solution: parseSolution(
    "PPRRPRRP / PPRPRPRR / RRPPRPPR / RRPRPRPP / PPRPRPRR / RRPRPPRP / PRRPRRPP / RPPRPRPR",
  ),
};

/**
 * An 8x8 puzzle that carries the sample steps of a `group-count`, which are
 * written by hand: three of its lines hold a pair of empty cells next to a
 * cell with the other hand, or three empty cells in a row. The first hint of
 * the engine is a `pair`; the `group-count` of the sample `groupCount`, on
 * which the rating rests, comes when the easier steps are used up.
 */
const groupCount8: Fixture = {
  name: "8x8 group count",
  difficulty: "hard",
  puzzle: parsePuzzle(`
    +-----------------+
    | . . . . . . R . |
    |       x =       |
    | P .x. . . . . . |
    |                 |
    | . . P . . . . P |
    |                 |
    | . . R P .x. . . |
    |                 |
    | P . . R . . P . |
    |                 |
    | P . R . . . R . |
    |               x |
    | . . . . R . R . |
    | =               |
    | . . . P . . . . |
    +-----------------+
  `),
  solution: parseSolution(
    "PRPRRPRP / PPRPRRPR / RRPRPRPP / RPRPRPRP / PRPRPRPR / PPRRPPRR / RRPPRPRP / RPRPPRPR",
  ),
};

/**
 * An 8x8 puzzle of the engine contract. The hints come to a `group-count` in
 * which two empty cells have the filled one between them, a sample step, and
 * what-ifs later on make the puzzle a master one.
 */
const capBetween8: Fixture = {
  name: "8x8 cap between",
  difficulty: "master",
  puzzle: parsePuzzle(`
    +-----------------+
    | . . . . . P . R |
    |   x             |
    | . . .=. P .x. . |
    |                 |
    | . . . . . . . . |
    |                 |
    | . . . P . . . . |
    |                 |
    | R R . . . . . . |
    |       x         |
    | . . . . .x. . . |
    |                 |
    | . . . P P . . . |
    | x           x   |
    | . . .x. .=. . . |
    +-----------------+
  `),
  solution: parseSolution(
    "PRPPRPRR / RPRRPRPP / PRPRRPRP / PPRPRRPR / RRPRPRPP / RPRPRPRP / PRRPPRPR / RPPRPPRR",
  ),
};

/** A 10x10 puzzle, the largest board of the fixtures. */
const easy10: Fixture = {
  name: "10x10 easy",
  difficulty: "easy",
  puzzle: parsePuzzle(`
    +---------------------+
    | . . . . . . . P P . |
    |           =         |
    | . .x. R=. . . . . P |
    | =                   |
    | . . R . . . . P R P |
    |                 x   |
    | . R . .x. .x. . .x. |
    | x       =           |
    | . . . R . . . R . . |
    |   x                 |
    | . R .x. . . R . .xP |
    |                     |
    | . . . R . .xP .=R . |
    |         x           |
    | . . P R . . . .x. . |
    |                     |
    | . .x. P P . . . . . |
    |             x x     |
    | . .=.xR . . . . . . |
    +---------------------+
  `),
  solution: parseSolution(`
    PRRPRPRPPR / RRPRRPPRPP / RPRPPRRPRP / PRRPRPRPPR / RPPRRPPRPR /
    PRRPPRRPRP / RPPRPRPRRP / PRPRRPPRPR / PPRPPRRPRR / RPPRPRPRRP
  `),
};

/** The canned puzzles by name. Every one of them has exactly one solution. */
export const fixtures = {
  easy4,
  easy6,
  medium6,
  master6,
  lastPair6,
  rectangle6,
  rectangleCount6,
  rectangleSigns6,
  noRoom6,
  easy8,
  groupCount8,
  capBetween8,
  easy10,
  ...threeHandFixtures,
};

/** The canned puzzles as a list: those of each game together, the smallest board first. */
export const allFixtures: readonly Fixture[] = Object.values(fixtures);
