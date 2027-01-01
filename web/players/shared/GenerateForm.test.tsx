// @vitest-environment happy-dom
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DIFFICULTIES, type Difficulty } from "./difficulty";
import {
  Choice,
  DifficultyChoice,
  GenerateForm,
  Notice,
  PresetChoice,
  SizeChoice,
} from "./GenerateForm";
import {
  dialogMessages,
  difficultyNames,
  formMessages,
  frameMessages,
  type FormMessages,
} from "./messages";
import type { Preset } from "./preset";
import { MAX_SEED } from "./seed";
import { SLOW_MS, useGenerator } from "./use-generator";
import "./test-setup";

interface Asked {
  size: number;
  difficulty: Difficulty | null;
  seed: bigint | null;
  /** Whether it is for one of the host's own puzzles. */
  own?: true;
}

/** An engine that answers when the test says so. */
let asked: Asked[];
let answer: () => Promise<void>;
let fail: () => Promise<void>;

function generate(request: Asked): Promise<void> {
  asked.push(request);
  return new Promise((resolve, reject) => {
    answer = () => act(async () => resolve());
    fail = () => act(async () => reject(new Error("the engine's own words")));
  });
}

/** The start screen of a player, without anything of a genre's own. */
function Start({
  onShowHowToPlay = () => {},
  form = formMessages,
  presets = [],
  first = 4,
  own,
}: {
  onShowHowToPlay?: () => void;
  form?: FormMessages;
  presets?: readonly Preset[];
  /** The size that is picked at first. */
  first?: number;
  /** What the form of a host with puzzles of its own says of them. */
  own?: { label: string; note: string };
}) {
  const [size, setSize] = useState(first);
  const [difficulty, setDifficulty] = useState<Difficulty | null>("easy");
  const generator = useGenerator({ generate, onGenerated: () => {} });
  const messages = { ...dialogMessages, ...frameMessages, form };
  return (
    <GenerateForm
      messages={messages}
      generator={generator}
      problem={generator.failed && form.failed}
      onGenerate={(seed) => generator.start({ size, difficulty, seed })}
      ready={
        own && {
          ...own,
          onPlay: () =>
            generator.start({ size, difficulty, seed: null, own: true }),
        }
      }
      onShowHowToPlay={onShowHowToPlay}
    >
      <PresetChoice
        messages={messages}
        names={difficultyNames}
        presets={presets}
        value={presets.find(
          (preset) => preset.size === size && preset.difficulty === difficulty,
        )}
        onChange={(preset) => {
          setSize(preset.size);
          setDifficulty(preset.difficulty);
        }}
        picked={[
          [form.sizeName(size)],
          difficulty && difficultyNames[difficulty],
        ]}
      >
        <SizeChoice
          messages={messages}
          sizes={[4, 5, 10]}
          value={size}
          onChange={setSize}
        />
        <DifficultyChoice
          messages={messages}
          names={difficultyNames}
          difficulties={DIFFICULTIES}
          value={difficulty}
          onChange={setDifficulty}
        />
      </PresetChoice>
    </GenerateForm>
  );
}

function start(props: Parameters<typeof Start>[0] = {}) {
  asked = [];
  return render(<Start {...props} />);
}

const radio = (name: string) => screen.getByRole("radio", { name });
const button = (name: string) => screen.getByRole("button", { name });
const seedField = () => screen.getByRole("textbox", { name: "Seed" });

/** The names of the options of a choice, and of the one that is picked. */
function optionsOf(name: string) {
  const options = Array.from(
    screen
      .getByRole("group", { name })
      .querySelectorAll<HTMLInputElement>("input"),
  );
  const nameOf = (option: HTMLInputElement) => option.labels![0].textContent;
  return {
    all: options.map(nameOf),
    picked: options.filter((option) => option.checked).map(nameOf),
  };
}

async function type(text: string) {
  await userEvent.clear(seedField());
  await userEvent.type(seedField(), text);
}

describe("the recommended puzzles", () => {
  const presets: Preset[] = [
    { tier: "beginner", size: 4, difficulty: "easy" },
    { tier: "advanced", size: 5, difficulty: "expert" },
  ];
  const beginner = "Beginner 4×4 · Easy";
  const advanced = "Advanced 5×5 · Expert";
  const own = "Choose size and difficulty";
  const ownChoice = () => screen.queryByRole("group", { name: "Size" });

  it("are all there is to choose at first, each with a size and a difficulty", async () => {
    start({ presets });
    expect(optionsOf("Recommended")).toEqual({
      all: [beginner, advanced],
      picked: [beginner],
    });
    expect(button(own)).toHaveAttribute("aria-expanded", "false");
    expect(ownChoice()).toBeNull();

    await userEvent.click(radio(advanced));
    expect(optionsOf("Recommended").picked).toEqual([advanced]);
    await userEvent.click(button("Generate"));
    expect(asked).toEqual([{ size: 5, difficulty: "expert", seed: null }]);
  });

  it("go along with the rest, both ways", async () => {
    start({ presets });
    await userEvent.click(button(own));
    expect(button(own)).toHaveAttribute("aria-expanded", "true");
    expect(optionsOf("Size").picked).toEqual(["4×4"]);
    await userEvent.click(radio(advanced));
    expect(optionsOf("Size").picked).toEqual(["5×5"]);
    expect(optionsOf("Difficulty").picked).toEqual(["Expert"]);

    await userEvent.click(radio("Any"));
    expect(optionsOf("Recommended").picked).toEqual([]);
    await userEvent.click(radio("Expert"));
    expect(optionsOf("Recommended").picked).toEqual([advanced]);
  });

  it("leave in sight what else is picked when the rest is closed", async () => {
    start({ presets });
    await userEvent.click(button(own));
    await userEvent.click(radio("10×10"));
    await userEvent.click(button(own));
    expect(ownChoice()).toBeNull();
    const closed = button(`${own} 10×10 · Easy`);
    expect(closed).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(button("Generate"));
    expect(asked).toEqual([{ size: 10, difficulty: "easy", seed: null }]);

    await userEvent.click(radio(beginner));
    expect(closed).toHaveAccessibleName(own);
  });

  it("start with the rest open where something else is picked", () => {
    start({ presets, first: 10 });
    expect(optionsOf("Recommended").picked).toEqual([]);
    expect(button(own)).toHaveAttribute("aria-expanded", "true");
    expect(optionsOf("Size").picked).toEqual(["10×10"]);
  });

  it("leave a request alone while the rest is opened and closed", async () => {
    start({ presets });
    await userEvent.click(button("Generate"));
    await userEvent.click(button(own));
    await userEvent.click(button(own));
    expect(button("Generating…")).toHaveAttribute("aria-busy", "true");
    await userEvent.click(radio(advanced));
    expect(button("Generate")).not.toHaveAttribute("aria-busy");
  });

  it("leave no trace where there are none", () => {
    start();
    expect(screen.queryByRole("group", { name: "Recommended" })).toBeNull();
    expect(screen.queryByRole("button", { name: own })).toBeNull();
    expect(ownChoice()).not.toBeNull();
  });
});

describe("the choices", () => {
  it("have all their options in sight, and name the picked one", async () => {
    start();
    expect(optionsOf("Size")).toEqual({
      all: ["4×4", "5×5", "10×10"],
      picked: ["4×4"],
    });
    expect(optionsOf("Difficulty")).toEqual({
      all: ["Any", "Easy", "Medium", "Hard", "Expert", "Master"],
      picked: ["Easy"],
    });

    await userEvent.click(radio("10×10"));
    await userEvent.click(radio("Any"));
    expect(optionsOf("Size").picked).toEqual(["10×10"]);
    expect(optionsOf("Difficulty").picked).toEqual(["Any"]);

    await userEvent.click(button("Generate"));
    expect(asked).toEqual([{ size: 10, difficulty: null, seed: null }]);
  });

  it("can show a picture, which has the label as its name", () => {
    const onChange = vi.fn<(value: string) => void>();
    render(
      <Choice
        legend="Game"
        options={[
          { value: "two", label: "Rock and paper", picture: <svg /> },
          { value: "three", label: "All three" },
        ]}
        value="three"
        onChange={onChange}
      />,
    );
    const option = radio("Rock and paper");
    expect(option.closest("label")).toHaveAttribute("title", "Rock and paper");
    expect(option.closest("label")!.querySelector("svg")).not.toBeNull();
    // A label that can be read needs no other one over it.
    expect(radio("All three").closest("label")).not.toHaveAttribute("title");
    fireEvent.click(option);
    expect(onChange).toHaveBeenCalledWith("two");
  });
});

describe("the seed", () => {
  it("can be as large as the text about a wrong one says", () => {
    expect(formMessages.seedInvalid).toContain(` ${MAX_SEED}.`);
  });

  it.each([
    ["42", 42n],
    [" 0042 ", 42n],
    ["１２", 12n],
    [String(MAX_SEED), MAX_SEED],
    ["   ", null],
  ])("is taken from the field: %j", async (text, seed) => {
    start();
    await type(text);
    await userEvent.click(button("Generate"));
    expect(asked.map((request) => request.seed)).toEqual([seed]);
  });

  it.each(["abc", "-1", "1.5", "18446744073709551616"])(
    "is refused in words, until it is changed: %j",
    async (text) => {
      start();
      await type(text);
      // Nobody is told off in the middle of a number.
      expect(screen.queryByRole("alert")).toBeNull();
      expect(seedField()).toHaveAccessibleDescription(formMessages.seedHelp);

      await userEvent.click(button("Generate"));
      expect(asked).toEqual([]);
      expect(screen.getByRole("alert")).toHaveTextContent(
        formMessages.seedInvalid,
      );
      expect(screen.queryByText(formMessages.seedHelp)).toBeNull();
      expect(seedField()).toBeInvalid();
      expect(seedField()).toHaveAccessibleDescription(formMessages.seedInvalid);
      expect(seedField()).toHaveFocus();

      await type("7");
      expect(screen.queryByRole("alert")).toBeNull();
      expect(seedField()).toBeValid();
      await userEvent.click(button("Generate"));
      expect(asked).toHaveLength(1);
    },
  );

  it("sends the form with Enter, but not with the one that ends a conversion", async () => {
    start();
    await type("7");
    fireEvent.keyDown(seedField(), { key: "Enter", isComposing: true });
    await act(async () => {});
    expect(asked).toEqual([]);
    await userEvent.type(seedField(), "{Enter}");
    expect(asked).toHaveLength(1);
  });
});

it("needs no submit event, which a page in a sandboxed frame does not have", async () => {
  start();
  const form = screen.getByRole("form", { name: "New puzzle" });
  // An event that is not stopped would load the page anew.
  expect(fireEvent.submit(form)).toBe(false);
  expect(form.querySelector('[type="submit"]')).toBeNull();
  await userEvent.click(button("Generate"));
  expect(asked).toHaveLength(1);
});

it("opens How to play", async () => {
  const onShowHowToPlay = vi.fn<() => void>();
  start({ onShowHowToPlay });
  await userEvent.click(button("How to play"));
  expect(onShowHowToPlay).toHaveBeenCalledTimes(1);
});

describe("while the engine works", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  /** Without the timers of `userEvent`, which stand still here. */
  const press = async (name: string) => {
    button(name).focus();
    fireEvent.click(button(name));
    await act(async () => {});
  };

  it("says so on its button, which takes no second request", async () => {
    start();
    await userEvent.click(button("Generate"));
    const busy = button("Generating…");
    expect(busy).toHaveAttribute("aria-busy", "true");
    expect(busy).toHaveAttribute("aria-disabled", "true");
    // A button that is taken away from under the keyboard loses the focus.
    expect(busy).toHaveFocus();
    await userEvent.click(busy);
    await userEvent.type(seedField(), "{Enter}");
    expect(asked).toHaveLength(1);

    await answer();
    expect(button("Generate")).not.toHaveAttribute("aria-busy");
  });

  it("offers a way out after a second, and says then that it works", async () => {
    vi.useFakeTimers();
    start();
    await press("Generate");
    await wait(SLOW_MS - 1);
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await wait(1);
    expect(screen.getByRole("status")).toHaveTextContent("Generating…");

    await press("Cancel");
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(button("Generate")).toHaveFocus();
    await press("Generate");
    expect(asked).toHaveLength(2);
  });

  it.each([
    ["a choice", () => userEvent.click(radio("5×5"))],
    ["the seed", () => userEvent.type(seedField(), "7")],
  ])("gives the request up when %s changes", async (_, change) => {
    start();
    await userEvent.click(button("Generate"));
    await change();
    expect(button("Generate")).not.toHaveAttribute("aria-busy");
    await userEvent.click(button("Generate"));
    expect(asked).toHaveLength(2);
  });
});

describe("the button for a puzzle that the host has already", () => {
  const own = { label: "Play", note: "Play gives a puzzle that is there." };

  it("comes before the one that generates a puzzle, and is what Enter presses", async () => {
    start({ own });
    expect(screen.getByText(own.note)).toBeVisible();
    const buttons = screen.getAllByRole("button");
    expect(buttons.slice(-2)).toEqual([button("Play"), button("Generate")]);

    await userEvent.click(button("Play"));
    await answer();
    await userEvent.type(seedField(), "{Enter}");
    await answer();
    await userEvent.click(button("Generate"));
    expect(asked.map(({ own }) => own)).toEqual([true, true, undefined]);
  });

  it("generates the puzzle of a seed", async () => {
    start({ own });
    await type("7");
    await userEvent.click(button("Play"));
    expect(asked).toEqual([{ size: 4, difficulty: "easy", seed: 7n }]);
  });

  it.each([
    ["Play", "Generate"],
    ["Generate", "Play"],
  ])("leaves it to %s to say that it is busy", async (pressed, other) => {
    start({ own });
    await userEvent.click(button(pressed));
    expect(button("Generating…")).toHaveAttribute("aria-busy", "true");
    expect(button("Generating…")).toHaveFocus();
    expect(button(other)).not.toHaveAttribute("aria-busy");
    expect(button(other)).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(button(other));
    expect(asked).toHaveLength(1);
  });
});

describe("a failure", () => {
  it("is told in place of the text under the seed, until something changes", async () => {
    start();
    await userEvent.click(button("Generate"));
    await fail();
    expect(screen.getByRole("alert")).toHaveTextContent(formMessages.failed);
    expect(screen.queryByText(formMessages.seedHelp)).toBeNull();
    // It isn't the seed that is wrong.
    expect(seedField()).toBeValid();

    await userEvent.click(radio("Hard"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText(formMessages.seedHelp)).toBeVisible();
  });

  it("is forgotten while the engine tries again", async () => {
    start();
    await userEvent.click(button("Generate"));
    await fail();
    await userEvent.click(button("Generate"));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("changes its words with the language", async () => {
    const { rerender } = start();
    await userEvent.click(button("Generate"));
    await fail();
    rerender(<Start form={{ ...formMessages, failed: "Das ging schief." }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Das ging schief.");
  });
});

describe("Notice", () => {
  it("is a status, with a button when there is something to do", async () => {
    const onPress = vi.fn<() => void>();
    const { rerender } = render(<Notice button={false}>Preparing…</Notice>);
    expect(screen.getByRole("status")).toHaveTextContent("Preparing…");
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<Notice button={{ label: "Cancel", onPress }}>Preparing…</Notice>);
    await userEvent.click(button("Cancel"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("is an alert when something went wrong", () => {
    render(<Notice alert>There is no engine.</Notice>);
    expect(screen.getByRole("alert")).toHaveTextContent("There is no engine.");
  });
});
