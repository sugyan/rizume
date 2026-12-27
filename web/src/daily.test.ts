import { afterEach, describe, expect, it, vi } from "vitest";
import {
  allGenres,
  allTiers,
  difficultyName,
  fetchDaily,
  formatCountdown,
  formatDayStart,
  genreName,
  nextPuzzle,
  puzzlesOf,
  tierName,
  tiersOf,
  type Daily,
  type DailyPuzzle,
} from "./daily";
import { en } from "./i18n/en";

function puzzle(tier: string, n: number, genre = "skyscrapers"): DailyPuzzle {
  return { genre, tier, n, difficulty: "easy", puzzle: {} };
}

function respond(status: number, body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(body), { status })),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchDaily", () => {
  const daily: Daily = {
    date: "2026-12-09",
    endsAt: 1796860800000,
    previous: "2026-12-08",
    next: null,
    puzzles: [puzzle("beginner", 4)],
  };

  it("asks for today without a date", async () => {
    respond(200, daily);
    await expect(fetchDaily(null)).resolves.toEqual({ status: "ok", daily });
    expect(fetch).toHaveBeenCalledWith("/api/daily", { signal: undefined });
  });

  it("asks for a date", async () => {
    respond(200, daily);
    await fetchDaily("2026-12-09");
    expect(fetch).toHaveBeenCalledWith("/api/daily/2026-12-09", {
      signal: undefined,
    });
  });

  it("tells a future date from a missing one", async () => {
    respond(404, { error: { code: "not_published", message: "…" } });
    await expect(fetchDaily("2026-12-10")).resolves.toEqual({
      status: "not-published",
    });
    respond(404, { error: { code: "not_found", message: "…" } });
    await expect(fetchDaily("2026-02-30")).resolves.toEqual({
      status: "not-found",
    });
  });

  it("reports other errors with the API's message", async () => {
    respond(500, { error: { code: "internal", message: "Something broke" } });
    await expect(fetchDaily(null)).resolves.toEqual({
      status: "error",
      message: "Something broke",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("<html>", { status: 502 })),
    );
    await expect(fetchDaily(null)).resolves.toEqual({
      status: "error",
      message: "HTTP 502",
    });
  });
});

describe("puzzlesOf", () => {
  it("lists a genre's tiers from easiest to hardest, unknown ones last", () => {
    const day = {
      puzzles: [
        puzzle("advanced", 6),
        puzzle("zz-huge", 9),
        puzzle("beginner", 4),
        puzzle("other", 5, "another-genre"),
        puzzle("aa-tiny", 3),
        puzzle("intermediate", 5),
      ],
    };
    expect(puzzlesOf("skyscrapers", day).map((p) => p.tier)).toEqual([
      "beginner",
      "intermediate",
      "advanced",
      "aa-tiny",
      "zz-huge",
    ]);
  });
});

describe("tiersOf", () => {
  it("lists each tier once, easiest first and unknown ones last", () => {
    expect(
      tiersOf([
        puzzle("advanced", 6),
        puzzle("weekly", 9),
        puzzle("beginner", 4),
        puzzle("intermediate", 6, "guchopa-2"),
        puzzle("beginner", 6, "zebra-loop"),
      ]),
    ).toEqual(["beginner", "intermediate", "advanced", "weekly"]);
  });
});

describe("allGenres and allTiers", () => {
  it("have what the site has, whether or not an item does", () => {
    expect(allGenres([])).toEqual([
      "skyscrapers",
      "zebra-loop",
      "guchopa-2",
      "guchopa-3",
    ]);
    expect(allTiers([puzzle("advanced", 6)])).toEqual([
      "beginner",
      "intermediate",
      "advanced",
    ]);
  });

  it("have ids that this page doesn't know last, each once", () => {
    const items = [
      puzzle("weekly", 9, "new-genre"),
      puzzle("weekly", 9, "guchopa-2"),
      puzzle("daily", 9, "another-genre"),
    ];
    expect(allGenres(items).slice(4)).toEqual(["another-genre", "new-genre"]);
    expect(allTiers(items).slice(3)).toEqual(["daily", "weekly"]);
  });
});

describe("nextPuzzle", () => {
  const day = {
    puzzles: [
      puzzle("beginner", 4),
      puzzle("advanced", 6),
      puzzle("advanced", 8, "guchopa-2"),
      puzzle("beginner", 4, "guchopa-2"),
    ],
  };

  /** The next puzzle after one of guchopa's, once these are solved. */
  function next(...solved: [genre: string, tier: string][]) {
    const found = nextPuzzle(
      "guchopa-2",
      day,
      solved.map(([genre, tier]) => ({ genre, tier })),
    );
    return found && [found.genre, found.tier];
  }

  it("stays with the genre until all of its puzzles are solved", () => {
    expect(next(["guchopa-2", "advanced"])).toEqual(["guchopa-2", "beginner"]);
    expect(next(["guchopa-2", "advanced"], ["guchopa-2", "beginner"])).toEqual([
      "skyscrapers",
      "beginner",
    ]);
  });

  it("is nothing once the whole day is solved", () => {
    expect(
      next(
        ["guchopa-2", "advanced"],
        ["guchopa-2", "beginner"],
        ["skyscrapers", "advanced"],
        ["skyscrapers", "beginner"],
      ),
    ).toBeUndefined();
  });
});

describe("genreName, tierName and difficultyName", () => {
  it("take the name from the dictionary", () => {
    expect(genreName("guchopa-2", en)).toBe("Guchopa 2");
    expect(tierName("beginner", en)).toBe("Beginner");
    expect(difficultyName("hard", en)).toBe("Hard");
  });

  it("capitalize an id the dictionary doesn't know", () => {
    expect(tierName("weekly", en)).toBe("Weekly");
    expect(tierName("constructor", en)).toBe("Constructor");
  });
});

describe("formatCountdown", () => {
  it.each([
    [0, "less than a minute"],
    [59_000, "less than a minute"],
    [60_000, "less than a minute"],
    [61_000, "2m"],
    [59 * 60_000, "59m"],
    [60 * 60_000, "1h 00m"],
    [(14 * 60 + 5) * 60_000, "14h 05m"],
  ])("shows %i ms as %s", (ms, text) => {
    expect(formatCountdown(ms, en)).toBe(text);
  });
});

describe("formatDayStart", () => {
  const now = Date.UTC(2026, 11, 21, 6, 30);
  it.each([
    ["Asia/Tokyo", "9:00 AM"],
    ["UTC", "12:00 AM"],
    ["America/New_York", "7:00 PM"],
  ])("shows midnight UTC in %s as %s", (timeZone, text) => {
    expect(formatDayStart(now, "en", timeZone)).toBe(text);
  });

  it("follows daylight saving time", () => {
    expect(formatDayStart(Date.UTC(2026, 6, 1), "en", "America/New_York")).toBe(
      "8:00 PM",
    );
  });

  it("writes the time as the language does", () => {
    expect(formatDayStart(now, "ja", "America/New_York")).toBe("19:00");
  });
});
