// @vitest-environment happy-dom
import { fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HINT_SETTLE_MS, HintPanel, type ShownHint } from "./HintPanel";
import { controlsMessages } from "./messages";
import "./test-setup";
import { settle, wait } from "./test-user";

const onApply = vi.fn<() => void>();
const onAbout = vi.fn<() => void>();
const onClose = vi.fn<() => void>();

const TEXTS = ["Look at row 2.", "The 4 is missing there.", "It goes to R2C3."];

/** A player with a board and a button that opens a hint, and a field of its page. */
function Page({ parts = 2, about = false }) {
  const player = useRef<HTMLDivElement>(null);
  const [part, setPart] = useState<number | null>(null);
  const hint: ShownHint | null =
    part === null
      ? null
      : {
          name: "Hidden single",
          part,
          parts,
          text: <p>{TEXTS[part]}</p>,
          action: { label: "Apply", onPress: onApply },
          about: about ? { label: "About it", onPress: onAbout } : undefined,
        };
  return (
    <>
      <input aria-label="page" />
      <div ref={player}>
        <div data-testid="board" />
        <HintPanel
          messages={controlsMessages}
          hint={hint}
          onPart={setPart}
          onClose={() => {
            onClose();
            setPart(null);
          }}
          player={player}
        />
        <button type="button" onClick={() => setPart(0)}>
          Hint
        </button>
      </div>
    </>
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

const button = (name: string) => screen.getByRole("button", { name });
/** Presses a button at once, or after the moment in which one can take no press. */
const pressAtOnce = (name: string) => fireEvent.click(button(name));
function press(name: string) {
  settle();
  pressAtOnce(name);
}
const region = () => screen.queryByRole("region", { name: "Hint" });
const names = () =>
  [...region()!.querySelectorAll("button")].map(
    (button) => button.getAttribute("aria-label") ?? button.textContent,
  );
const live = () => document.querySelector("[aria-live]")!;
/** What a screen reader hears, element by element. */
const heard = () => [...live().children].map((part) => part.textContent);

describe("a hint", () => {
  it("is not there before it is asked for, but the place where it is read out is", () => {
    render(<Page />);
    expect(region()).toBeNull();
    expect(screen.getAllByRole("button")).toEqual([button("Hint")]);
    const before = live();
    expect(before).toBeEmptyDOMElement();
    pressAtOnce("Hint");
    expect(live()).toBe(before);
    press("Close the hint");
    expect(region()).toBeNull();
    expect(live()).toBe(before);
    expect(before).toBeEmptyDOMElement();
  });

  it("goes on part by part, and back, and ends with what it does on the board", () => {
    render(<Page parts={3} />);
    pressAtOnce("Hint");
    const seen = () => [
      ...region()!.querySelectorAll("h2, [aria-hidden]:not(svg)"),
      ...live().querySelectorAll("p:not(.sr-only)"),
    ];
    const says = () => seen().map((part) => part.textContent);
    expect(says()).toEqual(["Hidden single", "1/3", TEXTS[0]]);
    expect(names()).toEqual(["Next", "Close the hint"]);
    press("Next");
    expect(says()).toEqual(["Hidden single", "2/3", TEXTS[1]]);
    expect(names()).toEqual(["Back", "Next", "Close the hint"]);
    press("Next");
    expect(says()).toEqual(["Hidden single", "3/3", TEXTS[2]]);
    expect(names()).toEqual(["Back", "Apply", "Close the hint"]);
    press("Back");
    expect(says()).toEqual(["Hidden single", "2/3", TEXTS[1]]);
    press("Next");
    expect(onApply).not.toHaveBeenCalled();
    press("Apply");
    expect(onApply).toHaveBeenCalledTimes(1);
  });

  it("is read out with its name, part by part", () => {
    render(<Page />);
    pressAtOnce("Hint");
    expect(heard()).toEqual(["Hidden single", "Step 1 of 2", TEXTS[0]]);
    const [name] = live().children;
    press("Next");
    expect(heard()).toEqual(["Hidden single", "Step 2 of 2", TEXTS[1]]);
    // Only what is new is read out.
    expect(live().contains(name)).toBe(false);
  });

  it("has no count of the parts where there is only one", () => {
    render(<Page parts={1} />);
    pressAtOnce("Hint");
    expect(region()).not.toHaveTextContent("1/1");
    expect(names()).toEqual(["Apply", "Close the hint"]);
    expect(heard()).toEqual(["Hidden single", TEXTS[0]]);
  });

  it("has a name that leads to more about it, if there is more", () => {
    const view = render(<Page />);
    pressAtOnce("Hint");
    expect(screen.getByRole("heading")).not.toContainHTML("button");
    view.unmount();
    render(<Page about />);
    pressAtOnce("Hint");
    expect(screen.getByRole("heading")).toContainElement(button("About it"));
    expect(button("About it")).toHaveTextContent("Hidden single");
    press("About it");
    expect(onAbout).toHaveBeenCalledTimes(1);
    expect(heard()).toContain(TEXTS[0]);
  });

  it("shows the board and then itself, in each part", () => {
    const shown: Element[] = [];
    const scroll = vi
      .spyOn(Element.prototype, "scrollIntoView")
      .mockImplementation(function (this: Element) {
        shown.push(this);
      });
    render(<Page />);
    expect(shown).toEqual([]);
    const both = [screen.getByTestId("board"), live().parentElement];
    pressAtOnce("Hint");
    expect(shown.splice(0)).toEqual(both);
    press("Next");
    expect(shown.splice(0)).toEqual(both);
    press("Close the hint");
    expect(shown).toEqual([]);
    scroll.mockRestore();
  });
});

describe("a press that was meant for something else", () => {
  const settling = () => document.querySelector("[data-settling]") !== null;

  it("does nothing right after the hint has opened", () => {
    render(<Page about />);
    pressAtOnce("Hint");
    for (const name of ["About it", "Next", "Close the hint"]) {
      pressAtOnce(name);
    }
    wait(HINT_SETTLE_MS - 1);
    expect(settling()).toBe(true);
    pressAtOnce("Next");
    expect(onAbout).not.toHaveBeenCalled();
    expect(heard()).toContain(TEXTS[0]);
    wait(1);
    expect(settling()).toBe(false);
    pressAtOnce("Next");
    expect(heard()).toContain(TEXTS[1]);
  });

  it("does nothing right after the button has become another one", () => {
    render(<Page />);
    pressAtOnce("Hint");
    press("Next");
    pressAtOnce("Apply");
    wait(HINT_SETTLE_MS - 1);
    expect(settling()).toBe(true);
    pressAtOnce("Apply");
    expect(onApply).not.toHaveBeenCalled();
    // The others are the same ones as before.
    pressAtOnce("Back");
    pressAtOnce("Next");
    expect(heard()).toContain(TEXTS[1]);
    pressAtOnce("Close the hint");
    expect(region()).toBeNull();
  });

  it("goes on where the button stays the same", () => {
    render(<Page parts={3} />);
    pressAtOnce("Hint");
    press("Next");
    expect(settling()).toBe(false);
    pressAtOnce("Next");
    expect(heard()).toContain(TEXTS[2]);
  });

  it("is none of a key that is held down", () => {
    render(<Page />);
    pressAtOnce("Hint");
    const held = { key: "Enter", repeat: true };
    expect(fireEvent.keyDown(button("Next"), held)).toBe(false);
    expect(fireEvent.keyDown(button("Next"), { key: "Enter" })).toBe(true);
  });
});

describe("the focus", () => {
  it("is on the button that leads on, and comes back when the hint closes", () => {
    render(<Page />);
    button("Hint").focus();
    pressAtOnce("Hint");
    expect(button("Next")).toHaveFocus();
    press("Next");
    expect(button("Apply")).toHaveFocus();
    // The arrow goes with the last step back.
    press("Back");
    expect(button("Next")).toHaveFocus();
    press("Close the hint");
    expect(button("Hint")).toHaveFocus();
  });

  it("comes in if nothing has it, and then has nowhere to go back to", () => {
    render(<Page />);
    pressAtOnce("Hint");
    expect(button("Next")).toHaveFocus();
    press("Close the hint");
    expect(document.body).toHaveFocus();
  });

  it("stays outside of the player", () => {
    render(<Page />);
    const page = screen.getByRole("textbox");
    page.focus();
    pressAtOnce("Hint");
    expect(page).toHaveFocus();
    fireEvent.keyDown(button("Next"), { key: "Escape" });
    expect(region()).toBeNull();
    expect(page).toHaveFocus();
  });

  it("stays where the player has moved it meanwhile", () => {
    render(<Page />);
    button("Hint").focus();
    pressAtOnce("Hint");
    const page = screen.getByRole("textbox");
    page.focus();
    fireEvent.keyDown(button("Next"), { key: "Escape" });
    expect(page).toHaveFocus();
  });
});

describe("Escape", () => {
  it("closes the hint from inside of it, and is marked as used", () => {
    render(<Page />);
    button("Hint").focus();
    pressAtOnce("Hint");
    expect(fireEvent.keyDown(button("Next"), { key: "Escape" })).toBe(false);
    expect(region()).toBeNull();
    expect(button("Hint")).toHaveFocus();
    expect(fireEvent.keyDown(button("Hint"), { key: "Escape" })).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
