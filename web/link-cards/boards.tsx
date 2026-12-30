import type { ReactNode } from "react";
import { Board } from "../players/guchopa";
import { PRESETS as GUCHOPA_PRESETS } from "../players/guchopa/app/options";
import type { Preset, Tier } from "../players/shared/preset";
import { PRESETS as SKYSCRAPERS_PRESETS } from "../players/skyscrapers/engine/types";
import { BoardView, DIRS, Grid, type Solution } from "../players/zebra-loop";
import { PRESETS as ZEBRA_LOOP_PRESETS } from "../players/zebra-loop/types";
import { guchopaEngine } from "../src/engine/guchopa";
import { skyscrapersEngine } from "../src/engine/skyscrapers";
import { zebraLoopEngine } from "../src/engine/zebra-loop";
import { GUCHOPA_RULES } from "../src/guchopa";
import SkyscrapersBoard from "../src/home/SkyscrapersBoard";
import type { Genre } from "../src/routes";

/** The seed of each tier's puzzle, whatever its genre. */
const SEEDS: Record<Tier, bigint> = {
  beginner: 1n,
  intermediate: 2n,
  advanced: 3n,
};

/** The cells that are filled in, a bit more than half, all over a board. */
function isFilled(row: number, column: number): boolean {
  return (row * 5 + column * 3 + ((row * column) % 4)) % 7 < 4;
}

/**
 * A half-solved board of a genre, of the size and the difficulty of a tier. It
 * is no day's puzzle, so it gives nothing away.
 */
export async function halfSolvedBoard(
  genre: Genre,
  tier: Tier,
): Promise<ReactNode> {
  switch (genre) {
    case "skyscrapers": {
      const { size, difficulty } = presetOf(SKYSCRAPERS_PRESETS, tier);
      const { puzzle, solution } = await skyscrapersEngine.generatePuzzle(
        size,
        SEEDS[tier],
        difficulty,
      );
      const { board, clues } = puzzle;
      return (
        <SkyscrapersBoard
          cells={board.map((row, r) =>
            row.map(({ value }, c) =>
              isFilled(r, c) ? solution[r][c] : value,
            ),
          )}
          given={(r, c) => board[r][c].given}
          clues={clues}
        />
      );
    }
    case "zebra-loop": {
      const { size, difficulty } = presetOf(ZEBRA_LOOP_PRESETS, tier);
      const { puzzle, solution } = await zebraLoopEngine.generatePuzzle(
        size,
        SEEDS[tier],
        difficulty,
      );
      const lines = inOrder(solution).filter((_, i) => i % 20 < 14);
      return <BoardView puzzle={puzzle} board={{ lines, crosses: [] }} />;
    }
    case "guchopa-2":
    case "guchopa-3": {
      const rules = GUCHOPA_RULES[genre];
      const { size, difficulty } = presetOf(GUCHOPA_PRESETS[rules.hands], tier);
      const { puzzle, solution } = await guchopaEngine.generate({
        rules,
        size,
        difficulty,
        seed: String(SEEDS[tier]),
      });
      const cells = puzzle.givens.map((row, r) =>
        row.map((hand, c) =>
          hand === null && isFilled(r, c) ? solution[r][c] : hand,
        ),
      );
      return (
        <Board
          puzzle={puzzle}
          cells={cells}
          interactive={false}
          theme="light"
        />
      );
    }
  }
}

function presetOf(presets: readonly Preset[], tier: Tier): Preset {
  return presets.find((preset) => preset.tier === tier)!;
}

/** The sides that a loop crosses, in the order in which it comes to them. */
function inOrder({ n, lines }: Solution): number[] {
  const grid = new Grid(n);
  const rest = new Set(lines);
  const order: number[] = [];
  let [cell] = grid.sideCells(lines[0]);
  while (rest.size > 0) {
    const side = DIRS.map((direction) => grid.cellSide(cell, direction)).find(
      (side) => side !== null && rest.has(side),
    )!;
    rest.delete(side);
    order.push(side);
    cell = grid.sideCells(side).find((other) => other !== cell)!;
  }
  return order;
}
