// @vitest-environment happy-dom
import { fireEvent } from "@testing-library/react";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GenerateResult, SkyscrapersEngine } from "../engine/types";
import { defaultMessages } from "../messages/default-messages";
import { markedMessages, unmarkedWords } from "../testing/marked-messages";
import { PuzzleApp, type PuzzleAppProps } from "./PuzzleApp";

// Lets React know that the updates below are wrapped in act().
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const SOLUTION = [
  [1, 2],
  [2, 1],
];
const GENERATED: GenerateResult = {
  puzzle: {
    n: 2,
    board: SOLUTION.map((row) =>
      row.map(() => ({ value: null, given: false, candidates: new Set() })),
    ),
    clues: { top: [2, 1], bottom: [1, 2], left: [2, 1], right: [1, 2] },
  },
  solution: SOLUTION,
  difficulty: "easy",
};

/** What the engine says when none of its boards has the difficulty asked for. */
const NOT_FOUND =
  "failed to generate puzzle at target difficulty Master after 100 attempts";

function engineOf(
  generatePuzzle: SkyscrapersEngine["generatePuzzle"],
): SkyscrapersEngine {
  return {
    generatePuzzle,
    requestHint: () => Promise.resolve(null),
    randomSeed: () => 7n,
  };
}

let container: HTMLDivElement;
let root: Root;

function render(node: ReactNode) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root.render(node));
}

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

async function click(label: string) {
  const button = Array.from(container.querySelectorAll("button")).find(
    (b) => (b.textContent || b.getAttribute("aria-label")) === label,
  );
  if (!button) throw new Error(`no "${label}" button`);
  await act(async () => button.click());
}

/** The recommended puzzle that the form starts with. */
const BEGINNER = "Beginner 4×4 · Easy";
/** The button that opens the choice of everything by itself. */
const OWN_CHOICE = "Choose size and difficulty";

/** Picks an option of the form by its label. */
function pick(label: string) {
  const option = Array.from(container.querySelectorAll("label")).find(
    (l) => l.textContent === label,
  );
  act(() => option!.querySelector("input")!.click());
}

/** The labels of the options that are picked in the form. */
function picked(): (string | null)[] {
  return Array.from(container.querySelectorAll("label:has(:checked)")).map(
    (label) => label.textContent,
  );
}

function typeSeed(value: string) {
  fireEvent.change(container.querySelector('input[type="text"]')!, {
    target: { value },
  });
}

function alertText(): string | null {
  return container.querySelector('[role="alert"]')?.textContent ?? null;
}

// Opens the engine's puzzle, and fills it in.
async function complete(props: Partial<PuzzleAppProps>) {
  const engine = engineOf(() => Promise.resolve(GENERATED));
  render(
    <PuzzleApp
      engine={engine}
      initialRequest={{ n: 2, seed: 1n }}
      {...props}
    />,
  );
  await act(async () => {}); // The engine answers.
  const cells = container.querySelectorAll<HTMLElement>(
    "div.cell-size.cursor-pointer",
  );
  SOLUTION.flat().forEach((value, i) => {
    act(() => cells[i].click());
    act(() => {
      cells[i].dispatchEvent(
        new KeyboardEvent("keydown", { key: `${value}`, bubbles: true }),
      );
    });
  });
}

describe("PuzzleApp", () => {
  it("tells the host of a completion, and celebrates it unless told not to", async () => {
    let completions = 0;
    const onComplete = () => completions++;

    await complete({ onComplete });
    expect(completions).toBe(1);
    expect(container.querySelectorAll(".cell-rainbow")).toHaveLength(4);

    act(() => root.unmount());
    container.remove();
    await complete({ onComplete, celebrate: false });
    expect(completions).toBe(2);
    expect(container.textContent).toContain("Solved!");
    expect(container.querySelectorAll(".cell-rainbow")).toHaveLength(0);
  });
});

describe("the form", () => {
  it("asks the engine for what is picked, and tells the host", async () => {
    const asked: unknown[] = [];
    const told: unknown[] = [];
    const engine = engineOf((n, seed, difficulty) => {
      asked.push([n, seed, difficulty]);
      return Promise.resolve(GENERATED);
    });
    render(
      <PuzzleApp
        engine={engine}
        onGenerated={(...puzzle) => told.push(puzzle)}
      />,
    );
    expect(picked()).toEqual([BEGINNER]);
    await click("Generate");
    expect(asked).toEqual([[4, 7n, "easy"]]);
    expect(told).toEqual([[4, "7", "easy"]]);
    expect(container.textContent).toContain("Seed: 7");

    // The form comes back with what was picked, and with no seed.
    await click("New puzzle");
    expect(picked()).toEqual([BEGINNER]);
    await click(OWN_CHOICE);
    pick("6×6");
    pick("Any");
    typeSeed("12");
    await click("Generate");
    expect(asked[1]).toEqual([6, 12n, undefined]);
    expect(told[1]).toEqual([6, "12", null]);
    await click("New puzzle");
    expect(picked()).toEqual(["6×6", "Any"]);
    await click("Generate");
    expect(asked[2]).toEqual([6, 7n, undefined]);
  });

  it("recommends a puzzle for each tier", async () => {
    const asked: unknown[] = [];
    const engine = engineOf((n, _seed, difficulty) => {
      asked.push([n, difficulty]);
      return Promise.resolve(GENERATED);
    });
    render(<PuzzleApp engine={engine} />);
    for (const label of [
      BEGINNER,
      "Intermediate 5×5 · Hard",
      "Advanced 6×6 · Expert",
    ]) {
      pick(label);
      expect(picked()).toEqual([label]);
      await click("Generate");
      await click("New puzzle");
    }
    expect(asked).toEqual([
      [4, "easy"],
      [5, "hard"],
      [6, "expert"],
    ]);
  });

  it("tells when no puzzle has the difficulty, with what to do about it", async () => {
    render(
      <PuzzleApp
        engine={engineOf(() => Promise.reject(new Error(NOT_FOUND)))}
      />,
    );
    await click(OWN_CHOICE);
    pick("Master");
    await click("Generate");
    expect(alertText()).toBe(
      "No master puzzle came up. Try again, or choose another difficulty.",
    );
    typeSeed("12");
    expect(alertText()).toBeNull();
    await click("Generate");
    expect(alertText()).toBe(
      "No master puzzle came up for seed 12. Try another seed or another difficulty.",
    );
  });

  it("tells of an engine that fails in another way", async () => {
    const engine = engineOf(() => {
      throw new Error("no engine");
    });
    render(<PuzzleApp engine={engine} />);
    await click("Generate");
    expect(alertText()).toMatch(/^The puzzle could not be generated/);
  });
});

describe("the focus", () => {
  const player = () => container.querySelector("[data-takes-keys]");

  it("goes to the player with the puzzle, where the keys work, and back to the form", async () => {
    render(<PuzzleApp engine={engineOf(() => Promise.resolve(GENERATED))} />);
    await click("Generate");
    expect(document.activeElement).toBe(player());
    fireEvent.keyDown(player()!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(
      container.querySelector("[role=gridcell]"),
    );
    await click("New puzzle");
    expect(document.activeElement!.closest("label")!.textContent).toBe(
      BEGINNER,
    );
  });

  it("goes to a puzzle that comes by itself too", async () => {
    render(
      <PuzzleApp
        engine={engineOf(() => Promise.resolve(GENERATED))}
        initialRequest={{ n: 2, seed: 1n }}
      />,
    );
    await act(async () => {});
    expect(document.activeElement).toBe(player());
  });
});

describe("a puzzle to start with", () => {
  const request = { n: 6, seed: 1n, difficulty: "hard" } as const;

  it("comes without the form, and without a word to the host", async () => {
    const told: unknown[] = [];
    render(
      <PuzzleApp
        engine={engineOf(() => Promise.resolve(GENERATED))}
        initialRequest={request}
        onGenerated={(...puzzle) => told.push(puzzle)}
      />,
    );
    expect(container.querySelector("form")).toBeNull();
    expect(container.textContent).toContain("Preparing the puzzle…");
    await act(async () => {});
    expect(container.textContent).toContain("Seed: 1");
    expect(told).toEqual([]);
  });

  it("gives way to the form when it fails, with what it asked for", async () => {
    render(
      <PuzzleApp
        engine={engineOf(() => Promise.reject(new Error(NOT_FOUND)))}
        initialRequest={request}
      />,
    );
    await act(async () => {});
    expect(alertText()).toContain("for seed 1.");
    expect(picked()).toEqual(["6×6", "Hard"]);
  });

  it("may be of a size that the form doesn't have", async () => {
    render(
      <PuzzleApp
        engine={engineOf(() => Promise.reject(new Error(NOT_FOUND)))}
        initialRequest={{ n: 9, seed: 1n }}
      />,
    );
    await act(async () => {});
    expect(picked()).toEqual(["4×4", "Any"]);
  });

  it("can be given up when it takes long, for the form", async () => {
    vi.useFakeTimers();
    let cleared = 0;
    let signal: AbortSignal | undefined;
    const engine = engineOf((_n, _seed, _difficulty, options) => {
      signal = options?.signal;
      return new Promise(() => {});
    });
    render(
      <PuzzleApp
        engine={engine}
        initialRequest={{ n: 6, seed: 1n }}
        onCleared={() => cleared++}
      />,
    );
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(signal?.aborted).toBe(false);
    await click("Cancel");
    expect(signal?.aborted).toBe(true);
    expect(cleared).toBe(1);
    expect(picked()).toEqual(["6×6", "Any"]);
  });
});

describe("the next puzzle", () => {
  /** Solves a puzzle of a link, and answers the requests that follow by hand. */
  async function solved() {
    const asked: unknown[] = [];
    const told: unknown[] = [];
    let cleared = 0;
    let signal: AbortSignal | undefined;
    let answer!: (result: GenerateResult | Error) => Promise<void>;
    const engine = engineOf((n, seed, difficulty, options) => {
      asked.push([n, seed, difficulty]);
      if (asked.length === 1) return Promise.resolve(GENERATED);
      signal = options?.signal;
      return new Promise((resolve, reject) => {
        answer = (result) =>
          act(async () => {
            if (result instanceof Error) reject(result);
            else resolve(result);
          });
      });
    });
    await complete({
      engine,
      initialRequest: { n: 6, seed: 1n, difficulty: "hard" },
      onGenerated: (...puzzle) => told.push(puzzle),
      onCleared: () => cleared++,
    });
    return {
      asked,
      told,
      cleared: () => cleared,
      aborted: () => signal?.aborted,
      answer: (result: GenerateResult | Error) => answer(result),
    };
  }

  it("has the settings of the one before, and a new seed", async () => {
    const { asked, told, cleared, answer } = await solved();
    await click("Next puzzle");
    expect(asked[1]).toEqual([2, 7n, "hard"]);
    // The solved one stays until it is there.
    expect(container.textContent).toContain("Solved!Generating…");
    await answer(GENERATED);
    expect(container.textContent).not.toContain("Solved!");
    expect(container.textContent).toContain("Seed: 7");
    expect(told).toEqual([[2, "7", "hard"]]);
    expect(cleared()).toBe(0);
  });

  it("starts with automatic candidates if the one before ended with them", async () => {
    const { answer } = await solved();
    const auto = () => container.querySelector<HTMLElement>("[role=switch]")!;
    expect(auto().getAttribute("aria-checked")).toBe("false");
    act(() => auto().click());
    await click("Next puzzle");
    await answer(GENERATED);
    expect(container.textContent).not.toContain("Solved!");
    expect(auto().getAttribute("aria-checked")).toBe("true");
  });

  it("leaves the screen to the form when it takes long, with Cancel", async () => {
    const { told, cleared, aborted } = await solved();
    vi.useFakeTimers();
    await click("Next puzzle");
    await act(() => vi.advanceTimersByTimeAsync(999));
    expect(container.textContent).toContain("Solved!");
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(container.querySelector("form")).not.toBeNull();
    expect(cleared()).toBe(1);
    await click("Cancel");
    expect(aborted()).toBe(true);
    expect(told).toEqual([]);
  });

  it("is reported in the form when it fails", async () => {
    const { cleared, answer } = await solved();
    await click("Next puzzle");
    await answer(new Error("no memory"));
    expect(alertText()).toMatch(/^The puzzle could not be generated/);
    expect(cleared()).toBe(1);
  });

  it("is given up for the form", async () => {
    const { cleared, aborted } = await solved();
    await click("Next puzzle");
    await click("New puzzle");
    expect(aborted()).toBe(true);
    expect(container.querySelector("form")).not.toBeNull();
    expect(cleared()).toBe(1);
  });
});

describe("messages", () => {
  it("are every text of the form, the player and How to play", async () => {
    const expectNoOther = (shown: string) => {
      expect(container.textContent).toContain(shown);
      expect(unmarkedWords(container)).toEqual([]);
    };
    render(
      <PuzzleApp
        engine={engineOf(() => Promise.resolve(GENERATED))}
        messages={markedMessages}
      />,
    );
    expectNoOther("⟦Recommended⟧");
    await click(`⟦${OWN_CHOICE}⟧`);
    expectNoOther("⟦Size⟧");
    await click("⟦How to play⟧");
    expectNoOther("⟦Goal⟧");
    await click("⟦Got it⟧");

    typeSeed("abc");
    await click("⟦Generate⟧");
    expectNoOther("⟦A seed is a whole number");
    typeSeed("");
    await click("⟦Generate⟧");
    expect(container.querySelector("h1")?.textContent).toBe("⟦Skyscrapers⟧");
    expectNoOther("⟦Seed: 7⟧");
    await click("⟦How to play⟧");
    expectNoOther("⟦Goal⟧");
  });

  it("tell a failure on screen anew when they change", async () => {
    // One engine for every render, as the app asks for.
    const engine = engineOf(() => Promise.reject(new Error(NOT_FOUND)));
    render(<PuzzleApp engine={engine} />);
    await click(OWN_CHOICE);
    pick("Master");
    await click("Generate");
    expect(alertText()).toBe(defaultMessages.form.notFound("master", null));

    act(() =>
      root.render(<PuzzleApp engine={engine} messages={markedMessages} />),
    );
    expect(alertText()).toBe(
      markedMessages.form.notFound(markedMessages.difficulties.master, null),
    );
    expect(unmarkedWords(container)).toEqual([]);
  });
});
