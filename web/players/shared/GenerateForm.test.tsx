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
  SizeChoice,
} from "./GenerateForm";
import {
  dialogMessages,
  difficultyNames,
  formMessages,
  type FormMessages,
} from "./messages";
import { MAX_SEED } from "./seed";
import { SLOW_MS, useGenerator } from "./use-generator";
import "./test-setup";

interface Asked {
  size: number;
  difficulty: Difficulty | null;
  seed: bigint | null;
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
}: {
  onShowHowToPlay?: () => void;
  form?: FormMessages;
}) {
  const [size, setSize] = useState(4);
  const [difficulty, setDifficulty] = useState<Difficulty | null>("easy");
  const generator = useGenerator({ generate, onGenerated: () => {} });
  const messages = { ...dialogMessages, form };
  return (
    <GenerateForm
      messages={messages}
      generator={generator}
      problem={generator.failed && form.failed}
      onGenerate={(seed) => generator.start({ size, difficulty, seed })}
      onShowHowToPlay={onShowHowToPlay}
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
