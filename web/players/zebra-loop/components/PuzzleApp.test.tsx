// @vitest-environment happy-dom
import { fireEvent } from "@testing-library/react";
import { StrictMode, act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";
import { HINT_SETTLE_MS } from "../../shared/HintPanel";
import type { Hint } from "../engine/hint";
import type { GenerateResult, ZebraLoopEngine } from "../engine/types";
import { easy8, tutorial6 } from "../fixtures";
import { defaultMessages } from "../messages/en";
import { encodePuzzle } from "../utils/encoding";
import type { GameStorage } from "../utils/storage";
import { PuzzleApp, type PuzzleAppProps } from "./PuzzleApp";

// Lets React know that the updates below are wrapped in act().
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

/** An engine that answers when the test says so. */
function engineOf() {
  const answers: {
    resolve: (result: GenerateResult) => void;
    reject: (error: unknown) => void;
  }[] = [];
  const asked: Parameters<ZebraLoopEngine["generatePuzzle"]>[] = [];
  const signals: AbortSignal[] = [];
  const generatePuzzle: ZebraLoopEngine["generatePuzzle"] = (
    n,
    seed,
    difficulty,
    options,
  ) => {
    asked.push([n, seed, difficulty]);
    signals.push(options!.signal!);
    return new Promise((resolve, reject) => {
      answers.push({ resolve, reject });
    });
  };
  const engine: ZebraLoopEngine = {
    generatePuzzle,
    requestHint: () => Promise.resolve(null),
    randomSeed: () => 99n,
  };
  return {
    engine,
    /** What it was asked for, a list per puzzle, and the signals it got. */
    asked,
    signals,
    /** Answers the latest request that is open. */
    answer: (result: Partial<GenerateResult> = {}) =>
      act(async () =>
        answers.pop()!.resolve({ ...tutorial6, difficulty: "easy", ...result }),
      ),
    fail: (error: unknown) => act(async () => answers.pop()!.reject(error)),
  };
}

/** A storage in memory, and what it holds. */
function storageOf(entries: Record<string, string> = {}) {
  const items = new Map(Object.entries(entries));
  const storage: GameStorage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
  return { items, storage };
}

let container: HTMLDivElement;
let root: Root | null = null;

async function render(node: ReactNode) {
  if (!root) {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  }
  await act(async () => root!.render(node));
}

function unmount() {
  act(() => root?.unmount());
  root = null;
}

afterEach(() => {
  unmount();
  container.remove();
});

/** Opens the app, and lets it ask the engine for a puzzle to start with. */
const open = (engine: ZebraLoopEngine, props: Partial<PuzzleAppProps> = {}) =>
  render(<PuzzleApp engine={engine} {...props} />);

const text = () => container.textContent;
const button = (name: string) =>
  [...container.querySelectorAll("button")].find(
    (b) => (b.getAttribute("aria-label") ?? b.textContent) === name,
  )!;
const press = (name: string) => act(async () => button(name).click());
/** The recommended puzzle that the form starts with. */
const BEGINNER = "Beginner 6×6 · Easy";
/** Opens the choice of everything by itself. */
const openOwnChoice = () => press("Choose size and difficulty");
/** Picks an option of the form by its label. */
const pick = (label: string) =>
  act(async () =>
    [...container.querySelectorAll("label")]
      .find((l) => l.textContent === label)!
      .querySelector("input")!
      .click(),
  );
const seedField = () =>
  container.querySelector<HTMLInputElement>("input[type=text]")!;
const typeSeed = (value: string) =>
  act(async () => {
    // React hears only of a value that its own setter did not see.
    const { set } = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!;
    set!.call(seedField(), value);
    seedField().dispatchEvent(new Event("input", { bubbles: true }));
  });
/** What the form asks for: the labels of what is picked, and the seed. */
const form = () => [
  ...[...container.querySelectorAll("label:has(:checked)")].map(
    (label) => label.textContent,
  ),
  seedField().value,
];
const boardSize = () =>
  Math.sqrt(container.querySelectorAll(".zebra-player [data-cell]").length);
const alert = () =>
  container.querySelector("[role=alert]")?.textContent ?? null;
/** Taps the side between the first two cells, which sets a cross. */
function markBoard() {
  const svg = container.querySelector(".zebra-player .zebra-board")!;
  const [left, top, width, height] = svg
    .getAttribute("viewBox")!
    .split(" ")
    .map(Number);
  svg.getBoundingClientRect = () => new DOMRect(0, 0, width, height);
  for (const type of ["pointerdown", "pointerup"]) {
    act(() => {
      svg.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          pointerId: 1,
          clientX: 100 - left,
          clientY: 50 - top,
        }),
      );
    });
  }
}

describe("the title", () => {
  it("stands over the form and in the player", async () => {
    const { engine, answer } = engineOf();
    await open(engine);
    const titles = () =>
      [...container.querySelectorAll("h1")].map((title) => title.textContent);
    expect(titles()).toEqual(["Zebra Loop"]);
    await press("Generate");
    await answer();
    expect(titles()).toEqual(["Zebra Loop"]);
  });
});

describe("the form", () => {
  it("offers a puzzle for each tier, and behind a button every size and difficulty", async () => {
    await open(engineOf().engine);
    const options = () =>
      [...container.querySelectorAll("fieldset")].map((choice) =>
        [...choice.querySelectorAll("label")].map((label) => label.textContent),
      );
    const presets = [
      BEGINNER,
      "Intermediate 8×8 · Hard",
      "Advanced 8×8 · Expert",
    ];
    expect(form()).toEqual([BEGINNER, ""]);
    expect(options()).toEqual([presets]);
    await openOwnChoice();
    expect(form()).toEqual([BEGINNER, "6×6", "Easy", ""]);
    expect(options()).toEqual([
      presets,
      ["6×6", "7×7", "8×8", "9×9", "10×10"],
      ["Any", "Easy", "Medium", "Hard", "Expert", "Master"],
    ]);
  });

  it("asks the engine for what is picked, with a seed of its own when none is typed", async () => {
    const { engine, asked, answer } = engineOf();
    const onGenerated = vi.fn();
    await open(engine, { onGenerated });
    await press("Generate");
    await answer();
    await press("New puzzle");
    await openOwnChoice();
    await pick("10×10");
    await pick("Any");
    await press("Generate");
    await answer();
    expect(asked).toEqual([
      [6, 99n, "easy"],
      [10, 99n, undefined],
    ]);
    expect(onGenerated.mock.calls).toEqual([
      [6, "99", "easy"],
      [10, "99", null],
    ]);
  });

  it("takes a typed seed, beyond what a number holds, and tells the host", async () => {
    const { engine, asked, answer } = engineOf();
    const onGenerated = vi.fn();
    await open(engine, { onGenerated });
    await typeSeed("18446744073709551615");
    await pick("Intermediate 8×8 · Hard");
    await press("Generate");
    expect(asked).toEqual([[8, 18446744073709551615n, "hard"]]);
    expect(onGenerated).not.toHaveBeenCalled();
    await answer({ difficulty: "medium" });
    // What was asked for, so that the same request gives the same puzzle.
    expect(onGenerated.mock.calls).toEqual([
      [8, "18446744073709551615", "hard"],
    ]);
  });

  it("gives up a request with the signal that the engine has", async () => {
    const { engine, signals } = engineOf();
    await open(engine);
    await press("Generate");
    expect(signals[0].aborted).toBe(false);
    await pick("Advanced 8×8 · Expert");
    expect(signals[0].aborted).toBe(true);
  });
});

describe("an engine that fails", () => {
  it("is reported in plain words, and can be asked again", async () => {
    const { engine, asked, answer, fail } = engineOf();
    const onGenerated = vi.fn();
    await open(engine, { onGenerated });
    await press("Generate");
    await fail(new Error("no puzzle in 500 attempts"));
    expect(alert()).toBe(
      "The puzzle could not be generated. Try again, or reload the page.",
    );
    expect(onGenerated).not.toHaveBeenCalled();
    await press("Generate");
    expect(alert()).toBeNull();
    await answer();
    expect(asked).toHaveLength(2);
    expect(boardSize()).toBe(6);
  });

  it("can be one that has no random seed, and a typed one still works", async () => {
    const { engine, asked, answer } = engineOf();
    const randomSeed = () => {
      throw new Error("no randomness");
    };
    await open({ ...engine, randomSeed });
    await press("Generate");
    expect(asked).toEqual([]);
    expect(alert()).toMatch(/^The puzzle could not be generated/);
    await typeSeed("3");
    await press("Generate");
    await answer();
    expect(asked).toEqual([[6, 3n, "easy"]]);
    expect(boardSize()).toBe(6);
  });
});

describe("the focus", () => {
  const focused = () => document.activeElement;
  const board = () => container.querySelector(".zebra-playable");
  const undoByKey = () =>
    act(() => {
      focused()!.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "z",
          ctrlKey: true,
          bubbles: true,
        }),
      );
    });

  it("goes to the board with the puzzle, where the keys work, and back to the form", async () => {
    const { engine, answer } = engineOf();
    await open(engine);
    expect(focused()).toBe(document.body);
    act(() => seedField().focus());
    const focus = vi.spyOn(SVGElement.prototype, "focus");
    onTestFinished(() => focus.mockRestore());
    await press("Generate");
    await answer();
    expect(focused()).toBe(board());
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
    markBoard();
    undoByKey();
    expect(container.querySelectorAll(".zebra-cross")).toHaveLength(0);
    await press("New puzzle");
    expect(focused()!.closest("label")!.textContent).toBe(BEGINNER);
  });

  it("goes to the board of an initial request too", async () => {
    const { engine, answer } = engineOf();
    await open(engine, { initialRequest: { n: 6, seed: 7n } });
    await answer();
    expect(focused()).toBe(board());
    // Without a ring, as nobody has used a key.
    expect(board()!.hasAttribute("data-quiet")).toBe(true);
    undoByKey();
    await press("New puzzle");
    await press("Generate");
    await answer();
    expect(focused()).toBe(board());
    expect(board()!.hasAttribute("data-quiet")).toBe(false);
  });

  it("shows no ring to a finger, neither on the board nor in the form", async () => {
    const { engine, answer } = engineOf();
    await open(engine);
    undoByKey();
    fireEvent.pointerDown(button("Generate"));
    await press("Generate");
    await answer();
    expect(focused()).toBe(board());
    expect(board()!.hasAttribute("data-quiet")).toBe(true);
    fireEvent.pointerDown(button("New puzzle"));
    await press("New puzzle");
    expect(focused()).toBe(container.firstElementChild);
  });

  it("waits until How to play is closed", async () => {
    const { engine, answer } = engineOf();
    await open(engine);
    await press("Generate");
    await press("How to play");
    await answer();
    expect(container.querySelector("dialog")!.contains(focused())).toBe(true);
    await press("Close");
    expect(focused()).toBe(board());
  });

  it("stays with what has it outside of the app, and where it is after a failure", async () => {
    const outside = document.createElement("input");
    document.body.append(outside);
    onTestFinished(() => outside.remove());
    const { engine, answer, fail } = engineOf();
    await open(engine);
    await press("Generate");
    outside.focus();
    await answer();
    expect(focused()).toBe(outside);
    await press("New puzzle");
    await press("Generate");
    await fail(new Error("no"));
    expect(focused()).toBe(button("Generate"));
  });
});

describe("a generated puzzle", () => {
  it("comes with the difficulty that it has, not the one asked for, and its seed", async () => {
    const { engine, answer } = engineOf();
    await open(engine);
    await pick("Advanced 8×8 · Expert");
    await press("Generate");
    await answer({ ...easy8, difficulty: "medium" });
    expect(boardSize()).toBe(8);
    const header = container.querySelector("[data-slot=header]")!;
    expect(header.textContent).toBe(
      "Zebra LoopMediumDifficulty: MediumNew puzzle",
    );
    // What was asked for gives this puzzle again, and not what came of it.
    expect(container.querySelector("[data-slot=footer]")!.textContent).toBe(
      "8×8 · ExpertSeed: 99",
    );
  });

  it("says that it is not of the difficulty asked for, until it is left", async () => {
    const note = "No master puzzle was found for this seed; this one is hard.";
    const { engine, answer } = engineOf();
    await open(engine, {
      initialRequest: { n: 6, seed: 7n, difficulty: "master" },
    });
    await answer({ exact: false, difficulty: "hard" });
    const notes = () =>
      [...container.querySelectorAll("[data-slot=notice] [role=status]")].map(
        (element) => element.textContent,
      );
    expect(notes()).toEqual([note]);
    const header = container.querySelector("[data-slot=header]")!;
    expect(header.textContent).toContain("Hard");
    markBoard();
    await press("Check");
    expect(notes()).toEqual([note]);
    await press("Undo");
    await press("New puzzle");
    expect(notes()).toEqual([]);
    // The next one is what it should be.
    await press("Generate");
    await answer({ exact: true, difficulty: "master" });
    expect(notes()).toEqual([]);
  });

  it.each([
    ["says nothing of it", { difficulty: "hard" }, "master"],
    ["says that it is exact", { exact: true, difficulty: "hard" }, "master"],
    ["was asked for any", { exact: false, difficulty: "hard" }, undefined],
  ] as const)(
    "has no note about the difficulty if the engine %s",
    async (_, result, difficulty) => {
      const { engine, answer } = engineOf();
      await open(engine, { initialRequest: { n: 6, seed: 7n, difficulty } });
      await answer(result);
      expect(boardSize()).toBe(6);
      expect(text()).not.toContain("was found for this seed");
    },
  );

  it("is left for a form that asks for a new one, and the host is told", async () => {
    const { engine, asked, answer } = engineOf();
    const onCleared = vi.fn();
    await open(engine, { onCleared });
    await openOwnChoice();
    await pick("10×10");
    await typeSeed("5");
    await press("Generate");
    await answer();
    expect(onCleared).not.toHaveBeenCalled();
    await press("New puzzle");
    expect(onCleared).toHaveBeenCalledTimes(1);
    expect(form()).toEqual(["10×10", "Easy", ""]);
    await press("Generate");
    expect(asked[1]).toEqual([10, 99n, "easy"]);
  });

  it("is not left before the player agrees to lose the marks", async () => {
    const { engine, answer } = engineOf();
    const onCleared = vi.fn();
    await open(engine, { onCleared });
    await press("Generate");
    await answer();
    markBoard();
    expect(container.querySelectorAll(".zebra-cross")).toHaveLength(1);
    await press("New puzzle");
    const inDialog = (name: string) =>
      [...container.querySelectorAll<HTMLElement>("dialog button")].find(
        (b) => b.textContent === name,
      )!;
    act(() => inDialog("Cancel").click());
    expect([boardSize(), onCleared.mock.calls.length]).toEqual([6, 0]);
    await press("New puzzle");
    act(() => inDialog("New puzzle").click());
    expect([boardSize(), onCleared.mock.calls.length]).toEqual([0, 1]);
  });

  it("has the switch for the automatic crosses as it was for the one before", async () => {
    const { engine, answer } = engineOf();
    await open(engine);
    await press("Generate");
    await answer();
    const toggle = () =>
      container.querySelector<HTMLInputElement>("[role=switch]")!;
    expect(toggle().checked).toBe(true);
    act(() => toggle().click());
    expect(toggle().checked).toBe(false);
    await press("New puzzle");
    await press("Generate");
    await answer({ ...easy8 });
    expect(toggle().checked).toBe(false);
    act(() => toggle().click());
    await press("New puzzle");
    await press("Generate");
    await answer();
    expect(toggle().checked).toBe(true);
  });

  it("stays as it is when the texts change", async () => {
    const { engine, asked, answer } = engineOf();
    await open(engine);
    await press("Generate");
    await answer();
    markBoard();
    await open(engine, {
      messages: {
        ...defaultMessages,
        newPuzzle: "Nouvelle grille",
        seedOf: (seed) => `Graine : ${seed}`,
      },
    });
    expect(container.querySelectorAll(".zebra-cross")).toHaveLength(1);
    expect(text()).toContain("Graine : 99");
    expect(container.querySelector("[data-slot=header]")!.textContent).toBe(
      "Zebra LoopEasyDifficulty: EasyNouvelle grille",
    );
    expect(asked).toHaveLength(1);
  });

  it("tells the host when it is solved, also a second time", async () => {
    const onComplete = vi.fn();
    const { engine, answer } = engineOf();
    // All but the line to the right of the first cell, where the cursor starts.
    const lines = tutorial6.solution.lines.filter((side) => side !== 0);
    expect(lines).toHaveLength(tutorial6.solution.lines.length - 1);
    const { storage } = storageOf({
      [`zebra-loop:board:${encodePuzzle(tutorial6.puzzle)}`]: JSON.stringify({
        lines,
        crosses: [],
      }),
    });
    await open(engine, {
      initialRequest: { n: 6, seed: 5n },
      storage,
      onComplete,
    });
    await answer();
    expect(onComplete).not.toHaveBeenCalled();
    const key = (init: KeyboardEventInit) =>
      act(() => {
        container
          .querySelector(".zebra-playable")!
          .dispatchEvent(
            new KeyboardEvent("keydown", { bubbles: true, ...init }),
          );
      });
    key({ key: "ArrowRight", shiftKey: true });
    expect(text()).toContain("Solved!");
    expect(onComplete).toHaveBeenCalledTimes(1);
    await press("Undo");
    key({ key: "y", ctrlKey: true });
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it("stands even if the host fails to record it", async () => {
    const reported = vi.fn();
    vi.stubGlobal("reportError", reported);
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    const { engine, answer } = engineOf();
    const onGenerated = () => {
      throw new Error("host");
    };
    await open(engine, { onGenerated });
    await press("Generate");
    await answer();
    expect(boardSize()).toBe(6);
    expect(reported).toHaveBeenCalledTimes(1);
  });
});

describe("the next puzzle", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
  });
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
  const solved = () => container.querySelector("[data-solved]") !== null;
  /** Opens the app with a puzzle that is solved. */
  async function openSolved(
    props: Partial<PuzzleAppProps> = {},
    result: Partial<GenerateResult> = { difficulty: "hard" },
  ) {
    const made = engineOf();
    const { items, storage } = storageOf({
      [`zebra-loop:board:${encodePuzzle(tutorial6.puzzle)}`]: JSON.stringify({
        lines: tutorial6.solution.lines,
        crosses: [],
      }),
    });
    const initialRequest = { n: 6, seed: 5n, difficulty: "hard" } as const;
    await open(made.engine, { storage, initialRequest, ...props });
    await made.answer(result);
    expect(solved()).toBe(true);
    return { ...made, items };
  }

  it("asks again for the difficulty that the one before has missed", async () => {
    const initialRequest = { n: 6, seed: 5n, difficulty: "master" } as const;
    const missed = { difficulty: "hard", exact: false } as const;
    const { asked } = await openSolved({ initialRequest }, missed);
    await press("Next puzzle");
    expect(asked[1]).toEqual([6, 99n, "master"]);
  });

  it("may have any difficulty after one that might", async () => {
    const { asked } = await openSolved({ initialRequest: { n: 6, seed: 5n } });
    await press("Next puzzle");
    expect(asked[1]).toEqual([6, 99n, undefined]);
  });

  it("has the size and the difficulty of the one before, and a new seed", async () => {
    const onGenerated = vi.fn();
    const onCleared = vi.fn();
    const { asked, answer, items } = await openSolved({
      onGenerated,
      onCleared,
    });
    await press("Next puzzle");
    expect(asked[1]).toEqual([6, 99n, "hard"]);
    // The solved one stays until it is there, and says that it is on its way.
    expect(solved()).toBe(true);
    expect(button("Generating…").getAttribute("aria-busy")).toBe("true");
    await press("Generating…");
    expect(asked).toHaveLength(2);
    // The engine may make the same puzzle again. It starts clean all the same.
    await answer({ difficulty: "hard" });
    expect(boardSize()).toBe(6);
    expect(solved()).toBe(false);
    expect(container.querySelectorAll(".zebra-segment")).toHaveLength(0);
    expect(items.size).toBe(0);
    expect(text()).toContain("Seed: 99");
    expect(document.activeElement).toBe(
      container.querySelector(".zebra-playable"),
    );
    expect(onGenerated.mock.calls).toEqual([[6, "99", "hard"]]);
    expect(onCleared).not.toHaveBeenCalled();
    // The form follows.
    await press("New puzzle");
    expect(form()).toEqual(["6×6", "Hard", ""]);
  });

  it("leaves the screen to the form when it takes long, with Cancel", async () => {
    const onGenerated = vi.fn();
    const onCleared = vi.fn();
    const { signals, answer, items } = await openSolved({
      onGenerated,
      onCleared,
    });
    await press("Next puzzle");
    wait(999);
    expect(solved()).toBe(true);
    wait(1);
    expect(boardSize()).toBe(0);
    expect(button("Cancel")).toBeDefined();
    expect(items.size).toBe(0);
    expect(onCleared).toHaveBeenCalledTimes(1);
    await press("Cancel");
    expect(signals[1].aborted).toBe(true);
    expect(form()).toEqual(["6×6", "Hard", ""]);
    await press("Generate");
    wait(1000);
    await answer({ ...easy8 });
    expect(boardSize()).toBe(8);
    expect(onGenerated.mock.calls).toEqual([[6, "99", "hard"]]);
    expect(onCleared).toHaveBeenCalledTimes(1);
  });

  it("comes also when it takes long", async () => {
    const { answer } = await openSolved();
    await press("Next puzzle");
    wait(1000);
    await answer({ ...easy8 });
    expect(boardSize()).toBe(8);
  });

  it("is reported in the form when it fails", async () => {
    const onCleared = vi.fn();
    const { fail } = await openSolved({ onCleared });
    await press("Next puzzle");
    await fail(new Error("no memory"));
    expect(boardSize()).toBe(0);
    expect(alert()).toMatch(/^The puzzle could not be generated/);
    expect(onCleared).toHaveBeenCalledTimes(1);
    expect(button("Generate").hasAttribute("aria-busy")).toBe(false);
    unmount();

    const again = await openSolved({ onCleared });
    again.engine.randomSeed = () => {
      throw new Error("no luck");
    };
    await press("Next puzzle");
    expect(boardSize()).toBe(0);
    expect(alert()).toMatch(/^The puzzle could not be generated/);
  });

  it("is given up for the form", async () => {
    const { signals, answer } = await openSolved();
    await press("Next puzzle");
    await press("New puzzle");
    expect(signals[1].aborted).toBe(true);
    expect(button("Generate").hasAttribute("aria-busy")).toBe(false);
    await answer();
    expect(boardSize()).toBe(0);
  });
});

describe("initialRequest", () => {
  const request = { n: 8, seed: 7n, difficulty: "hard" } as const;

  it("is generated right away, without a word to the host", async () => {
    const { engine, asked, answer } = engineOf();
    const onGenerated = vi.fn();
    await open(engine, { onGenerated, initialRequest: request });
    expect(asked).toEqual([[8, 7n, "hard"]]);
    expect(container.querySelector("form")).toBeNull();
    expect(container.querySelector("[role=status]")!.textContent).toBe(
      "Preparing the puzzle…",
    );
    await answer({ ...easy8 });
    expect(boardSize()).toBe(8);
    expect(text()).toContain("Seed: 7");
    expect(onGenerated).not.toHaveBeenCalled();
    // The next one comes from the form.
    await press("New puzzle");
    await press("Generate");
    await answer();
    expect(onGenerated.mock.calls).toEqual([[8, "99", "hard"]]);
  });

  it("is read once", async () => {
    const { engine, asked, answer } = engineOf();
    await open(engine, { initialRequest: request });
    await open(engine, { initialRequest: { ...request } });
    await answer();
    await open(engine, { initialRequest: { n: 10, seed: 8n } });
    expect(asked).toHaveLength(1);
    await press("New puzzle");
    expect(boardSize()).toBe(0);
    expect(asked).toHaveLength(1);
  });

  it("may leave the difficulty open, and be of a size the form has not", async () => {
    const { engine, asked, answer } = engineOf();
    await open(engine, { initialRequest: { n: 12, seed: 7n } });
    expect(asked).toEqual([[12, 7n, undefined]]);
    await answer();
    await press("New puzzle");
    expect(form()).toEqual(["6×6", "Any", ""]);
  });

  it("can be given up for the form when it takes long", async () => {
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
    const { engine, signals } = engineOf();
    const onCleared = vi.fn();
    await open(engine, { initialRequest: request, onCleared });
    expect(button("Cancel")).toBeUndefined();
    await act(async () => vi.advanceTimersByTime(1000));
    await press("Cancel");
    expect(signals[0].aborted).toBe(true);
    expect(onCleared).toHaveBeenCalledTimes(1);
    expect(form()).toEqual(["Intermediate 8×8 · Hard", ""]);
  });

  it("gives the form with its values when the engine fails", async () => {
    const { engine, fail } = engineOf();
    await open(engine, { initialRequest: request });
    await fail(new Error("no"));
    expect(alert()).toMatch(/^The puzzle could not be generated/);
    expect(form()).toEqual(["Intermediate 8×8 · Hard", ""]);
  });

  it("gives one puzzle under StrictMode", async () => {
    const { engine, asked, answer } = engineOf();
    await render(
      <StrictMode>
        <PuzzleApp engine={engine} initialRequest={request} />
      </StrictMode>,
    );
    expect(asked).toHaveLength(1);
    await answer({ ...easy8 });
    expect(boardSize()).toBe(8);
  });
});

describe("the storage", () => {
  const KEY = `zebra-loop:board:${encodePuzzle(tutorial6.puzzle)}`;
  const request = { n: 6, seed: 1n };

  /** A storage in memory, which can be looked into. */
  /** Opens the app anew, as a reload does, with the puzzle on the screen. */
  async function reload(
    storage: GameStorage | undefined,
    result: Partial<GenerateResult> = {},
  ) {
    unmount();
    container?.remove();
    const { engine, answer } = engineOf();
    await open(engine, { storage, initialRequest: request });
    await answer(result);
  }
  const marks = () =>
    container.querySelectorAll(".zebra-segment, .zebra-cross:not(.zebra-auto)")
      .length;
  /** Presses keys on the board; `+` stands for Shift. */
  const keys = (...names: string[]) => {
    for (const name of names) {
      const init = { key: name.replace("+", ""), shiftKey: name[0] === "+" };
      act(() => {
        container
          .querySelector(".zebra-playable")!
          .dispatchEvent(
            new KeyboardEvent("keydown", { bubbles: true, ...init }),
          );
      });
    }
  };
  const answerQuestion = () =>
    act(() =>
      [...container.querySelectorAll("dialog button")]
        .at(-1)!
        .dispatchEvent(new MouseEvent("click", { bubbles: true })),
    );

  it("brings the marks back after a reload, and only the marks", async () => {
    const { items, storage } = storageOf();
    await reload(storage);
    expect(items.size).toBe(0);
    keys("+ArrowRight", "x", "ArrowRight");
    await press("Check");
    expect([...items]).toEqual([[KEY, '{"lines":[0],"crosses":[1]}']]);
    await reload(storage);
    expect(marks()).toBe(2);
    expect(button("Undo").getAttribute("aria-disabled")).toBe("true");
    expect(text()).not.toContain("Used");
    // Each change is kept, also one of Undo.
    keys("x", "ArrowRight");
    await press("Undo");
    keys("ArrowRight", "+ArrowDown");
    expect(items.get(KEY)).toBe('{"lines":[0,31],"crosses":[1]}');
    // A request from the form finds the marks of an equal puzzle too.
    unmount();
    const { engine, answer } = engineOf();
    await open(engine, { storage });
    await press("Generate");
    await answer(structuredClone({ puzzle: tutorial6.puzzle }));
    expect(marks()).toBe(3);
  });

  it("holds nothing for a board that is empty again", async () => {
    const { items, storage } = storageOf();
    await reload(storage);
    markBoard();
    expect(items.size).toBe(1);
    await press("Undo");
    expect(items.size).toBe(0);
    markBoard();
    expect(items.size).toBe(1);
    await press("Reset");
    answerQuestion();
    expect(items.size).toBe(0);
    await reload(storage);
    expect(marks()).toBe(0);
  });

  it("starts clean after a puzzle was left, though the next is the same", async () => {
    const { items, storage } = storageOf();
    const { engine, answer } = engineOf();
    await open(engine, { storage, initialRequest: request });
    await answer();
    markBoard();
    await press("New puzzle");
    expect(items.size).toBe(1);
    answerQuestion();
    expect(items.size).toBe(0);
    await press("Generate");
    await answer();
    expect(marks()).toBe(0);
  });

  it("keeps the marks of each puzzle apart", async () => {
    const { items, storage } = storageOf();
    await reload(storage);
    markBoard();
    // The same board with one clue less is another puzzle.
    const { puzzle } = tutorial6;
    const other = { ...puzzle, walls: [] };
    await reload(storage, { puzzle: other });
    expect(marks()).toBe(0);
    keys("+ArrowRight", "+ArrowRight");
    expect(items.size).toBe(2);
    await reload(storage);
    expect(marks()).toBe(1);
    await reload(storage, { puzzle: other });
    expect(marks()).toBe(2);
  });

  it("brings back a completed puzzle as completed", async () => {
    const { lines } = tutorial6.solution;
    const { storage } = storageOf({
      [KEY]: JSON.stringify({ lines, crosses: [] }),
    });
    await reload(storage);
    expect(text()).toContain("Solved!");
  });

  it("keeps the switch for the automatic crosses while it is off", async () => {
    const { items, storage } = storageOf();
    const turned = () =>
      container.querySelector<HTMLInputElement>("[role=switch]")!;
    await reload(storage);
    expect(turned().checked).toBe(true);
    act(() => turned().click());
    expect([...items]).toEqual([["zebra-loop:auto-crosses", "off"]]);
    await reload(storage);
    expect(turned().checked).toBe(false);
    act(() => turned().click());
    expect(items.size).toBe(0);
  });

  it.each([
    "",
    "{",
    "null",
    "7",
    '"lines"',
    "[1,2]",
    '{"lines":"0","crosses":{}}',
    '{"lines":[39,-1,1000,null]}',
  ])("with garbage in it is one without the game: %j", async (garbage) => {
    const { items, storage } = storageOf({
      [KEY]: garbage,
      "zebra-loop:auto-crosses": garbage,
    });
    await reload(storage);
    expect([boardSize(), marks(), alert()]).toEqual([6, 0, null]);
    expect(
      container.querySelector<HTMLInputElement>("[role=switch]")!.checked,
    ).toBe(true);
    markBoard();
    expect(items.get(KEY)).toBe('{"lines":[],"crosses":[0]}');
  });

  it.each(["getItem", "setItem", "removeItem"] as const)(
    "that throws at %s does not stop the game",
    async (method) => {
      const { storage } = storageOf();
      const reported = vi.fn();
      vi.stubGlobal("reportError", reported);
      onTestFinished(() => {
        vi.unstubAllGlobals();
      });
      const broken = vi.fn(() => {
        throw new DOMException("no", "QuotaExceededError");
      });
      const { engine, answer } = engineOf();
      await open(engine, {
        storage: { ...storage, [method]: broken },
        initialRequest: request,
      });
      await answer();
      markBoard();
      expect(marks()).toBe(1);
      act(() =>
        container.querySelector<HTMLInputElement>("[role=switch]")!.click(),
      );
      await press("Undo");
      expect(marks()).toBe(0);
      markBoard();
      await press("New puzzle");
      answerQuestion();
      expect(form()).toEqual(["6×6", "Any", ""]);
      expect(broken).toHaveBeenCalled();
      expect(reported).not.toHaveBeenCalled();
      expect(alert()).toBeNull();
    },
  );

  it("that is full does not bring an older board back", async () => {
    const { items, storage } = storageOf();
    const setItem = vi.fn(storage.setItem);
    await reload({ ...storage, setItem });
    keys("+ArrowRight");
    expect(items.get(KEY)).toBe('{"lines":[0],"crosses":[]}');
    setItem.mockImplementationOnce(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    keys("+ArrowRight");
    expect(marks()).toBe(2);
    expect(items.size).toBe(0);
    await reload(storage);
    expect(marks()).toBe(0);
    // Once there is room again, the next change is kept.
    keys("+ArrowRight");
    expect(items.size).toBe(1);
  });

  it("is none unless the host gives one", async () => {
    const used = vi.spyOn(Storage.prototype, "setItem");
    onTestFinished(() => used.mockRestore());
    await reload(undefined);
    markBoard();
    expect(used).not.toHaveBeenCalled();
    await reload(undefined);
    expect(marks()).toBe(0);
  });

  it("works with that of the browser", async () => {
    onTestFinished(() => sessionStorage.clear());
    await reload(sessionStorage);
    markBoard();
    expect(sessionStorage.length).toBe(1);
    await reload(sessionStorage);
    expect(marks()).toBe(1);
  });
});

describe("How to play", () => {
  const window = () => container.querySelector("dialog[open] h2")?.textContent;

  it("opens from the form and from the player, and closes", async () => {
    const { engine, answer } = engineOf();
    await open(engine);
    await press("How to play");
    expect(window()).toBe("How to play");
    await press("Close");
    expect(window()).toBeUndefined();
    await press("Generate");
    await answer();
    markBoard();
    await press("How to play");
    expect(window()).toBe("How to play");
    await press("Got it");
    expect(window()).toBeUndefined();
    expect(container.querySelectorAll(".zebra-cross")).toHaveLength(1);
  });

  it("opens at the technique of an open hint, and leaves the hint as it is", async () => {
    const { engine, answer } = engineOf();
    const { n } = tutorial6.puzzle;
    // The corner in the upper left.
    const hint: Hint = {
      kind: "step",
      technique: "two-open-sides",
      reason: { kind: "two-open-sides", cell: 0 },
      marks: [
        [0, "line"],
        [n * (n - 1), "line"],
      ],
    };
    await open({ ...engine, requestHint: () => Promise.resolve(hint) });
    await press("Generate");
    await answer();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    onTestFinished(() => void vi.useRealTimers());
    await press("Hint");
    await act(async () => vi.advanceTimersByTime(HINT_SETTLE_MS));
    await press("Next");
    const panel = () =>
      container.querySelector("[data-slot=hint]")?.textContent;
    const before = panel();
    expect(before).toContain("Step 2 of 2");
    const scrolled = vi.spyOn(Element.prototype, "scrollBy");
    onTestFinished(() => scrolled.mockRestore());
    for (const name of ["About “Two open sides”", "How to play"]) {
      await press(name);
      expect(window()).toBe("How to play");
      expect(scrolled).toHaveBeenCalledTimes(1);
      scrolled.mockClear();
      await press("Got it");
      expect(window()).toBeUndefined();
      expect(panel()).toBe(before);
    }
  });
});
