import { expect, it, vi } from "vitest";
import { tutorial6 } from "../fixtures";
import { wasmEngine } from "./wasm";

it("waits for a module that answers later, and tells it when nobody waits", async () => {
  const made = { ...tutorial6, difficulty: "easy" };
  const generate_puzzle = vi.fn(() => Promise.resolve(JSON.stringify(made)));
  const engine = wasmEngine(async () => ({
    generate_puzzle,
    next_hint: () => Promise.resolve('{"kind":"mistakes","sides":[0]}'),
  }));
  const { signal } = new AbortController();
  expect(await engine.generatePuzzle(6, 7n, "easy", { signal })).toEqual(made);
  expect(generate_puzzle.mock.calls).toEqual([[6, 7n, "easy", signal]]);
  const board = { lines: [0], crosses: [] };
  expect(
    await engine.requestHint(tutorial6.puzzle, tutorial6.solution, board),
  ).toEqual({ kind: "mistakes", sides: [0] });
});
