import { describe, expect, it, vi } from "vitest";
import type { GenerateRequest } from "./types";
import { wasmEngine } from "./wasm";

const REQUEST: GenerateRequest = {
  rules: { hands: 2 },
  size: 4,
  style: "mixed",
  seed: "7",
};

describe("a module that answers later", () => {
  it("is waited for, and told when nobody waits", async () => {
    const made = { seed: "7" };
    const generate = vi.fn(() => Promise.resolve(made));
    const engine = wasmEngine(async () => ({
      generate,
      hint: () => null,
      info: () => null,
    }));
    const { signal } = new AbortController();
    expect(await engine.generate(REQUEST, { signal })).toBe(made);
    expect(generate.mock.calls).toEqual([[REQUEST, signal]]);
  });

  it("fails with the errors of an engine", async () => {
    const fail = () =>
      Promise.reject({ code: "target-not-reached", message: "no puzzle" });
    const engine = wasmEngine(async () => ({
      generate: fail,
      hint: fail,
      info: fail,
    }));
    const failed = engine.generate(REQUEST);
    await expect(failed).rejects.toBeInstanceOf(Error);
    await expect(failed).rejects.toMatchObject({ code: "target-not-reached" });
  });
});
