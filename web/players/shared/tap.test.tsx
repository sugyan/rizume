// @vitest-environment happy-dom
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tapHandlers } from "./tap";
import "./test-setup";

function Pad({ onTap }: { onTap: (name: string) => void }) {
  const handlers = tapHandlers(
    (event) => (event.target as Element).closest("[data-name]"),
    (element) => {
      onTap(element.getAttribute("data-name") ?? "");
    },
  );
  return (
    <div {...handlers}>
      <span data-name="a">A</span>
      <span data-name="b">B</span>
      <span>gap</span>
    </div>
  );
}

function touch(element: Element, pointerId: number, x = 0, y = 0) {
  return {
    target: element,
    init: { pointerId, pointerType: "touch", clientX: x, clientY: y },
  };
}

function down(element: Element, pointerId = 1, x = 0, y = 0) {
  const { target, init } = touch(element, pointerId, x, y);
  fireEvent.pointerDown(target, init);
}

function up(element: Element, pointerId = 1, x = 0, y = 0) {
  const { target, init } = touch(element, pointerId, x, y);
  fireEvent.pointerUp(target, init);
}

describe("tapHandlers", () => {
  const onTap = vi.fn<(name: string) => void>();

  beforeEach(() => {
    vi.useFakeTimers();
    onTap.mockClear();
    render(<Pad onTap={onTap} />);
  });

  afterEach(() => {
    // Let the click suppression of this test run out before the next one.
    vi.advanceTimersByTime(1000);
    vi.useRealTimers();
  });

  it("acts on a mouse click", () => {
    const a = screen.getByText("A");
    fireEvent.pointerDown(a, { pointerId: 1, pointerType: "mouse" });
    fireEvent.pointerUp(a, { pointerId: 1, pointerType: "mouse" });
    expect(onTap).not.toHaveBeenCalled();
    fireEvent.click(a);
    expect(onTap.mock.calls).toEqual([["a"]]);
  });

  it("acts on a touch when the finger lifts, and ignores the click that follows", () => {
    const a = screen.getByText("A");
    down(a);
    expect(onTap).not.toHaveBeenCalled();
    up(a);
    expect(onTap.mock.calls).toEqual([["a"]]);
    fireEvent.click(a);
    expect(onTap).toHaveBeenCalledTimes(1);
  });

  it("counts every one of several quick taps once", () => {
    const a = screen.getByText("A");
    const b = screen.getByText("B");
    down(a);
    up(a);
    down(b);
    up(b);
    // Some browsers deliver the click of the second tap to the first element.
    fireEvent.click(a);
    fireEvent.click(a);
    down(a);
    up(a);
    expect(onTap.mock.calls).toEqual([["a"], ["b"], ["a"]]);
  });

  it("tells how many taps there were in a row on an element", () => {
    const counts: number[] = [];
    render(
      <button
        {...tapHandlers(
          (event) => event.currentTarget,
          (_element, count) => {
            counts.push(count);
          },
        )}
      >
        C
      </button>,
    );
    const c = screen.getByText("C");
    const a = screen.getByText("A");
    const tap = (element: Element) => {
      down(element);
      up(element);
    };
    tap(c);
    vi.advanceTimersByTime(399);
    tap(c);
    vi.advanceTimersByTime(399);
    tap(c);
    vi.advanceTimersByTime(400);
    tap(c);
    tap(a);
    tap(c);
    expect(counts).toEqual([1, 2, 3, 1, 1]);
    // Of a click the browser tells it, and of a key that it was none.
    vi.advanceTimersByTime(1000);
    fireEvent.click(c, { detail: 2 });
    fireEvent.click(c, { detail: 0 });
    expect(counts.slice(5)).toEqual([2, 0]);
  });

  it("goes by when the finger lifted, however long the page was busy since", () => {
    const counts: number[] = [];
    const handlers = tapHandlers(
      (event) => event.currentTarget,
      (_element, count) => {
        counts.push(count);
      },
    );
    render(<button {...handlers}>C</button>);
    const c = screen.getByText("C");
    const lift = (timeStamp: number) => {
      down(c);
      const event = createEvent.pointerUp(c, {
        pointerId: 1,
        pointerType: "touch",
      });
      Object.defineProperty(event, "timeStamp", { value: timeStamp });
      fireEvent(c, event);
    };
    lift(1000);
    // The first tap took five seconds of the page, in which the second one came.
    vi.advanceTimersByTime(5000);
    lift(1200);
    expect(counts).toEqual([1, 2]);
  });

  it("keeps two fingers apart", () => {
    const a = screen.getByText("A");
    const b = screen.getByText("B");
    down(a, 1);
    down(b, 2);
    up(b, 2);
    up(a, 1);
    expect(onTap.mock.calls).toEqual([["b"], ["a"]]);
  });

  it("ignores a touch that the browser cancels, as it does when scrolling starts", () => {
    const a = screen.getByText("A");
    down(a);
    fireEvent.pointerCancel(a, { pointerId: 1, pointerType: "touch" });
    up(a);
    expect(onTap).not.toHaveBeenCalled();
  });

  it("ignores a touch that moves away before it lifts", () => {
    const a = screen.getByText("A");
    down(a, 1, 100, 100);
    up(a, 1, 100, 111);
    expect(onTap).not.toHaveBeenCalled();
    down(a, 1, 100, 100);
    up(a, 1, 106, 108);
    expect(onTap.mock.calls).toEqual([["a"]]);
  });

  it("ignores touches and clicks outside the elements that can be tapped", () => {
    const gap = screen.getByText("gap");
    down(gap);
    up(gap);
    fireEvent.click(gap);
    expect(onTap).not.toHaveBeenCalled();
  });

  it("listens to clicks again once the suppression has run out", () => {
    const a = screen.getByText("A");
    down(a);
    up(a);
    vi.advanceTimersByTime(499);
    fireEvent.click(a);
    expect(onTap).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2);
    fireEvent.click(a);
    expect(onTap).toHaveBeenCalledTimes(2);
  });

  it("ignores the click of a tap that kept the page busy for longer than that", () => {
    const a = screen.getByText("A");
    const now = vi.spyOn(performance, "now");
    onTap.mockImplementationOnce(() => {
      // Time goes by, and no timer can run meanwhile.
      now.mockReturnValue(performance.now() + 5000);
    });
    down(a);
    up(a);
    fireEvent.click(a);
    expect(onTap).toHaveBeenCalledTimes(1);
    now.mockRestore();
  });

  it("stops the mouse events of a tap that land on another element", () => {
    const a = screen.getByText("A");
    const b = screen.getByText("B");
    const heard = vi.fn<(type: string) => void>();
    for (const type of ["mousedown", "mouseup", "click"]) {
      b.addEventListener(type, () => {
        heard(type);
      });
    }
    down(a);
    up(a);
    // The tap moved B under the finger, as a dialog that opens or closes does.
    expect(fireEvent.mouseDown(b)).toBe(false);
    expect(fireEvent.mouseUp(b)).toBe(false);
    expect(fireEvent.click(b)).toBe(false);
    expect(heard).not.toHaveBeenCalled();
    expect(onTap.mock.calls).toEqual([["a"]]);
    // On the tapped element itself they pass, so that it takes the focus as usual.
    expect(fireEvent.mouseDown(a)).toBe(true);
  });

  it("lets the events of the next gesture through", () => {
    const a = screen.getByText("A");
    const b = screen.getByText("B");
    const clicked = vi.fn<() => void>();
    b.addEventListener("click", clicked);
    down(a);
    up(a);
    // A mouse is pressed right after the tap: its events are its own.
    fireEvent.pointerDown(b, { pointerId: 9, pointerType: "mouse" });
    expect(fireEvent.mouseDown(b)).toBe(true);
    expect(fireEvent.click(b)).toBe(true);
    expect(clicked).toHaveBeenCalledTimes(1);
  });

  it("stops nothing once the suppression has run out", () => {
    const a = screen.getByText("A");
    const b = screen.getByText("B");
    down(a);
    up(a);
    vi.advanceTimersByTime(501);
    expect(fireEvent.click(b)).toBe(true);
    expect(onTap.mock.calls).toEqual([["a"], ["b"]]);
  });

  it("ignores buttons other than the primary one", () => {
    const a = screen.getByText("A");
    fireEvent.pointerDown(a, { pointerId: 1, pointerType: "pen", button: 2 });
    fireEvent.pointerUp(a, { pointerId: 1, pointerType: "pen", button: 2 });
    expect(onTap).not.toHaveBeenCalled();
  });
});
