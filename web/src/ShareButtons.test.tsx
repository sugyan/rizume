// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../players/shared/test-setup";
import ShareButtons from "./ShareButtons";

const TEXT = "💮 Rizume 2026-12-30\nhttps://rizume.app/skyscrapers/2026-12-30";
const DAY = "All three";

const share = vi.fn<Navigator["share"]>();

/** Shows the buttons on a phone, whose pointer is coarse, or on a computer. */
function show(pointer: "coarse" | "fine") {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({ matches: query === `(pointer: ${pointer})` }) as MediaQueryList,
  );
  render(
    <ShareButtons
      texts={[
        { label: "Share your result", text: TEXT },
        { label: "Share all 3", text: DAY },
      ]}
    />,
  );
}

const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

/** The text that a link gives to the site it leads to. */
const given = (name: string) => {
  const { href } = screen.getByRole<HTMLAnchorElement>("link", { name });
  return new URL(href).searchParams.get("text");
};

beforeEach(() => {
  share.mockReset();
  Object.assign(navigator, { share });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("on a phone", () => {
  it("opens the share sheet with the text, which has the link", async () => {
    share.mockResolvedValue();
    show("coarse");
    await press("Share all 3");
    expect(share.mock.calls).toEqual([[{ text: DAY }]]);
    expect(screen.queryByText(DAY)).toBeNull();
  });

  it("does nothing more when the player closes the sheet", async () => {
    share.mockRejectedValue(new DOMException("", "AbortError"));
    show("coarse");
    await press("Share all 3");
    expect(screen.queryByText(DAY)).toBeNull();
  });

  it("shows the text when the sheet doesn't open", async () => {
    share.mockRejectedValue(new DOMException("", "NotAllowedError"));
    show("coarse");
    await press("Share all 3");
    expect(await screen.findByText(DAY)).toBeVisible();
  });
});

describe("on a computer", () => {
  it("shows the text of the button pressed, and hides it again", async () => {
    show("fine");
    await press("Share your result");
    expect(share).not.toHaveBeenCalled();
    expect(screen.getByText(/Rizume 2026-12-30/).textContent).toBe(TEXT);
    await press("Share all 3");
    expect(screen.queryByText(/Rizume 2026-12-30/)).toBeNull();
    expect(screen.getByText(DAY)).toBeVisible();
    await press("Share all 3");
    expect(screen.queryByText(DAY)).toBeNull();
  });

  it("copies the text", async () => {
    show("fine");
    await press("Share your result");
    await press("Copy");
    expect(await navigator.clipboard.readText()).toBe(TEXT);
    expect(screen.getByRole("button", { name: "Copied" })).toBeVisible();
  });

  it("says so when it can't copy", async () => {
    show("fine");
    await press("Share your result");
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error());
    await press("Copy");
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't copy");
  });

  it("hands the text to X and Bluesky", async () => {
    show("fine");
    await press("Share your result");
    expect(given("Post on X")).toBe(TEXT);
    expect(given("Post on Bluesky")).toBe(TEXT);
  });
});
