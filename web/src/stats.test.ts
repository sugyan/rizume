import { afterEach, describe, expect, it, vi } from "vitest";
import { daysAfter, fetchStats, howOften, ticks } from "./stats";

describe("fetchStats", () => {
  afterEach(() => vi.unstubAllGlobals());

  function answer(status: number, body: unknown) {
    const fetch = vi.fn(async () => Response.json(body, { status }));
    vi.stubGlobal("fetch", fetch);
    return fetch;
  }

  it("resolves to the numbers", async () => {
    const stats = { from: "2026-11-27", to: "2026-12-26", puzzles: [] };
    const fetch = answer(200, stats);
    expect(await fetchStats()).toEqual(stats);
    expect(fetch).toHaveBeenCalledWith("/api/admin/stats", {
      signal: undefined,
    });
  });

  it("resolves to null for a visitor who may not see them", async () => {
    answer(404, { error: { code: "not_found", message: "No such endpoint" } });
    expect(await fetchStats()).toBeNull();
  });

  it("rejects on any other error", async () => {
    answer(500, { error: { code: "internal", message: "Something broke" } });
    await expect(fetchStats()).rejects.toThrow("Something broke");
  });
});

describe("daysAfter", () => {
  it.each([
    ["2026-12-26", 0, "2026-12-26"],
    ["2026-12-26", 6, "2027-01-01"],
    ["2028-02-28", 1, "2028-02-29"],
  ])("%s and %i days is %s", (date, days, expected) => {
    expect(daysAfter(date, days)).toBe(expected);
  });
});

describe("ticks", () => {
  it.each([
    [0, [0, 1]],
    [1, [0, 1]],
    [4, [0, 1, 2, 3, 4]],
    [5, [0, 2, 4, 6]],
    [9, [0, 5, 10]],
    [21, [0, 10, 20, 30]],
    [36, [0, 10, 20, 30, 40]],
    [41, [0, 20, 40, 60]],
    [1000, [0, 500, 1000]],
    [1250, [0, 500, 1000, 1500]],
  ])("for %i are %j", (max, expected) => {
    expect(ticks(max)).toEqual(expected);
  });
});

describe("howOften", () => {
  it("counts everyone once, from those who came once to regulars", () => {
    // One person for each number of days from 1 to 30.
    const daysPlayed = Array.from({ length: 30 }, () => 1);
    expect(howOften(daysPlayed)).toEqual([
      { from: 1, to: 1, players: 1 },
      { from: 2, to: 3, players: 2 },
      { from: 4, to: 7, players: 4 },
      { from: 8, to: 14, players: 7 },
      { from: 15, to: null, players: 16 },
    ]);
  });
});
