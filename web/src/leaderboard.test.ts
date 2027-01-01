import { afterEach, describe, expect, it, vi } from "vitest";
import {
  dailyLeaderboard,
  fetchLeaderboard,
  freeLeaderboard,
  leaderboardRows,
  usualTime,
  type Entry,
  type Leaderboard,
  type Row,
} from "./leaderboard";
import type { Play } from "./plays";

const DATE = "2026-12-17";

function play(seconds: number, overrides: Partial<Play> = {}): Play {
  return {
    id: "mine",
    date: DATE,
    genre: "skyscrapers",
    tier: "beginner",
    n: 4,
    timeMs: seconds * 1000,
    hintsUsed: 0,
    checksUsed: 0,
    official: true,
    createdAt: 1_800_000_000_000,
    ...overrides,
  };
}

/**
 * The leaderboard of `plays`, in the order the Worker lists them. Those
 * without an id of their own are other players'.
 */
function leaderboard(...plays: Play[]): Leaderboard {
  const entries = plays.map((play, i): Entry => {
    const { timeMs, hintsUsed, checksUsed, official } = play;
    const ranked = official && hintsUsed === 0 && checksUsed === 0;
    return {
      id: play.id,
      rank: ranked ? i + 1 : null,
      timeMs,
      hintsUsed,
      checksUsed,
      official,
      player: null,
      replay: false,
    };
  });
  return { entries, more: false };
}

/** `count` other players' ranked plays, a second apart from `from` on. */
function others(from: number, count: number): Play[] {
  return Array.from({ length: count }, (_, i) =>
    play(from + i, { id: `other-${from + i}` }),
  );
}

/** Rows as text: "1. 60" for a rank and seconds, and "me" for the player's. */
function shown(rows: readonly Row[]): string[] {
  return rows.map((row) => {
    if (row.kind === "gap") return "gap";
    if (row.kind === "usual") return `usual ${row.timeMs / 1000}`;
    const { rank, timeMs } = row.entry;
    return `${rank ?? "-"}. ${timeMs / 1000}${row.mine ? " me" : ""}`;
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchLeaderboard", () => {
  function respond(status: number, body: unknown) {
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () => new Response(JSON.stringify(body), { status }),
    );
    vi.stubGlobal("fetch", fetch);
    return fetch;
  }

  it.each([
    [
      dailyLeaderboard("skyscrapers", DATE, "beginner"),
      "/api/leaderboard/skyscrapers/2026-12-17/beginner",
    ],
    [
      freeLeaderboard("0123456789abcdef0123456789abcdef"),
      "/api/puzzles/0123456789abcdef0123456789abcdef/leaderboard",
    ],
  ])("fetches the puzzle's plays from %s", async (path, url) => {
    const plays = leaderboard(play(60));
    const fetch = respond(200, plays);
    expect(await fetchLeaderboard(path)).toEqual(plays);
    expect(fetch.mock.calls[0][0]).toBe(url);
  });

  it("rejects on an error", async () => {
    respond(500, {
      error: { code: "internal", message: "Something went wrong" },
    });
    await expect(
      fetchLeaderboard(dailyLeaderboard("skyscrapers", DATE, "beginner")),
    ).rejects.toThrow("Something went wrong");
  });
});

describe("usualTime", () => {
  /** One play a day, newest first, from the day before `DATE`. */
  function history(...seconds: number[]): Play[] {
    return seconds.map((s, i) =>
      play(s, { id: `day-${i}`, date: `2026-12-${16 - i}` }),
    );
  }
  function usual(plays: readonly Play[]): number | null {
    const ms = usualTime(plays, play(90));
    return ms === null ? null : ms / 1000;
  }

  it("is the median, which one slow day doesn't move", () => {
    expect(usual(history(70, 900, 60))).toBe(70);
    expect(usual(history(70, 900, 60, 80))).toBe(75);
  });

  it("takes three plays", () => {
    expect(usual([])).toBeNull();
    expect(usual(history(60, 70))).toBeNull();
    expect(usual(history(60, 70, 80))).toBe(70);
  });

  it("counts the latest ten", () => {
    const latest = history(...Array<number>(10).fill(60));
    expect(usual([...latest, ...history(5, 5, 5)])).toBe(60);
  });

  it("leaves out help, other puzzles or sizes and the puzzle's own date", () => {
    const plays = history(60, 70, 80);
    for (const overrides of [
      { hintsUsed: 1 },
      { checksUsed: 1 },
      { tier: "advanced" },
      { genre: "other" },
      { n: 6 },
      { date: DATE },
    ]) {
      const [latest, ...rest] = plays;
      expect(usual([{ ...latest, ...overrides }, ...rest])).toBeNull();
    }
  });
});

describe("leaderboardRows", () => {
  it("lists everyone, those with help or after the day apart", () => {
    const mine = play(90);
    const rows = leaderboardRows(
      leaderboard(
        ...others(60, 1),
        mine,
        play(50, { id: "check", checksUsed: 1 }),
        play(40, { id: "late", official: false }),
      ),
      mine,
      null,
      false,
    );
    expect(shown(rows.ranked)).toEqual(["1. 60", "2. 90 me"]);
    expect(shown(rows.others)).toEqual(["-. 50", "-. 40"]);
    expect(rows.folded).toBe(false);
  });

  it("puts the usual time where it would rank", () => {
    const mine = play(90);
    const ranked = (usualMs: number) =>
      shown(
        leaderboardRows(
          leaderboard(...others(60, 1), mine),
          mine,
          usualMs * 1000,
          false,
        ).ranked,
      );
    expect(ranked(50)).toEqual(["usual 50", "1. 60", "2. 90 me"]);
    expect(ranked(70)).toEqual(["1. 60", "usual 70", "2. 90 me"]);
    expect(ranked(90)).toEqual(["1. 60", "2. 90 me", "usual 90"]);
    expect(ranked(99)).toEqual(["1. 60", "2. 90 me", "usual 99"]);
  });

  it("gives a player who is alone their usual time to compare with", () => {
    const mine = play(90);
    const rows = leaderboardRows(leaderboard(mine), mine, 100_000, false);
    expect(shown(rows.ranked)).toEqual(["1. 90 me", "usual 100"]);
  });

  it("compares only a ranked play with the usual time", () => {
    const mine = play(90, { hintsUsed: 1 });
    const rows = leaderboardRows(
      leaderboard(...others(60, 1), mine),
      mine,
      70_000,
      false,
    );
    expect(shown(rows.ranked)).toEqual(["1. 60"]);
    expect(shown(rows.others)).toEqual(["-. 90 me"]);
  });

  it("folds a long list to its top and the rows around the player's", () => {
    const mine = play(90);
    const list = leaderboard(
      ...others(60, 20),
      mine,
      ...others(91, 5),
      play(50, { id: "check", checksUsed: 1 }),
    );
    const rows = leaderboardRows(list, mine, null, false);
    expect(shown(rows.ranked)).toEqual([
      "1. 60",
      "2. 61",
      "3. 62",
      "4. 63",
      "5. 64",
      "gap",
      "20. 79",
      "21. 90 me",
      "22. 91",
    ]);
    expect(rows.others).toEqual([]);
    expect(rows.folded).toBe(true);

    const all = leaderboardRows(list, mine, null, true);
    expect(all.ranked).toHaveLength(26);
    expect(all.others).toHaveLength(1);
    expect(all.folded).toBe(false);
  });

  it("leaves no gap where nothing is left out", () => {
    const ranked = (place: number) => {
      const mine = play(59 + place);
      const list = leaderboard(
        ...others(60, place - 1),
        mine,
        ...others(60 + place, 20 - place),
      );
      return shown(leaderboardRows(list, mine, null, false).ranked);
    };
    expect(ranked(2)).toEqual(["1. 60", "2. 61 me", "3. 62", "4. 63", "5. 64"]);
    expect(ranked(7).slice(4)).toEqual(["5. 64", "6. 65", "7. 66 me", "8. 67"]);
    expect(ranked(8).slice(4)).toEqual([
      "5. 64",
      "gap",
      "7. 66",
      "8. 67 me",
      "9. 68",
    ]);
  });

  it("folds to the player's own play among those with help", () => {
    const mine = play(90, { checksUsed: 1 });
    const rows = leaderboardRows(
      leaderboard(
        ...others(60, 8),
        ...others(70, 4).map((play) => ({ ...play, checksUsed: 1 })),
        mine,
      ),
      mine,
      null,
      false,
    );
    expect(shown(rows.ranked)).toHaveLength(5);
    expect(shown(rows.others)).toEqual(["gap", "-. 73", "-. 90 me"]);
  });

  it("adds the player's play when the Worker's list ends before it", () => {
    const list = leaderboard(...others(60, 100));
    const slow = play(900);
    expect(
      shown(leaderboardRows(list, slow, null, false).ranked).slice(4),
    ).toEqual(["5. 64", "gap", "-. 900 me"]);
    const all = leaderboardRows(list, slow, null, true);
    expect(shown(all.ranked).slice(99)).toEqual([
      "100. 159",
      "gap",
      "-. 900 me",
    ]);

    const late = play(10, { official: false });
    const rows = leaderboardRows(list, late, null, false);
    expect(shown(rows.ranked)).toHaveLength(5);
    expect(shown(rows.others)).toEqual(["gap", "-. 10 me"]);
  });
});
