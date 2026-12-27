// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode, type ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConfirmDialog, HelpDialog } from "./Dialog";
import { dialogMessages } from "./messages";
import "./test-setup";

function ask(
  overrides: Partial<ComponentProps<typeof ConfirmDialog>> = {},
  options?: Parameters<typeof render>[1],
) {
  const props = {
    title: "Reset the puzzle?",
    message: "All your entries will be removed.",
    confirmLabel: "Reset",
    cancelLabel: "Cancel",
    onConfirm: vi.fn<() => void>(),
    onCancel: vi.fn<() => void>(),
    ...overrides,
  };
  return { ...props, ...render(<ConfirmDialog {...props} />, options) };
}

function explain(options?: Parameters<typeof render>[1]) {
  const onClose = vi.fn<() => void>();
  const view = render(
    <HelpDialog messages={dialogMessages} onClose={onClose}>
      <p>Draw one loop.</p>
    </HelpDialog>,
    options,
  );
  return { onClose, ...view };
}

function dialog(): HTMLDialogElement {
  return screen.getByRole<HTMLDialogElement>("dialog");
}

function button(name: string): HTMLElement {
  return screen.getByRole("button", { name });
}

/** Sends a key to an element. Returns whether it was marked as used. */
function marks(target: Element, key: string): boolean {
  return !fireEvent.keyDown(target, { key });
}

describe("ConfirmDialog", () => {
  it("opens as a modal dialog that is named and described by its text", () => {
    ask();
    expect(dialog().open).toBe(true);
    expect(dialog()).toHaveAccessibleName("Reset the puzzle?");
    expect(dialog()).toHaveAccessibleDescription(
      "All your entries will be removed.",
    );
  });

  it("starts on the answer that throws nothing away", () => {
    ask();
    expect(button("Cancel")).toHaveFocus();
  });

  it("confirms", async () => {
    const { onConfirm, onCancel } = ask();
    await userEvent.click(button("Reset"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("cancels with its button", async () => {
    const { onConfirm, onCancel } = ask();
    await userEvent.click(button("Cancel"));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("cancels when the browser closes it", () => {
    const { onConfirm, onCancel } = ask();
    dialog().close();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("stays open and answers once in strict mode", async () => {
    const { onConfirm, onCancel } = ask({}, { wrapper: StrictMode });
    expect(dialog().open).toBe(true);
    expect(onCancel).not.toHaveBeenCalled();
    await userEvent.click(button("Reset"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("does not answer when it is removed while open", () => {
    const { onConfirm, onCancel, unmount } = ask();
    unmount();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });
});

describe("HelpDialog", () => {
  it("opens with the focus on its text, which the keys then scroll", () => {
    explain();
    expect(dialog().open).toBe(true);
    expect(dialog()).toHaveAccessibleName("How to play");
    const text = screen.getByRole("region", { name: "How to play" });
    expect(text).toHaveFocus();
    expect(text).toHaveAttribute("tabindex", "0");
    expect(text).toContainElement(screen.getByText("Draw one loop."));
  });

  it("closes with the button in its corner and the one at its end", async () => {
    for (const name of ["Close", "Got it"]) {
      const { onClose } = explain();
      await userEvent.click(button(name));
      expect(onClose, name).toHaveBeenCalledTimes(1);
      cleanup();
    }
  });
});

describe("a press beside a dialog", () => {
  it("closes it, but one inside does not", () => {
    const { onClose } = explain();
    const inside = screen.getByText("Draw one loop.");
    fireEvent.pointerDown(inside);
    fireEvent.click(inside);
    expect(onClose).not.toHaveBeenCalled();
    // What happens beside the panel reaches the dialog element itself.
    fireEvent.pointerDown(dialog());
    fireEvent.click(dialog());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes nothing when it began before the dialog opened", () => {
    // A touch screen adds such a click to the tap that opened the dialog.
    const { onClose } = explain();
    fireEvent.click(dialog());
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog().open).toBe(true);
  });

  it("closes nothing when it began or ended inside, as when text is selected", () => {
    const { onClose } = explain();
    const inside = screen.getByText("Draw one loop.");
    fireEvent.pointerDown(inside);
    fireEvent.click(dialog());
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.pointerDown(dialog());
    fireEvent.click(inside);
    // Nor does it count for a later click.
    fireEvent.click(dialog());
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog().open).toBe(true);
  });
});

describe("the Escape key", () => {
  it("closes a dialog once and is marked as used", () => {
    // Without a focus the browser sends the key to the body.
    for (const [wrapper, find] of [
      [undefined, () => button("Reset")],
      [undefined, () => dialog()],
      [undefined, () => document.body],
      [StrictMode, () => dialog()],
      [StrictMode, () => document.body],
    ] as const) {
      const { onConfirm, onCancel } = ask({}, { wrapper });
      const [element, target] = [dialog(), find()];
      expect(marks(target, "Escape")).toBe(true);
      expect(element.open).toBe(false);
      expect(onCancel).toHaveBeenCalledTimes(1);
      // A browser that closes the dialog in spite of the mark finds nothing
      // left to do, and the next key is not for a dialog that has closed.
      element.close();
      expect(marks(target, "Escape")).toBe(false);
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onConfirm).not.toHaveBeenCalled();
      cleanup();
      expect(marks(document.body, "Escape")).toBe(false);
    }
  });

  it("is left alone where something else has used it, as is every other key", () => {
    const { onCancel } = ask();
    for (const key of ["Enter", "Tab", "a"]) {
      expect(marks(dialog(), key)).toBe(false);
    }
    const use = (event: Event) => {
      event.preventDefault();
    };
    document.addEventListener("keydown", use, { capture: true });
    fireEvent.keyDown(dialog(), { key: "Escape" });
    fireEvent.keyDown(document.body, { key: "Escape" });
    document.removeEventListener("keydown", use, { capture: true });
    // Nor is it for this dialog when an element beside it has the focus, as one
    // in a dialog over it.
    const elsewhere = document.createElement("button");
    document.body.append(elsewhere);
    expect(marks(elsewhere, "Escape")).toBe(false);
    elsewhere.remove();
    expect(dialog().open).toBe(true);
    expect(onCancel).not.toHaveBeenCalled();
  });

  describe("while nothing has the focus and the page has a modal dialog too", () => {
    /** happy-dom can't tell which dialogs are modal. Here all that are open are. */
    function knowModals() {
      vi.spyOn(document, "querySelectorAll").mockImplementation(
        (selector: string) =>
          document.documentElement.querySelectorAll(
            selector.replace(":modal", "[open]"),
          ),
      );
    }

    /** Opens a dialog of the page in one of its elements. */
    function openIn(parent: Element): HTMLDialogElement {
      const dialog = document.createElement("dialog");
      parent.append(dialog);
      dialog.showModal();
      return dialog;
    }

    afterEach(() => {
      vi.restoreAllMocks();
      cleanup();
      document.body.replaceChildren();
    });

    it("is left to a dialog that lies over this one", () => {
      knowModals();
      const { onCancel } = ask();
      const element = dialog();
      const over = openIn(document.body);
      // The browser closes the dialog on top with a key that nobody has used.
      expect(marks(document.body, "Escape")).toBe(false);
      expect(element.open).toBe(true);
      expect(onCancel).not.toHaveBeenCalled();
      over.close();
      expect(marks(document.body, "Escape")).toBe(true);
      expect(element.open).toBe(false);
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it("closes a dialog in one that holds it, also beyond a shadow root", () => {
      knowModals();
      for (const shadow of [false, true]) {
        const around = openIn(document.body);
        const host = document.createElement("div");
        around.append(host);
        const container = document.createElement("div");
        (shadow ? host.attachShadow({ mode: "open" }) : host).append(container);
        const { onCancel } = ask({}, { container });
        expect(marks(document.body, "Escape")).toBe(true);
        expect(onCancel).toHaveBeenCalledTimes(1);
        expect(around.open).toBe(true);
        cleanup();
        around.remove();
      }
    });

    it("closes a dialog that has another in it", () => {
      knowModals();
      const { onCancel } = ask();
      openIn(dialog());
      expect(marks(document.body, "Escape")).toBe(true);
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it("closes a dialog in a browser that can't tell which are modal", () => {
      const spy = vi
        .spyOn(document, "querySelectorAll")
        .mockImplementation((selector: string) => {
          if (selector.includes(":modal")) {
            throw new SyntaxError("not a valid selector");
          }
          return document.documentElement.querySelectorAll(selector);
        });
      const { onCancel } = ask();
      openIn(document.body);
      expect(marks(document.body, "Escape")).toBe(true);
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith("dialog:modal");
    });
  });
});

describe("the page behind a dialog", () => {
  const page = document.documentElement;
  const styleOf = () => page.getAttribute("style") ?? "";

  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
    page.removeAttribute("style");
  });

  it("does not scroll, and keeps free what its scroll bar gives up", () => {
    // A window of 1280 px with a scroll bar of 15 px.
    vi.spyOn(page, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(0, 0, page.style.overflow === "hidden" ? 1280 : 1265),
    );
    page.style.overflow = "auto";
    const before = styleOf();
    const { unmount } = ask({}, { wrapper: StrictMode });
    expect(page.style.overflow).toBe("hidden");
    expect(page.style.paddingRight).toBe("15px");
    unmount();
    expect(styleOf()).toBe(before);
  });

  it("is let go of by the last of two dialogs, whichever that is", () => {
    for (const first of [0, 1]) {
      const views = [ask(), explain()];
      views[first].unmount();
      expect(page.style.overflow).toBe("hidden");
      views[1 - first].unmount();
      expect(page.style.overflow).toBe("");
    }
  });
});
