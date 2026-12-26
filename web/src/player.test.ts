import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPlayer, type PlayerRecords } from "./player";

const ID = "0123456789abcdef0123456789abcdef";

const RECORDS: PlayerRecords = {
  player: {
    id: ID,
    provider: "atproto",
    subject: "did:plc:mika",
    handle: "mika.example",
  },
  showReplays: true,
  streak: 1,
  longestStreak: 4,
  week: [
    { date: "2026-12-21", solved: false },
    { date: "2026-12-22", solved: true },
  ],
  totals: [{ genre: "skyscrapers", tier: "beginner", solved: 1 }],
  plays: [
    {
      id: "play",
      date: "2026-12-22",
      genre: "skyscrapers",
      tier: "beginner",
      timeMs: 41_000,
      hintsUsed: 0,
      checksUsed: 0,
      official: true,
    },
  ],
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

describe("fetchPlayer", () => {
  it("fetches a player's records", async () => {
    const fetch = respond(200, RECORDS);
    expect(await fetchPlayer(ID)).toEqual(RECORDS);
    expect(fetch.mock.calls[0][0]).toBe(`/api/players/${ID}`);
  });

  it("finds nobody for a player who hides their name", async () => {
    respond(404, {
      error: {
        code: "not_found",
        message: "No player shows their records here",
      },
    });
    expect(await fetchPlayer(ID)).toBeNull();
  });

  it("rejects on an error", async () => {
    respond(500, {
      error: { code: "internal", message: "Something went wrong" },
    });
    await expect(fetchPlayer(ID)).rejects.toThrow("Something went wrong");
  });
});
