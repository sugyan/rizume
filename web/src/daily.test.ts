import { afterEach, describe, expect, it, vi } from "vitest";
import {
  difficultyName,
  fetchDaily,
  formatCountdown,
  formatDayStart,
  skyscrapersPuzzles,
  tierName,
  tierOrder,
  type Daily,
  type DailyPuzzle,
} from "./daily";
import { en } from "./i18n/en";

function puzzle(tier: string, n: number, genre = "skyscrapers"): DailyPuzzle {
  return {
    genre,
    tier,
    n,
    difficulty: "easy",
    puzzle: {
      board: { n, cells: [] },
      clues: { n, top: [], bottom: [], left: [], right: [] },
    },
  };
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

describe("skyscrapersPuzzles", () => {
  it("lists the tiers from easiest to hardest, unknown ones last", () => {
    const daily: Daily = {
      date: "2026-12-09",
      endsAt: 0,
      puzzles: [
        puzzle("advanced", 6),
        puzzle("zz-huge", 9),
        puzzle("beginner", 4),
        puzzle("other", 5, "another-genre"),
        puzzle("aa-tiny", 3),
        puzzle("intermediate", 5),
      ],
    };
    expect(skyscrapersPuzzles(daily).map((p) => p.tier)).toEqual([
      "beginner",
      "intermediate",
      "advanced",
      "aa-tiny",
      "zz-huge",
    ]);
  });
});

describe("tierOrder", () => {
  it("puts the known tiers first, easiest first", () => {
    expect(tierOrder("beginner")).toBeLessThan(tierOrder("intermediate"));
    expect(tierOrder("intermediate")).toBeLessThan(tierOrder("advanced"));
    expect(tierOrder("advanced")).toBeLessThan(tierOrder("new-tier"));
  });
});

describe("tierName", () => {
  it("names the tier from the dictionary", () => {
    expect(tierName("beginner", en)).toBe("Beginner");
  });

  it("capitalizes an id the dictionary doesn't know", () => {
    expect(tierName("weekly", en)).toBe("Weekly");
    expect(tierName("constructor", en)).toBe("Constructor");
  });
});

describe("difficultyName", () => {
  it("names the difficulty from the dictionary", () => {
    expect(difficultyName("hard", en)).toBe("Hard");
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
