// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Header, MadeOf } from "./Frame";
import { dialogMessages, frameMessages } from "./messages";
import "./test-setup";

const messages = { ...frameMessages, ...dialogMessages };

describe("Header", () => {
  it("has the name, the difficulty, the rules and the way to a new puzzle", async () => {
    const [onShowHowToPlay, onNewPuzzle] = [vi.fn(), vi.fn()];
    const user = userEvent.setup();
    render(
      <Header
        messages={messages}
        title="Skyscrapers"
        difficulty="Hard"
        onShowHowToPlay={onShowHowToPlay}
        onNewPuzzle={onNewPuzzle}
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Skyscrapers",
    );
    // A screen reader hears what "Hard" is about, and hears it once.
    expect(screen.getByText("Hard")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("Difficulty: Hard")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "How to play" }));
    expect([onShowHowToPlay, onNewPuzzle].map((f) => f.mock.calls)).toEqual([
      [[]],
      [],
    ]);
    await user.click(screen.getByRole("button", { name: "New puzzle" }));
    expect(onNewPuzzle.mock.calls).toEqual([[]]);
  });

  it("leaves out what it isn't given", () => {
    const { rerender, container } = render(
      <Header messages={messages} difficulty="Hard" />,
    );
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<Header messages={messages} onShowHowToPlay={() => {}} />);
    expect(screen.queryByText(/Difficulty/)).toBeNull();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    rerender(<Header messages={messages} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("MadeOf", () => {
  const props = { messages, choices: ["8×8", "Mixed"], seed: "42" };

  it("tells what the form asked for, and the seed", () => {
    const { rerender } = render(<MadeOf {...props} difficulty="Hard" />);
    expect(screen.getByText("8×8 · Mixed · Hard")).toBeVisible();
    rerender(<MadeOf {...props} difficulty={null} />);
    expect(screen.getByText("8×8 · Mixed · Any difficulty")).toBeVisible();
  });

  it("has the seed on its own, wherever the text has it", () => {
    const seedOf = (seed: string) => `The seed, ${seed}, makes it again`;
    render(
      <MadeOf
        {...props}
        messages={{ ...messages, seedOf }}
        difficulty={null}
      />,
    );
    const seed = screen.getByText("42");
    expect(seed).toHaveClass("select-all");
    expect(seed.parentElement).toHaveTextContent(
      "The seed, 42, makes it again",
    );
  });
});
