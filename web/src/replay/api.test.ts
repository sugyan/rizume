import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchReplay, type Replay } from "./api";

const REPLAY: Replay = {
  play: {
    id: "play",
    date: "2026-12-22",
    genre: "skyscrapers",
    tier: "beginner",
    n: 4,
    timeMs: 41_000,
    hintsUsed: 0,
    checksUsed: 0,
    official: true,
  },
  player: null,
  mine: false,
  solved: true,
  log: { v: 1, events: [] },
};

/** Makes `fetch` answer with `body` as JSON. */
function respond(status: number, body: unknown) {
  const fetch = vi.fn<typeof globalThis.fetch>(
    async () => new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchReplay", () => {
  it("fetches a replay", async () => {
    const fetch = respond(200, REPLAY);
    expect(await fetchReplay("play")).toEqual({ status: "ok", replay: REPLAY });
    expect(fetch.mock.calls[0][0]).toBe("/api/plays/play/replay");
  });

  it("tells why there is none", async () => {
    respond(403, { error: { code: "not_solved", message: "Solve it first" } });
    expect(await fetchReplay("play")).toEqual({ status: "unsolved" });
    respond(404, { error: { code: "not_found", message: "No such replay" } });
    expect(await fetchReplay("play")).toEqual({ status: "not-found" });
    respond(500, { error: { code: "internal_error", message: "Try again" } });
    expect(await fetchReplay("play")).toEqual({
      status: "error",
      message: "Try again",
    });
  });
});
