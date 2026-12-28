import { afterEach, expect, it, vi } from "vitest";
import { workerWith } from "./testing";
import { callWorker } from "./worker";

/** The workers that were started, in order. */
const workers: Worker[] = [];

afterEach(() => {
  for (const worker of workers.splice(0)) worker.terminate();
});

/** Calls to workers that serve `functions`. */
function callsTo<F extends Record<string, (...args: never[]) => unknown>>(
  functions: F,
  load: () => Promise<unknown> = () => Promise.resolve(),
) {
  return callWorker<F>(() => {
    const worker = workerWith(load, functions);
    workers.push(worker);
    return worker;
  });
}

const functions = {
  list: (...args: unknown[]) => args,
  fail: (error: unknown) => {
    throw error;
  },
};
/** WebAssembly that is never ready, so that a call doesn't end. */
const never = () => new Promise<never>(() => {});

it("answers with what the function returns", async () => {
  const call = callsTo(functions);
  const args = [8, 2n ** 64n - 1n, undefined, { cells: [[1, null]] }];
  expect(await call("list", args)).toEqual(args);
});

it("does one call after the other, with one worker", async () => {
  const load = vi.fn(() => Promise.resolve());
  const call = callsTo(functions, load);
  const calls = [call("list", [1]), call("list", [2]), call("list", [3])];
  expect(await Promise.all(calls)).toEqual([[1], [2], [3]]);
  expect(workers).toHaveLength(1);
});

it("ends the worker when a call is given up, and starts one for the next", async () => {
  const load = vi.fn<() => Promise<unknown>>(async () => {});
  load.mockImplementationOnce(never);
  const call = callsTo(functions, load);
  const controller = new AbortController();
  const givenUp = call("list", [1], controller.signal);
  const next = call("list", [2]);
  await vi.waitFor(() => expect(load).toHaveBeenCalled());
  controller.abort();
  await expect(givenUp).rejects.toMatchObject({ name: "AbortError" });
  expect(workers[0].terminate).toHaveBeenCalledOnce();
  expect(await next).toEqual([2]);
  expect(workers).toHaveLength(2);
});

it("doesn't make a call that was given up before its turn", async () => {
  const list = vi.fn();
  const call = callsTo({ list });
  const first = call("list", []);
  const second = call("list", [], AbortSignal.abort());
  await first;
  await expect(second).rejects.toMatchObject({ name: "AbortError" });
  expect(list).toHaveBeenCalledOnce();
  expect(workers[0].terminate).not.toHaveBeenCalled();
});

it("keeps the worker when a signal aborts after the answer", async () => {
  const call = callsTo(functions);
  const controller = new AbortController();
  await call("list", [1], controller.signal);
  controller.abort();
  expect(await call("list", [2])).toEqual([2]);
  expect(workers).toHaveLength(1);
});

it.each([
  ["an error", new Error("no puzzle")],
  ["an object", { code: "unsupported", message: "no puzzle" }],
])(
  "fails with %s that the function throws, and with it the worker",
  async (_, error) => {
    const call = callsTo(functions);
    await expect(call("fail", [error])).rejects.toEqual(error);
    expect(workers[0].terminate).toHaveBeenCalledOnce();
    expect(await call("list", [1])).toEqual([1]);
    expect(workers).toHaveLength(2);
  },
);

it("loads the WebAssembly again after it didn't load", async () => {
  const load = vi.fn(async () => {});
  load.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  const call = callsTo(functions, load);
  await expect(call("list", [1])).rejects.toThrow("Failed to fetch");
  expect(await call("list", [2])).toEqual([2]);
});

it("starts another worker after one whose script didn't load", async () => {
  const call = callsTo(functions, never);
  const lost = call("list", [1]);
  await vi.waitFor(() => expect(workers).toHaveLength(1));
  workers[0].onerror?.(new Event("error") as ErrorEvent);
  await expect(lost).rejects.toThrow("the engine didn't start");
  void call("list", [2]);
  await vi.waitFor(() => expect(workers).toHaveLength(2));
});
