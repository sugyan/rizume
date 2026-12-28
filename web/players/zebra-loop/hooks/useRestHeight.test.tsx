// @vitest-environment happy-dom
import { act, useRef } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, onTestFinished, vi } from "vitest";
import { useRestHeight } from "./useRestHeight";

// Lets React know that the updates below are wrapped in act().
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

function Layout({ notice = false }) {
  const ref = useRef<HTMLDivElement>(null);
  useRestHeight(ref);
  return (
    <div ref={ref} className="layout">
      {notice && <div data-slot="notice" />}
      <header />
      <svg className="zebra-board" />
      <div data-slot="hint" />
      <section>
        <div data-slot="status">
          <div data-slot="room" />
        </div>
      </section>
      <div data-slot="footer" />
    </div>
  );
}

it("holds what stands above and under the board, whatever comes and goes there", () => {
  const heights = {
    notice: 30,
    header: 40,
    board: 300.5,
    hint: 0,
    section: 210.2,
    status: 92,
    room: 92,
    footer: 24,
  };
  let observed: Element[] = [];
  let change = () => {};
  const disconnect = vi.fn(() => (observed = []));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        change = callback;
      }
      observe = (element: Element) => observed.push(element);
      disconnect = disconnect;
    },
  );
  const rect = vi
    .spyOn(Element.prototype, "getBoundingClientRect")
    .mockImplementation(function (this: Element) {
      const name = this.classList.contains("zebra-board")
        ? "board"
        : (this.getAttribute("data-slot") ?? this.localName);
      return new DOMRect(0, 0, 0, heights[name as keyof typeof heights]);
    });
  onTestFinished(() => {
    rect.mockRestore();
    vi.unstubAllGlobals();
  });

  const container = document.createElement("div");
  const root = createRoot(container);
  act(() => root.render(<Layout />));
  const layout = container.querySelector<HTMLElement>(".layout")!;
  /** The height after these have grown by so much. */
  const after = (growth: number, ...grown: (keyof typeof heights)[]) => {
    for (const part of grown) heights[part] += growth;
    change();
    return layout.style.getPropertyValue("--zebra-rest-height");
  };
  // Without the footer, which may be below the window.
  expect(layout.style.getPropertyValue("--zebra-rest-height")).toBe("251px");
  // The size of the board is not heard of, since it follows from this.
  expect(observed).not.toContain(container.querySelector(".zebra-board"));
  expect(after(-100, "board")).toBe("251px");
  expect(after(50, "header")).toBe("301px");
  expect(after(120, "hint")).toBe("301px");
  expect(after(50, "section", "status", "room")).toBe("351px");
  // An answer that needs more than its room moves what is under it alone.
  expect(after(15, "section", "status")).toBe("351px");
  act(() => root.unmount());
  expect(observed).toEqual([]);
});

it("hears of a part that comes later", async () => {
  const observed: Element[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = (element: Element) => observed.push(element);
      disconnect = () => observed.splice(0);
    },
  );
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  const container = document.createElement("div");
  const root = createRoot(container);
  act(() => root.render(<Layout />));
  await act(async () => root.render(<Layout notice />));
  expect(observed).toContain(container.querySelector("[data-slot=notice]"));
  act(() => root.unmount());
});
