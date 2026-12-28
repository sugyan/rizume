// @vitest-environment happy-dom
import { act, cleanup, renderHook } from "@testing-library/react";
import { StrictMode, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SLOW_MS, useGenerator } from "./use-generator";
import "./test-setup";

/** One call of the engine, which the test answers. */
interface Call {
  request: string;
  signal: AbortSignal;
  answer: (result: string) => Promise<void>;
  fail: (error: unknown) => Promise<void>;
}

let calls: Call[];

function generate(request: string, signal: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    calls.push({
      request,
      signal,
      answer: (result) => act(async () => resolve(result)),
      fail: (error) => act(async () => reject(error)),
    });
  });
}

/** Renders the hook, and waits until the engine has been asked. */
async function mount(
  overrides: Partial<Parameters<typeof useGenerator<string, string>>[0]> = {},
  wrapper?: ({ children }: { children: ReactNode }) => ReactNode,
) {
  const host = {
    onGenerated: vi.fn<(result: string, request: string) => void>(),
    onFailed: vi.fn<() => void>(),
    onSlow: vi.fn<() => void>(),
  };
  const view = renderHook(
    (props: typeof overrides) =>
      useGenerator<string, string>({ generate, ...host, ...props }),
    { initialProps: overrides, wrapper },
  );
  await act(async () => {});
  return {
    ...host,
    ...view,
    get now() {
      return view.result.current;
    },
    start: (request: string) =>
      act(async () => view.result.current.start(request)),
    stop: () => act(async () => view.result.current.stop()),
  };
}

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  calls = [];
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useGenerator", () => {
  it("asks for nothing by itself", async () => {
    const generator = await mount();
    expect(calls).toEqual([]);
    expect(generator.now).toMatchObject({
      request: null,
      slow: false,
      failed: null,
    });
  });

  it("asks the engine, and hands over what it answers", async () => {
    const generator = await mount();
    await generator.start("a");
    expect(calls.map(({ request }) => request)).toEqual(["a"]);
    expect(generator.now.request).toBe("a");

    await calls[0].answer("puzzle a");
    expect(generator.onGenerated.mock.calls).toEqual([["puzzle a", "a"]]);
    expect(generator.now.request).toBeNull();
    // It is done with the signal: one that is aborted now would be a lie.
    generator.unmount();
    expect(calls[0].signal.aborted).toBe(false);
  });

  it("starts with the first request, and reads it once", async () => {
    const generator = await mount({ first: "a" });
    expect(generator.now.request).toBe("a");
    generator.rerender({ first: "b" });
    await calls[0].answer("puzzle a");
    expect(calls).toHaveLength(1);
    expect(generator.onGenerated).toHaveBeenCalledWith("puzzle a", "a");
  });

  it("asks once under StrictMode", async () => {
    const generator = await mount({ first: "a" }, ({ children }) => (
      <StrictMode>{children}</StrictMode>
    ));
    expect(calls).toHaveLength(1);
    await calls[0].answer("puzzle a");
    expect(generator.onGenerated).toHaveBeenCalledTimes(1);

    await generator.start("b");
    expect(calls).toHaveLength(2);
  });

  it("calls what the host has given last", async () => {
    const generator = await mount({ first: "a" });
    const onGenerated = vi.fn<(result: string, request: string) => void>();
    generator.rerender({ onGenerated });
    await calls[0].answer("puzzle a");
    expect(generator.onGenerated).not.toHaveBeenCalled();
    expect(onGenerated).toHaveBeenCalledTimes(1);
  });

  it("is slow after a second, for each request anew", async () => {
    const generator = await mount({ first: "a" });
    await wait(SLOW_MS - 1);
    expect(generator.now.slow).toBe(false);
    await wait(1);
    expect(generator.now.slow).toBe(true);
    expect(generator.onSlow).toHaveBeenCalledTimes(1);

    await generator.start("b");
    expect(generator.now.slow).toBe(false);
    await wait(SLOW_MS);
    expect(generator.now.slow).toBe(true);

    await calls[1].answer("puzzle b");
    expect(generator.now.slow).toBe(false);
    await wait(10 * SLOW_MS);
    expect(generator.onSlow).toHaveBeenCalledTimes(2);
  });

  it.each([
    [
      "rejects",
      () => {
        return Promise.reject(new Error("no puzzle"));
      },
    ],
    [
      "throws",
      () => {
        throw new Error("no puzzle");
      },
    ],
  ])("tells of an engine that %s", async (_, generate) => {
    const generator = await mount({ first: "a", generate });
    expect(generator.now.request).toBeNull();
    expect(generator.now.failed).toEqual({
      request: "a",
      error: new Error("no puzzle"),
    });
    expect(generator.onFailed).toHaveBeenCalledTimes(1);
    expect(generator.onGenerated).not.toHaveBeenCalled();
  });

  it("forgets a failure with the next request, and when it is told to", async () => {
    const generator = await mount({ first: "a" });
    await calls[0].fail(new Error("no puzzle"));
    expect(generator.now.failed).not.toBeNull();
    await generator.start("a");
    expect(calls).toHaveLength(2);
    expect(generator.now.failed).toBeNull();

    await calls[1].fail(new Error("no puzzle"));
    expect(generator.now.failed).not.toBeNull();
    await generator.stop();
    expect(generator.now.failed).toBeNull();
  });

  // The person who has given up a puzzle is somewhere else by then.
  it.each(["an answer", "a failure"])(
    "drops %s that comes after the request was given up",
    async (late) => {
      const generator = await mount({ first: "a" });
      await generator.stop();
      expect(calls[0].signal.aborted).toBe(true);
      expect(generator.now.request).toBeNull();

      if (late === "an answer") await calls[0].answer("puzzle a");
      else await calls[0].fail(new Error("aborted"));
      expect(generator.now.failed).toBeNull();
      expect(generator.onGenerated).not.toHaveBeenCalled();
      expect(generator.onFailed).not.toHaveBeenCalled();
    },
  );

  it("works on the newest request only", async () => {
    const generator = await mount({ first: "a" });
    await generator.start("b");
    expect(calls[0].signal.aborted).toBe(true);
    await calls[0].answer("puzzle a");
    expect(generator.now.request).toBe("b");
    await calls[1].answer("puzzle b");
    expect(generator.onGenerated.mock.calls).toEqual([["puzzle b", "b"]]);
  });

  it("gives the request up when the component goes away", async () => {
    const generator = await mount({ first: "a" });
    generator.unmount();
    expect(calls[0].signal.aborted).toBe(true);
    await calls[0].answer("puzzle a");
    await wait(SLOW_MS);
    expect(generator.onGenerated).not.toHaveBeenCalled();
    expect(generator.onSlow).not.toHaveBeenCalled();
  });
});
