// @vitest-environment happy-dom
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { StrictMode } from "react";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { createEngineError } from "../engine/errors";
import type {
  Engine,
  EngineInfo,
  GameInfo,
  GenerateRequest,
  GenerateResult,
} from "../engine/types";
import { defaultMessages } from "../messages";
import { letterSymbols } from "../symbols/letters";
import { createFixtureEngine } from "../testing/fixture-engine";
import { fixtures } from "../testing/fixtures";
import { PuzzleApp, type PuzzleAppProps } from "./PuzzleApp";
import "../../shared/test-setup";

type Generated = NonNullable<PuzzleAppProps["onGenerated"]>;

/** What every request for a puzzle comes with. */
const OPTIONS = { signal: expect.any(AbortSignal) as AbortSignal };

/** The fixture engine with seeds that are handed out in order, and with other parts replaced. */
function engineWith(
  overrides: Partial<Engine> = {},
  ...seeds: string[]
): Engine {
  const upcoming = [...seeds];
  return {
    ...createFixtureEngine({ randomSeed: () => upcoming.shift() ?? "0" }),
    ...overrides,
  };
}

/**
 * An engine that claims to offer the given games. It serves the fixture of
 * the wanted game and size, whatever style and difficulty are asked for.
 */
function offering(...games: GameInfo[]): Engine {
  // Among the 6x6 fixtures, an even seed selects the easy one.
  const engine = createFixtureEngine({ randomSeed: () => "0" });
  return {
    ...engine,
    info: async (): Promise<EngineInfo> => ({
      ...(await engine.info()),
      games,
    }),
    generate: async ({ rules, size, seed, style }) => ({
      ...(await engine.generate({ rules, size, seed })),
      style: style ?? "mixed",
    }),
  };
}

const rich: GameInfo = {
  rules: { hands: 2 },
  sizes: [
    { size: 4, styles: [{ style: "mixed", difficulties: ["easy"] }] },
    {
      size: 6,
      styles: [
        { style: "mixed", difficulties: ["easy", "medium", "hard"] },
        { style: "sign-heavy", difficulties: ["easy", "medium"] },
        { style: "classic", difficulties: ["medium", "hard", "expert"] },
      ],
    },
  ],
};

const threeHands: GameInfo = {
  rules: { hands: 3 },
  sizes: [
    { size: 9, styles: [{ style: "classic", difficulties: ["master"] }] },
  ],
};

/** A promise that the test settles by hand. */
function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function result(
  request: GenerateRequest,
  fixture = fixtures.easy6,
): GenerateResult {
  return {
    puzzle: fixture.puzzle,
    solution: fixture.solution,
    difficulty: fixture.difficulty ?? "easy",
    seed: request.seed,
    style: request.style ?? "mixed",
    stats: { givens: 0, signs: 0, attempts: 1 },
    generatorVersion: 0,
  };
}

function setup(props: Partial<PuzzleAppProps> = {}, strict = false) {
  const user = userEvent.setup();
  const handlers = {
    onGenerated: vi.fn<Generated>(),
    onCleared: vi.fn<() => void>(),
  };
  const app = <PuzzleApp engine={engineWith()} {...handlers} {...props} />;
  const view = render(strict ? <StrictMode>{app}</StrictMode> : app);
  return { user, ...handlers, ...view };
}

function form(): Promise<HTMLElement> {
  return screen.findByRole("form", { name: "New puzzle" });
}

function button(name: string): HTMLElement {
  return screen.getByRole("button", { name });
}

function radio(name: string | RegExp): HTMLInputElement {
  return screen.getByRole("radio", { name });
}

function size(cells: number): HTMLInputElement {
  return radio(`${cells}×${cells}`);
}

/** The button that opens the choice of everything by itself. */
const OWN_CHOICE = "Choose size and difficulty";

/** Waits for the form and opens the choice of everything by itself. */
async function openOwnChoice(user: UserEvent) {
  await form();
  await user.click(button(OWN_CHOICE));
}

/** The labels of the radio buttons of one choice, in order. */
function choices(legend: string): string[] {
  const group = screen.getByRole("group", { name: legend });
  return within(group)
    .getAllByRole("radio")
    .map((input) => {
      // The name of the option, also where a picture is drawn in its place.
      const option = input.closest("label");
      return (option?.querySelector(".sr-only") ?? option)?.textContent ?? "";
    });
}

function seedField(): HTMLInputElement {
  return screen.getByRole("textbox", { name: "Seed" });
}

/** The line under the player: what was asked for, and the seed. */
function madeOf(): (string | null)[] {
  const line = screen.getByText(/ · /).parentElement;
  return Array.from(line?.children ?? [], (part) => part.textContent);
}

/** Solves the 4x4 fixture by clicks alone; `beforeEntry` runs before every cell that it fills. */
async function solveEasy4(
  user: UserEvent,
  beforeEntry: () => void = () => undefined,
) {
  const { puzzle, solution } = fixtures.easy4;
  for (const [row, hands] of solution.entries()) {
    for (const [col, hand] of hands.entries()) {
      if (puzzle.givens[row]?.[col] !== null) continue;
      beforeEntry();
      const name = new RegExp(`^Row ${row + 1}, column ${col + 1},`);
      const cell = screen.getByRole("gridcell", { name });
      // The first click puts rock into the cell and the second one paper.
      for (let clicks = 0; clicks <= hand; clicks++) await user.click(cell);
    }
  }
}

describe("the form", () => {
  it("is built from what the engine offers", async () => {
    const { user } = setup();
    expect(screen.getByRole("status")).toHaveTextContent("Loading…");
    await form();
    expect(screen.queryByText("Loading…")).toBeNull();
    // The form has a place for announcements, which is empty.
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    // The other two recommended puzzles are not among the fixtures.
    expect(choices("Recommended")).toEqual(["Beginner 6×6 · Easy"]);
    expect(radio("Beginner 6×6 · Easy")).toBeChecked();
    expect(screen.queryByRole("group", { name: "Size" })).toBeNull();

    await openOwnChoice(user);
    expect(choices("Size")).toEqual(["4×4", "6×6", "8×8", "10×10"]);
    expect(choices("Clues")).toEqual(["Mixed", "Mostly signs"]);
    expect(choices("Difficulty")).toEqual([
      "Any",
      "Easy",
      "Medium",
      "Expert",
      "Master",
    ]);
    expect(size(6)).toBeChecked();
    expect(radio("Mixed")).toBeChecked();
    // The easiest puzzles are the first ones; any difficulty is a choice of its own.
    expect(radio("Easy")).toBeChecked();
    expect(seedField()).toHaveValue("");
    expect(seedField()).toHaveAccessibleDescription(
      "Optional. The same seed and settings give the same puzzle, though an update may change it.",
    );
    expect(screen.queryByRole("grid")).toBeNull();
  });

  it("offers the choice between games only when there is more than one", async () => {
    const one = setup({ engine: offering(rich) });
    await form();
    expect(screen.queryByRole("group", { name: "Game" })).toBeNull();
    one.unmount();

    const { user } = setup({ engine: offering(rich, threeHands) });
    await form();
    expect(choices("Game")).toEqual([
      "Rock and paper",
      "Rock, paper and scissors",
    ]);
    expect(radio("Rock and paper")).toBeChecked();

    await user.click(radio("Rock, paper and scissors"));
    expect(choices("Size")).toEqual(["9×9"]);
    expect(choices("Clues")).toEqual(["Hands only"]);
    expect(choices("Difficulty")).toEqual(["Any", "Master"]);
  });

  it("shows the hands of a game in place of its name, which assistive technology still reads", async () => {
    setup({ engine: offering(rich, threeHands), symbols: letterSymbols });
    await form();
    const chips = within(screen.getByRole("group", { name: "Game" }))
      .getAllByRole("radio")
      .map((input) => input.closest("label"));
    expect(chips.map((chip) => chip?.title)).toEqual([
      "Rock and paper",
      "Rock, paper and scissors",
    ]);
    const pictures = chips.map((chip) =>
      chip?.querySelector(".guchopa-app-hands"),
    );
    expect(pictures.map((picture) => picture?.textContent)).toEqual([
      "RP",
      "RPS",
    ]);
    for (const picture of pictures)
      expect(picture).toHaveAttribute("aria-hidden", "true");
    // The other choices are read as they are written.
    expect(radio(/^Beginner/).closest("label")).not.toHaveAttribute("title");
  });

  it("settles on what the other game offers, there and back", async () => {
    const generate = vi.fn<Engine["generate"]>(
      () => new Promise(() => undefined),
    );
    const { user } = setup({ engine: engineWith({ generate }) });
    await openOwnChoice(user);
    const [two, three] = ["Rock and paper", "Rock, paper and scissors"];
    const all = () => ["Size", "Clues", "Difficulty"].map(choices);
    const offeredWithTwo = all();
    await user.click(size(8));
    await user.click(radio("Any"));
    await user.click(radio(three));
    // Nine is nearer to eight than six is, and any difficulty is a wish of its own.
    expect(size(9)).toBeChecked();
    expect(radio("Any")).toBeChecked();
    expect(choices("Size")).toEqual(["6×6", "9×9"]);
    await user.click(size(6));
    await user.click(radio("Master"));

    await user.click(radio(two));
    expect(size(6)).toBeChecked();
    expect(radio("Master")).toBeChecked();
    expect(all()).toEqual(offeredWithTwo);
    await user.click(button("Generate"));
    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({
        rules: { hands: 2 },
        size: 6,
        difficulty: "master",
      }),
      OPTIONS,
    );
  });

  it("keeps the tier of a recommended puzzle when the game changes", async () => {
    const generate = vi.fn<Engine["generate"]>(
      () => new Promise(() => undefined),
    );
    const { user } = setup({ engine: engineWith({ generate }) });
    await form();
    await user.click(radio("Rock, paper and scissors"));
    expect(choices("Recommended")).toEqual([
      "Beginner 9×9 · Easy",
      "Intermediate 9×9 · Medium",
      "Advanced 9×9 · Expert",
    ]);
    expect(radio(/^Beginner/)).toBeChecked();
    await user.click(radio(/^Intermediate/));
    await user.click(button("Generate"));
    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({
        rules: { hands: 3 },
        size: 9,
        difficulty: "medium",
        style: "mixed",
      }),
      OPTIONS,
    );

    // This one is not among the fixtures of the other game. The nearest one is.
    await user.click(radio("Rock and paper"));
    expect(radio(/^Beginner/)).not.toBeChecked();
    expect(button(`${OWN_CHOICE} 6×6 · Mixed · Medium`)).toBeInTheDocument();
  });

  it("offers the styles of the size and the difficulties of the size and style", async () => {
    const { user } = setup({ engine: offering(rich) });
    await openOwnChoice(user);
    expect(choices("Clues")).toEqual(["Mixed", "Mostly signs", "Hands only"]);
    expect(choices("Difficulty")).toEqual(["Any", "Easy", "Medium", "Hard"]);

    await user.click(radio("Hands only"));
    expect(choices("Difficulty")).toEqual(["Any", "Medium", "Hard", "Expert"]);

    await user.click(size(4));
    expect(choices("Clues")).toEqual(["Mixed"]);
    expect(choices("Difficulty")).toEqual(["Any", "Easy"]);
  });

  it("keeps the chosen difficulty while it is still offered", async () => {
    const { user } = setup({ engine: offering(rich) });
    await openOwnChoice(user);
    await user.click(radio("Medium"));
    await user.click(radio("Mostly signs"));
    expect(radio("Medium")).toBeChecked();
    await user.click(radio("Hands only"));
    expect(radio("Medium")).toBeChecked();

    // The smallest board has no medium puzzles: the choice falls back for good.
    await user.click(size(4));
    expect(radio("Easy")).toBeChecked();
    await user.click(size(6));
    expect(radio("Easy")).toBeChecked();
    expect(radio("Mixed")).toBeChecked();

    // Down to the hardest puzzles below the chosen ones, and up where none are easier.
    await user.click(radio("Hard"));
    await user.click(radio("Mostly signs"));
    expect(radio("Medium")).toBeChecked();
    await user.click(radio("Easy"));
    await user.click(radio("Hands only"));
    expect(radio("Medium")).toBeChecked();
  });

  it("keeps the choice of any difficulty, which every size and style has", async () => {
    const engine = offering(rich);
    const generate = vi.spyOn(engine, "generate");
    const { user } = setup({ engine });
    await openOwnChoice(user);
    await user.click(radio("Any"));
    await user.click(radio("Hands only"));
    expect(radio("Any")).toBeChecked();
    await user.click(size(4));
    expect(radio("Any")).toBeChecked();
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    expect(generate.mock.calls[0]?.[0]).not.toHaveProperty("difficulty");
    await user.click(button("New puzzle"));
    expect(radio("Any")).toBeChecked();
  });

  it("says so when the engine offers nothing", async () => {
    setup({ engine: offering() });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The puzzle generator offers no puzzles.",
    );
    expect(screen.queryByRole("form")).toBeNull();
  });

  it("offers to ask again when the engine does not say what it offers", async () => {
    const engine = engineWith();
    vi.spyOn(engine, "info").mockRejectedValueOnce(new Error("no worker"));
    const { user } = setup({ engine });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The puzzle generator could not be started.",
    );
    expect(screen.queryByRole("form")).toBeNull();

    await user.click(button("Try again"));
    await form();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("survives an engine that throws instead of rejecting", async () => {
    const engine = engineWith({
      info: () => {
        throw new Error("broken");
      },
    });
    setup({ engine });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "could not be started",
    );
  });

  it("takes the focus when another try starts, and keeps it for the form", async () => {
    const offer = deferred<EngineInfo>();
    const served = engineWith();
    const engine = engineWith();
    vi.spyOn(engine, "info")
      .mockRejectedValueOnce(new Error("no worker"))
      .mockReturnValueOnce(offer.promise);
    const { user, container } = setup({ engine });
    await screen.findByRole("alert");
    button("Try again").focus();
    await user.keyboard("{Enter}");
    // The button is gone; the focus is on the app and not lost to the page.
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(container.firstElementChild).toHaveFocus();

    offer.resolve(await served.info());
    await form();
    expect(container.firstElementChild).toHaveFocus();
    // The next Tab leads into the form.
    await user.tab();
    expect(button("How to play")).toHaveFocus();
  });

  it("opens the rules of the chosen game", async () => {
    const { user } = setup();
    await form();
    await user.click(button("How to play"));
    const dialog = screen.getByRole<HTMLDialogElement>("dialog", {
      name: "How to play",
    });
    expect(dialog.open).toBe(true);
    expect(dialog).toHaveTextContent("Hint explains the next step");
    await user.click(within(dialog).getByRole("button", { name: "Got it" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("form")).toBeInTheDocument();
  });

  it("opens the rules of the three-hand game where that is chosen", async () => {
    const { user } = setup({ engine: offering(rich, threeHands) });
    await form();
    await user.click(radio("Rock, paper and scissors"));
    await user.click(button("How to play"));
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Fill every cell with rock, paper or scissors.",
    );
  });
});

describe("the seed", () => {
  it("goes to the engine as a text, however large it is", async () => {
    const engine = engineWith();
    const generate = vi.spyOn(engine, "generate");
    const { user } = setup({ engine });
    await form();
    await user.type(seedField(), "018446744073709551615");
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    expect(generate.mock.calls[0]?.[0].seed).toBe("18446744073709551615");
  });

  it("is drawn by the engine when the field is empty", async () => {
    const engine = engineWith({}, "41", "42");
    const generate = vi.spyOn(engine, "generate");
    const { user } = setup({ engine });
    await form();
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    expect(generate).toHaveBeenCalledTimes(1);
    const request = {
      rules: { hands: 2 },
      size: 6,
      seed: "41",
      difficulty: "easy",
      style: "mixed",
    };
    expect(generate).toHaveBeenCalledWith(request, OPTIONS);
  });
});

describe("generating", () => {
  it("asks for the chosen settings and shows the puzzle in the player", async () => {
    const engine = engineWith();
    const generate = vi.spyOn(engine, "generate");
    const { user, onGenerated, onCleared } = setup({ engine });
    await openOwnChoice(user);
    await user.click(radio("Medium"));
    await user.type(seedField(), "3");
    await user.click(button("Generate"));

    await screen.findByRole("grid", { name: "Puzzle board, 6 by 6 cells" });
    const request = {
      rules: { hands: 2 },
      size: 6,
      seed: "3",
      difficulty: "medium",
      style: "mixed",
    };
    expect(generate).toHaveBeenCalledWith(request, OPTIONS);
    expect(screen.queryByRole("form")).toBeNull();
    expect(screen.getByText("Difficulty: Medium")).toBeInTheDocument();
    expect(screen.getAllByRole("gridcell", { name: /, given/ })).toHaveLength(
      fixtures.medium6.puzzle.givens.flat().filter((hand) => hand !== null)
        .length,
    );

    expect(onGenerated).toHaveBeenCalledTimes(1);
    const [reported, generated] = onGenerated.mock.calls[0] ?? [];
    expect(reported).toEqual(request);
    expect(generated?.puzzle).toEqual(fixtures.medium6.puzzle);
    expect(generated?.seed).toBe("3");
    expect(onCleared).not.toHaveBeenCalled();
  });

  it("tells under the player which puzzle this is", async () => {
    const { user } = setup({ engine: engineWith({}, "123456789") });
    await form();
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    // The form asks for the game as well where the engine has more than one.
    expect(madeOf()).toEqual([
      "Rock and paper · 6×6 · Mixed · Easy",
      "Seed: 123456789",
    ]);
  });

  it("names the three-hand game under the player and to assistive technology", async () => {
    const { container, user } = setup({ engine: engineWith({}, "7") });
    await form();
    await user.click(radio("Rock, paper and scissors"));
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    expect(madeOf()).toEqual([
      "Rock, paper and scissors · 9×9 · Mixed · Easy",
      "Seed: 7",
    ]);
    expect(container.firstElementChild).toHaveAccessibleName(
      "Puzzle: Three hands, 9×9, Mixed, Easy, seed 7",
    );
  });

  it("names the difficulty that was asked for, next to the one the puzzle has", async () => {
    const engine = offering(rich);
    const { user } = setup({ engine });
    await form();
    await user.click(radio("Intermediate 6×6 · Hard"));
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    // This engine serves an easy puzzle whatever is asked.
    expect(screen.getByText("Difficulty: Easy")).toBeInTheDocument();
    expect(madeOf()[0]).toBe("6×6 · Mixed · Hard");
  });

  it("shows a rating that cannot be asked for, and asks for no difficulty the next time either", async () => {
    // The list of a size and style holds what can be asked for. A puzzle that
    // is made without a difficulty has whatever rating came up.
    const engine = offering(rich);
    const { user, onGenerated, container } = setup({
      engine: {
        ...engine,
        generate: async (request) => ({
          ...(await engine.generate(request)),
          difficulty: "master",
        }),
      },
    });
    await openOwnChoice(user);
    await user.click(size(4));
    expect(choices("Difficulty")).toEqual(["Any", "Easy"]);
    await user.click(radio("Any"));
    await user.click(button("Generate"));
    await screen.findByRole("grid");

    // The badge has the rating; the settings and the request have none.
    expect(screen.getByText("Difficulty: Master")).toBeInTheDocument();
    expect(madeOf()).toEqual(["4×4 · Mixed · Any difficulty", "Seed: 0"]);
    expect(container.firstElementChild).toHaveAccessibleName(
      "Puzzle: 4×4, Mixed, Any difficulty, seed 0",
    );
    expect(onGenerated).toHaveBeenCalledWith(
      { rules: { hands: 2 }, size: 4, seed: "0", style: "mixed" },
      expect.objectContaining({ difficulty: "master" }),
    );

    // The form is as it was: the rating has not become a choice or the chosen one.
    await user.click(button("New puzzle"));
    expect(choices("Difficulty")).toEqual(["Any", "Easy"]);
    expect(radio("Any")).toBeChecked();
  });

  it("gives the player the engine for its hints", async () => {
    const { user } = setup();
    await form();
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    await user.click(button("Hint"));
    const panel = await screen.findByRole("region", { name: "Hint" });
    expect(panel).toHaveTextContent("Pair");
  });

  it("tells the host when the puzzle is solved, and leaves the celebration to it if asked to", async () => {
    const onSolved = vi.fn<NonNullable<PuzzleAppProps["onSolved"]>>();
    const { user, container } = setup({ onSolved, celebrate: false });
    await openOwnChoice(user);
    await user.click(size(4));
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    await solveEasy4(user, () => {
      expect(onSolved).not.toHaveBeenCalled();
    });
    expect(onSolved.mock.calls).toEqual([
      [{ assists: { checks: 0, hints: 0 } }],
    ]);
    const board = container.querySelector(".guchopa-board");
    expect(board).toHaveAttribute("data-solved");
    expect(board).not.toHaveAttribute("data-celebrating");
  });

  it("gives the focus to the player, where the keys work, and back to the form", async () => {
    const { user, container } = setup();
    await form();
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    expect(container.querySelector("[data-takes-keys]")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getAllByRole("gridcell")[0]).toHaveFocus();
    await user.click(button("New puzzle"));
    expect(container.firstElementChild).toHaveFocus();

    // Whoever uses the keys goes on at the first choice of the form.
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    button("New puzzle").focus();
    await user.keyboard("{Enter}");
    expect(screen.getAllByRole("radio", { checked: true })[0]).toHaveFocus();
  });

  it("is named after the puzzle on show", async () => {
    const { user, container } = setup({ engine: engineWith({}, "42") });
    await form();
    expect(container.firstElementChild).toBe(
      screen.getByRole("group", { name: "Puzzles" }),
    );
    await openOwnChoice(user);
    await user.click(radio("Medium"));
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    expect(container.firstElementChild).toHaveAccessibleName(
      "Puzzle: 6×6, Mixed, Medium, seed 42",
    );

    await user.click(button("New puzzle"));
    await form();
    expect(container.firstElementChild).toHaveAccessibleName("Puzzles");
  });

  it("names a puzzle of any difficulty as such", async () => {
    const { container } = setup({
      initialRequest: { rules: { hands: 2 }, size: 6, seed: "7" },
    });
    await screen.findByRole("grid");
    expect(container.firstElementChild).toHaveAccessibleName(
      "Puzzle: 6×6, Mixed, Any difficulty, seed 7",
    );
  });
});

describe("a new puzzle", () => {
  it("returns to the form with the last settings", async () => {
    const { user, onCleared } = setup();
    await openOwnChoice(user);
    await user.click(size(4));
    await user.click(radio("Easy"));
    await user.type(seedField(), "9");
    await user.click(button("Generate"));
    await screen.findByRole("grid", { name: "Puzzle board, 4 by 4 cells" });
    expect(onCleared).not.toHaveBeenCalled();

    await user.click(button("New puzzle"));
    expect(screen.queryByRole("grid")).toBeNull();
    expect(screen.getByRole("form")).toBeInTheDocument();
    expect(onCleared).toHaveBeenCalledTimes(1);
    expect(size(4)).toBeChecked();
    expect(radio("Easy")).toBeChecked();
  });

  it("returns to an empty seed field, so that the next puzzle is another one", async () => {
    const engine = engineWith({}, "77");
    const generate = vi.spyOn(engine, "generate");
    const { user } = setup({ engine });
    await form();
    await user.type(seedField(), "9");
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    // The seed stays on show under the board.
    expect(madeOf()[1]).toBe("Seed: 9");

    await user.click(button("New puzzle"));
    expect(seedField()).toHaveValue("");
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    expect(generate.mock.calls.map(([request]) => request.seed)).toEqual([
      "9",
      "77",
    ]);
  });

  it("keeps the seed of a request that failed", async () => {
    const engine = engineWith({
      generate: () =>
        Promise.reject(createEngineError("target-not-reached", "no luck")),
    });
    const { user } = setup({ engine });
    await form();
    await user.type(seedField(), "9");
    await user.click(button("Generate"));
    await screen.findByRole("alert");
    expect(seedField()).toHaveValue("9");
  });

  it("starts a fresh game, also for the puzzle that was just played", async () => {
    const { user } = setup();
    await form();
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    await user.click(
      screen.getByRole("gridcell", { name: /^Row 1, column 3, empty/ }),
    );
    expect(
      screen.getByRole("gridcell", { name: /^Row 1, column 3, rock/ }),
    ).toBeInTheDocument();

    await user.click(button("New puzzle"));
    // The game has an entry, so the player asks first.
    await user.click(
      within(
        screen.getByRole("dialog", { name: "Leave this puzzle?" }),
      ).getByRole("button", {
        name: "New puzzle",
      }),
    );
    await user.click(button("Generate"));
    expect(
      await screen.findByRole("gridcell", { name: /^Row 1, column 3, empty/ }),
    ).toBeInTheDocument();
  });
});

describe("the next puzzle", () => {
  /** Solves an easy 4x4 puzzle with mixed clues; `generate` makes the puzzles after it. */
  async function solved(generate: Engine["generate"]) {
    const engine = engineWith({}, "8", "9");
    let made = 0;
    const view = setup({
      engine: {
        ...engine,
        generate: (...asked) =>
          made++ === 0 ? engine.generate(...asked) : generate(...asked),
      },
    });
    await openOwnChoice(view.user);
    await view.user.click(size(4));
    await view.user.click(button("Generate"));
    await screen.findByRole("grid");
    await solveEasy4(view.user);
    expect(screen.getByRole("status")).toHaveTextContent("Solved!");
    view.onGenerated.mockClear();
    return view;
  }

  it("has the settings of the one before, and a new seed", async () => {
    const { promise, resolve } = deferred<GenerateResult>();
    const generate = vi.fn<Engine["generate"]>(() => promise);
    const view = await solved(generate);
    const { user, container, onGenerated, onCleared } = view;
    await user.click(button("Next puzzle"));
    const request: GenerateRequest = {
      rules: { hands: 2 },
      size: 4,
      seed: "9",
      style: "mixed",
      difficulty: "easy",
    };
    expect(generate.mock.calls).toEqual([[request, OPTIONS]]);
    // The solved one stays until it is there.
    expect(screen.getByRole("status")).toHaveTextContent("Solved!");
    expect(button("Generating…")).toHaveFocus();

    // It may be the same puzzle again, and starts clean all the same.
    resolve(result(request, fixtures.easy4));
    await waitFor(() => expect(madeOf()[1]).toBe("Seed: 9"));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(button("Undo")).toHaveAttribute("aria-disabled", "true");
    expect(container.querySelector("[data-takes-keys]")).toHaveFocus();
    expect(onGenerated).toHaveBeenCalledTimes(1);
    expect(onGenerated.mock.calls[0]?.[0]).toEqual(request);
    expect(onCleared).not.toHaveBeenCalled();
  });

  it("leaves the screen to the form when it takes long, with Cancel", async () => {
    let signal: AbortSignal | undefined;
    const view = await solved((_request, options) => {
      signal = options?.signal;
      return new Promise(() => undefined);
    });
    const { onGenerated, onCleared } = view;
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });
    fireEvent.click(button("Next puzzle"));
    await act(() => vi.advanceTimersByTimeAsync(999));
    expect(screen.getByRole("grid")).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(screen.queryByRole("grid")).toBeNull();
    expect(size(4)).toBeChecked();
    expect(onCleared).toHaveBeenCalledTimes(1);
    fireEvent.click(button("Cancel"));
    expect(signal?.aborted).toBe(true);
    expect(onGenerated).not.toHaveBeenCalled();
  });

  it("is reported in the form when it fails", async () => {
    const view = await solved(() => Promise.reject(new Error("no memory")));
    await view.user.click(button("Next puzzle"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /^The puzzle could not be generated/,
    );
    expect(size(4)).toBeChecked();
    expect(view.onCleared).toHaveBeenCalledTimes(1);
  });

  it("is given up for the form", async () => {
    let signal: AbortSignal | undefined;
    const view = await solved((_request, options) => {
      signal = options?.signal;
      return new Promise(() => undefined);
    });
    await view.user.click(button("Next puzzle"));
    await waitFor(() => expect(signal).toBeDefined());
    await view.user.click(button("New puzzle"));
    expect(signal?.aborted).toBe(true);
    await form();
    expect(view.onCleared).toHaveBeenCalledTimes(1);
  });
});

describe("a request that fails", () => {
  async function failWith(error: Error, seed = "") {
    const engine = engineWith({ generate: () => Promise.reject(error) });
    const view = setup({ engine });
    await openOwnChoice(view.user);
    await view.user.click(radio("Medium"));
    if (seed !== "") await view.user.type(seedField(), seed);
    await view.user.click(button("Generate"));
    return { ...view, alert: await screen.findByRole("alert") };
  }
  const notReached = createEngineError("target-not-reached", "no luck");

  it("tells when no puzzle has the difficulty, with what to do about it", async () => {
    const drawn = await failWith(notReached);
    expect(drawn.alert).toHaveTextContent(
      "No medium puzzle came up. Try again, or choose another difficulty.",
    );
    expect(drawn.onGenerated).not.toHaveBeenCalled();
    drawn.unmount();

    const typed = await failWith(notReached, "5");
    expect(typed.alert).toHaveTextContent(
      "No medium puzzle came up for seed 5. Try another seed or another difficulty.",
    );
    expect(seedField()).toHaveValue("5");
  });

  it("tells of any other failure in one way", async () => {
    const { alert } = await failWith(
      createEngineError("internal", "the engine says no"),
    );
    expect(alert).toHaveTextContent(/^The puzzle could not be generated/);
  });
});

describe("automatic candidates", () => {
  const candidates = () =>
    screen.getByRole("switch", { name: "Auto candidates" });

  it("are as they were left when the next puzzle comes", async () => {
    const { user } = setup();
    await form();
    await user.click(radio("Rock, paper and scissors"));
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    expect(candidates()).toHaveAttribute("aria-checked", "false");
    await user.click(candidates());

    await user.click(button("New puzzle"));
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    expect(candidates()).toHaveAttribute("aria-checked", "true");

    // A puzzle of the other game in between changes nothing about that.
    await user.click(button("New puzzle"));
    await user.click(radio("Rock and paper"));
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    expect(screen.queryByRole("switch")).toBeNull();
    await user.click(button("New puzzle"));
    await user.click(radio("Rock, paper and scissors"));
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    expect(candidates()).toHaveAttribute("aria-checked", "true");
  });
});

describe("an initial request", () => {
  const initialRequest: GenerateRequest = {
    rules: { hands: 2 },
    size: 6,
    seed: "1",
    difficulty: "medium",
    style: "mixed",
  };

  /** An engine that does not start at the first try. */
  function lateEngine(overrides: Partial<Engine> = {}) {
    const engine = engineWith(overrides);
    let started = false;
    return {
      engine: {
        ...engine,
        info: () =>
          started ? engine.info() : Promise.reject(new Error("no worker")),
      },
      start: () => {
        started = true;
      },
    };
  }

  /** Presses Cancel, which is there after a second. */
  async function cancel(user: UserEvent) {
    await user.click(
      await screen.findByRole("button", { name: "Cancel" }, { timeout: 1500 }),
    );
  }

  it("is generated at once, without the form", async () => {
    const engine = engineWith();
    const generate = vi.spyOn(engine, "generate");
    const { onGenerated } = setup({ engine, initialRequest });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Preparing the puzzle…",
    );
    expect(screen.queryByRole("form")).toBeNull();

    await screen.findByRole("grid");
    expect(screen.queryByRole("form")).toBeNull();
    expect(generate).toHaveBeenCalledTimes(1);
    expect(generate).toHaveBeenCalledWith(initialRequest, OPTIONS);
    expect(screen.getByText("Difficulty: Medium")).toBeInTheDocument();
    expect(onGenerated).toHaveBeenCalledTimes(1);
    expect(onGenerated.mock.calls[0]?.[0]).toEqual(initialRequest);
  });

  it("is generated exactly once in strict mode", async () => {
    const engine = engineWith();
    const generate = vi.spyOn(engine, "generate");
    const { onGenerated } = setup({ engine, initialRequest }, true);
    await screen.findByRole("grid");
    // Let anything that is still on its way arrive.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(generate).toHaveBeenCalledTimes(1);
    expect(onGenerated).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole("grid")).toHaveLength(1);
  });

  it("gives the focus to the player when its puzzle appears", async () => {
    const { container } = setup({ initialRequest });
    await screen.findByRole("grid");
    expect(container.querySelector("[data-takes-keys]")).toHaveFocus();
  });

  it("is not generated again when the property changes later", async () => {
    const engine = engineWith();
    const generate = vi.spyOn(engine, "generate");
    const { rerender } = setup({ engine, initialRequest });
    await screen.findByRole("grid");
    rerender(
      <PuzzleApp
        engine={engine}
        initialRequest={{ ...initialRequest, seed: "2" }}
      />,
    );
    rerender(<PuzzleApp engine={engine} initialRequest={null} />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(generate).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("grid")).toBeInTheDocument();
  });

  it("leaves its settings in the form, and the seed field empty", async () => {
    const { user } = setup({
      initialRequest: { ...initialRequest, size: 4, difficulty: "easy" },
    });
    await screen.findByRole("grid", { name: "Puzzle board, 4 by 4 cells" });
    await user.click(button("New puzzle"));
    expect(size(4)).toBeChecked();
    expect(radio("Easy")).toBeChecked();
    expect(seedField()).toHaveValue("");
  });

  it("waits for the engine to say what it offers", async () => {
    const offer = deferred<EngineInfo>();
    const served = engineWith();
    const engine = engineWith({ info: () => offer.promise });
    const generate = vi.spyOn(engine, "generate");
    setup({ engine, initialRequest });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Preparing the puzzle…",
    );
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(generate).not.toHaveBeenCalled();

    offer.resolve(await served.info());
    await screen.findByRole("grid");
    expect(generate).toHaveBeenCalledTimes(1);
    expect(generate).toHaveBeenCalledWith(initialRequest, OPTIONS);
  });

  it("gives way to the nearest request that the engine offers, with its seed", async () => {
    const engine = engineWith();
    const generate = vi.spyOn(engine, "generate");
    // The fixtures have no hard puzzle of this size.
    const { user, onGenerated, onCleared } = setup({
      engine,
      initialRequest: {
        rules: { hands: 2 },
        size: 4,
        seed: "8",
        difficulty: "hard",
      },
    });
    await screen.findByRole("grid", { name: "Puzzle board, 4 by 4 cells" });
    const nearest = {
      rules: { hands: 2 },
      size: 4,
      seed: "8",
      difficulty: "easy",
      style: "mixed",
    };
    expect(generate).toHaveBeenCalledTimes(1);
    expect(generate).toHaveBeenCalledWith(nearest, OPTIONS);
    expect(onGenerated).toHaveBeenCalledTimes(1);
    expect(onGenerated.mock.calls[0]?.[0]).toEqual(nearest);
    expect(onCleared).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(madeOf()[1]).toBe("Seed: 8");

    // The form shows what was generated, not what was asked for.
    await user.click(button("New puzzle"));
    expect(size(4)).toBeChecked();
    expect(radio("Easy")).toBeChecked();
  });

  it("asks for no difficulty where it names none, and neither does the form after it", async () => {
    const engine = engineWith();
    const generate = vi.spyOn(engine, "generate");
    const unnamed: GenerateRequest = {
      rules: { hands: 2 },
      size: 6,
      seed: "1",
    };
    const { user, onGenerated } = setup({ engine, initialRequest: unnamed });
    await screen.findByRole("grid");
    // A link that was made without a difficulty leads to the puzzle that it always led to.
    const request = { ...unnamed, style: "mixed" };
    expect(generate).toHaveBeenCalledWith(request, OPTIONS);
    expect(onGenerated.mock.calls[0]?.[0]).toEqual(request);
    expect(screen.getByText("Difficulty: Medium")).toBeInTheDocument();
    await user.click(button("New puzzle"));
    expect(radio("Any")).toBeChecked();
  });

  it("gives way to another size and another game where its own are not offered", async () => {
    const engine = offering(rich);
    const generate = vi.spyOn(engine, "generate");
    const { onGenerated } = setup({
      engine,
      initialRequest: {
        rules: { hands: 3 },
        size: 9,
        seed: "3",
        style: "classic",
      },
    });
    await screen.findByRole("grid", { name: "Puzzle board, 6 by 6 cells" });
    const nearest = {
      rules: { hands: 2 },
      size: 6,
      seed: "3",
      style: "classic",
    };
    expect(generate).toHaveBeenCalledWith(nearest, OPTIONS);
    expect(onGenerated.mock.calls[0]?.[0]).toEqual(nearest);
  });

  it("is not generated by an engine that offers nothing", async () => {
    const engine = offering();
    const generate = vi.spyOn(engine, "generate");
    const { onGenerated } = setup({ engine, initialRequest });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The puzzle generator offers no puzzles.",
    );
    expect(generate).not.toHaveBeenCalled();
    expect(onGenerated).not.toHaveBeenCalled();
  });

  it.each(["a double click", "Enter pressed twice"])(
    "is not cancelled by %s on the button that tries again",
    async (how) => {
      const pending = deferred<GenerateResult>();
      const { engine, start } = lateEngine({ generate: () => pending.promise });
      const { user, container, onGenerated, onCleared } = setup({
        engine,
        initialRequest,
      });
      await screen.findByRole("alert");
      const retry = button("Try again");
      start();
      if (how === "a double click") {
        await user.dblClick(retry);
      } else {
        retry.focus();
        await user.keyboard("{Enter}{Enter}");
      }
      // The button did not turn into the one that cancels: it is gone, and the next one is not there yet.
      expect(retry).not.toBeInTheDocument();
      expect(screen.queryByRole("button")).toBeNull();
      expect(container.firstElementChild).toHaveFocus();
      expect(screen.getByRole("status")).toHaveTextContent(
        "Preparing the puzzle…",
      );

      pending.resolve(result(initialRequest));
      await screen.findByRole("grid");
      expect(onGenerated).toHaveBeenCalledTimes(1);
      expect(onCleared).not.toHaveBeenCalled();
    },
  );

  it("is generated after all when the engine starts at the second try", async () => {
    const { engine, start } = lateEngine();
    const generate = vi.spyOn(engine, "generate");
    const { user, onGenerated, onCleared } = setup({ engine, initialRequest });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The puzzle generator could not be started.",
    );
    expect(screen.queryByRole("status")).toBeNull();
    expect(generate).not.toHaveBeenCalled();

    start();
    await user.click(button("Try again"));
    await screen.findByRole("grid");
    expect(screen.queryByRole("form")).toBeNull();
    expect(generate).toHaveBeenCalledTimes(1);
    expect(generate).toHaveBeenCalledWith(initialRequest, OPTIONS);
    expect(onGenerated).toHaveBeenCalledTimes(1);
    expect(onCleared).not.toHaveBeenCalled();
  });

  it("shows the form with the reason when it fails", async () => {
    const engine = engineWith();
    vi.spyOn(engine, "generate").mockRejectedValueOnce(
      createEngineError("internal", "the engine says no"),
    );
    const { onGenerated, onCleared } = setup({ engine, initialRequest });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The puzzle could not be generated.",
    );
    await form();
    expect(size(6)).toBeChecked();
    expect(radio("Medium")).toBeChecked();
    expect(onGenerated).not.toHaveBeenCalled();
    expect(onCleared).not.toHaveBeenCalled();
  });

  it("names its seed when no puzzle of the difficulty came up", async () => {
    const engine = engineWith();
    vi.spyOn(engine, "generate").mockRejectedValueOnce(
      createEngineError("target-not-reached", "the budget is used up"),
    );
    setup({ engine, initialRequest });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No medium puzzle came up for seed 1. Try another seed or another difficulty.",
    );
  });

  it("can be cancelled before the engine has said what it offers", async () => {
    const offer = deferred<EngineInfo>();
    const served = engineWith();
    const engine = engineWith({ info: () => offer.promise });
    const generate = vi.spyOn(engine, "generate");
    const { user, container, onCleared } = setup({ engine, initialRequest });
    await cancel(user);
    expect(onCleared).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent("Loading…");
    // The button is gone; the focus is on the app.
    expect(container.firstElementChild).toHaveFocus();

    offer.resolve(await served.info());
    await form();
    expect(radio("Medium")).toBeChecked();
    expect(generate).not.toHaveBeenCalled();
  });

  it("can be cancelled, which leads to the form", async () => {
    const pending = deferred<GenerateResult>();
    const engine = engineWith();
    const generate = vi
      .spyOn(engine, "generate")
      .mockReturnValue(pending.promise);
    const { user, onGenerated, onCleared } = setup({ engine, initialRequest });
    await cancel(user);
    await form();
    expect(generate.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
    expect(onCleared).toHaveBeenCalledTimes(1);
    expect(radio("Medium")).toBeChecked();

    // The answer of the engine arrives after all and is dropped.
    pending.resolve(result(initialRequest));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByRole("grid")).toBeNull();
    expect(onGenerated).not.toHaveBeenCalled();
  });
});

describe("presentation", () => {
  it("is the themed root and passes on class and theme", async () => {
    const { container } = setup({
      className: "mine",
      theme: "dark",
      initialRequest: null,
    });
    await form();
    const root = container.firstElementChild;
    expect(root).toHaveClass("guchopa-player", "guchopa-app", "mine");
    expect(root).toHaveAttribute("data-theme", "dark");
    expect(container.querySelectorAll(".guchopa-player")).toHaveLength(1);
  });

  it("keeps the player in its own root", async () => {
    const { user, container } = setup();
    await form();
    await user.click(button("Generate"));
    await screen.findByRole("grid");
    expect(container.querySelectorAll(".guchopa-player")).toHaveLength(1);
    expect(
      container.querySelector(".guchopa-app > .guchopa-game"),
    ).not.toBeNull();
  });

  it("uses the symbols and the messages it is given", async () => {
    const messages = {
      ...defaultMessages,
      form: {
        ...defaultMessages.form,
        title: "Neues Rätsel",
        generate: "Erzeugen",
      },
    };
    const { user } = setup({
      engine: offering(rich, threeHands),
      symbols: letterSymbols,
      messages,
    });
    await screen.findByRole("form", { name: "Neues Rätsel" });
    const [rock, paper] = letterSymbols.hands;
    expect(choices("Game")[0]?.toLowerCase()).toBe(
      `${rock.label} and ${paper.label}`.toLowerCase(),
    );
    await user.click(button("Erzeugen"));
    await screen.findByRole("grid");
    expect(
      screen.getAllByRole("gridcell", {
        name: new RegExp(`, ${rock.label}, given`),
      }).length,
    ).toBeGreaterThan(0);
  });
});
