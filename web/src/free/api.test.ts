import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchNext,
  fetchPuzzle,
  submitFreePlay,
  submitNewPuzzle,
  type FreePlay,
  type FreePuzzle,
} from "./api";
import type { Kind } from "./kind";

const ID = "0123456789abcdef0123456789abcdef";
const KIND: Kind = { n: 4, style: null, difficulty: "easy" };
const PLAY: FreePlay = {
  id: "fedcba9876543210fedcba9876543210",
  timeMs: 83_000,
  hintsUsed: 0,
  checksUsed: 1,
  createdAt: 1_800_000_000_000,
};
const COMPLETED = {
  timeMs: 83_000,
  hintsUsed: 0,
  checksUsed: 1,
  finalBoard: { n: 1, cells: [[1]] },
};

/** Makes `fetch` answer with `body` as JSON. */
function respond(status: number, body: unknown) {
  const fetch = vi.fn<typeof globalThis.fetch>(
    async () => new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const FAILURE = {
  error: { code: "internal", message: "Something went wrong" },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchPuzzle", () => {
  it("fetches a stored puzzle", async () => {
    const puzzle: FreePuzzle = {
      ...KIND,
      id: ID,
      genre: "skyscrapers",
      puzzle: {},
      play: PLAY,
    };
    const fetch = respond(200, puzzle);
    expect(await fetchPuzzle(ID)).toEqual(puzzle);
    expect(fetch.mock.calls[0][0]).toBe(`/api/puzzles/${ID}`);
  });

  it("finds none under an id that there isn't", async () => {
    respond(404, { error: { code: "not_found", message: "No such puzzle" } });
    expect(await fetchPuzzle(ID)).toBeNull();
  });

  it("rejects on another error", async () => {
    respond(500, FAILURE);
    await expect(fetchPuzzle(ID)).rejects.toThrow("Something went wrong");
  });
});

describe("fetchNext", () => {
  it.each([
    ["skyscrapers", KIND, null, "genre=skyscrapers&n=4&difficulty=easy"],
    [
      "guchopa-2",
      { n: 8, style: "classic", difficulty: null },
      ID,
      `genre=guchopa-2&n=8&style=classic&not=${ID}`,
    ],
  ] as const)("asks for a puzzle of %s", async (genre, kind, not, query) => {
    const fetch = respond(200, { id: ID });
    expect(await fetchNext(genre, kind, not)).toBe(ID);
    expect(fetch.mock.calls[0][0]).toBe(`/api/puzzles/next?${query}`);
  });

  it("finds none when the visitor has solved them all", async () => {
    respond(200, { id: null });
    expect(await fetchNext("skyscrapers", KIND, null)).toBeNull();
  });

  it("rejects on an error", async () => {
    respond(500, FAILURE);
    await expect(fetchNext("skyscrapers", KIND, null)).rejects.toThrow(
      "Something went wrong",
    );
  });
});

describe("submitting a play", () => {
  it("sends a play of a stored puzzle", async () => {
    const fetch = respond(200, { id: ID, play: PLAY });
    expect(await submitFreePlay(ID, COMPLETED)).toEqual({
      status: "earlier",
      id: ID,
      play: PLAY,
    });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(`/api/puzzles/${ID}/plays`);
    expect(JSON.parse(init?.body as string)).toEqual(COMPLETED);
  });

  it("sends a new puzzle with its first play", async () => {
    const fetch = respond(201, { id: ID, play: PLAY });
    const puzzle = { genre: "skyscrapers", ...KIND, puzzle: { n: 1 } } as const;
    expect(await submitNewPuzzle(puzzle, COMPLETED)).toEqual({
      status: "stored",
      id: ID,
      play: PLAY,
    });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("/api/puzzles");
    expect(JSON.parse(init?.body as string)).toEqual({
      ...puzzle,
      ...COMPLETED,
    });
  });
});
