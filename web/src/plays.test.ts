import { afterEach, describe, expect, it, vi } from "vitest";
import {
  byDay,
  fetchMyDay,
  fetchMyPlays,
  fetchMyRecords,
  formatTime,
  playNotes,
  playOf,
  solvedIn,
  submitPlay,
  usedHelp,
  type Play,
  type Records,
  type Submission,
} from "./plays";
import { en } from "./i18n/en";

function play(tier: string, overrides: Partial<Play> = {}): Play {
  return {
    id: `id-${overrides.date ?? "2026-12-17"}-${tier}`,
    date: "2026-12-17",
    genre: "skyscrapers",
    tier,
    n: 4,
    timeMs: 83_000,
    hintsUsed: 0,
    checksUsed: 1,
    official: true,
    createdAt: 1_800_000_000_000,
    ...overrides,
  };
}

const SUBMISSION: Submission = {
  date: "2026-12-17",
  genre: "skyscrapers",
  tier: "beginner",
  timeMs: 83_000,
  hintsUsed: 0,
  checksUsed: 1,
  finalBoard: { n: 1, cells: [[1]] },
  log: { v: 1, events: [[83_000, "v", 1]] },
};

/** Makes `fetch` answer with `body`, as JSON unless it is a string. */
function respond(status: number, body: unknown) {
  const fetch = vi.fn<typeof globalThis.fetch>(
    async () =>
      new Response(typeof body === "string" ? body : JSON.stringify(body), {
        status,
      }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("submitPlay", () => {
  it("posts the play as JSON", async () => {
    const fetch = respond(201, { play: play("beginner"), streak: 3 });
    await submitPlay(SUBMISSION);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("/api/plays");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(init?.body as string)).toEqual(SUBMISSION);
  });

  it("tells a stored play from an earlier one", async () => {
    respond(201, { play: play("beginner"), streak: 3 });
    expect(await submitPlay(SUBMISSION)).toEqual({
      status: "stored",
      play: play("beginner"),
      streak: 3,
    });
    respond(200, { play: play("beginner", { timeMs: 60_000 }), streak: 3 });
    expect(await submitPlay(SUBMISSION)).toEqual({
      status: "earlier",
      play: play("beginner", { timeMs: 60_000 }),
      streak: 3,
    });
  });

  it("passes on the API's error", async () => {
    respond(422, {
      error: {
        code: "too_fast",
        message: "Faster than the puzzle can be solved",
      },
    });
    expect(await submitPlay(SUBMISSION)).toEqual({
      status: "error",
      code: "too_fast",
      message: "Faster than the puzzle can be solved",
      retry: false,
    });
  });

  it("names the status when the body isn't an API error", async () => {
    respond(502, "Bad Gateway");
    expect(await submitPlay(SUBMISSION)).toEqual({
      status: "error",
      code: null,
      message: "HTTP 502",
      retry: true,
    });
  });
});

describe("fetchMyDay", () => {
  it("fetches the date's plays", async () => {
    const day = { date: "2026-12-17", plays: [play("beginner")], streak: 2 };
    const fetch = respond(200, day);
    expect(await fetchMyDay("2026-12-17")).toEqual(day);
    expect(fetch.mock.calls[0][0]).toBe("/api/me/daily/2026-12-17");
  });

  it("rejects on an error", async () => {
    respond(404, {
      error: {
        code: "not_published",
        message: "This date's puzzles are not out yet",
      },
    });
    await expect(fetchMyDay("2026-12-18")).rejects.toThrow("not out yet");
  });
});

describe("fetchMyPlays", () => {
  it("fetches the latest plays", async () => {
    const mine = { plays: [play("beginner")], streak: 1 };
    const fetch = respond(200, mine);
    expect(await fetchMyPlays(null)).toEqual(mine);
    expect(fetch.mock.calls[0][0]).toBe("/api/me/plays");
  });

  it("fetches the plays of some dates", async () => {
    const mine = { plays: [play("beginner")], streak: 1 };
    const fetch = respond(200, mine);
    expect(
      await fetchMyPlays({ from: "2026-12-04", to: "2026-12-17" }),
    ).toEqual(mine);
    expect(fetch.mock.calls[0][0]).toBe(
      "/api/me/plays?from=2026-12-04&to=2026-12-17",
    );
  });

  it("rejects on an error", async () => {
    respond(500, {
      error: { code: "internal", message: "Something went wrong" },
    });
    await expect(fetchMyPlays(null)).rejects.toThrow("Something went wrong");
  });
});

describe("fetchMyRecords", () => {
  it("fetches the visitor's records", async () => {
    const records: Records = {
      streak: 1,
      longestStreak: 3,
      totals: [{ genre: "skyscrapers", tier: "beginner", solved: 1 }],
      free: [{ genre: "zebra-loop", solved: 2 }],
      plays: [play("beginner")],
    };
    const fetch = respond(200, records);
    expect(await fetchMyRecords()).toEqual(records);
    expect(fetch.mock.calls[0][0]).toBe("/api/me/records");
  });

  it("rejects on an error", async () => {
    respond(500, {
      error: { code: "internal", message: "Something went wrong" },
    });
    await expect(fetchMyRecords()).rejects.toThrow("Something went wrong");
  });
});

describe("byDay", () => {
  it("has a day's plays together, newest first, whatever their genre", () => {
    const plays = [
      play("beginner", { date: "2026-12-16", genre: "guchopa-2" }),
      play("beginner", { date: "2026-12-17", genre: "guchopa-2" }),
      play("advanced", { date: "2026-12-17" }),
      play("beginner", { date: "2026-12-17", genre: "zebra-loop" }),
      play("beginner", { date: "2026-12-17" }),
      play("advanced", { date: "2026-12-15", genre: "new-genre" }),
      play("advanced", { date: "2026-12-15" }),
    ];
    expect(byDay(plays)).toEqual([
      {
        date: "2026-12-17",
        genres: ["skyscrapers", "zebra-loop", "guchopa-2"],
        plays: plays.slice(1, 5),
      },
      { date: "2026-12-16", genres: ["guchopa-2"], plays: plays.slice(0, 1) },
      {
        date: "2026-12-15",
        genres: ["skyscrapers", "new-genre"],
        plays: plays.slice(5),
      },
    ]);
  });

  it("has nothing for no plays", () => {
    expect(byDay([])).toEqual([]);
  });
});

describe("solvedIn", () => {
  const records: Records = {
    streak: 0,
    longestStreak: 0,
    totals: [],
    free: [],
    plays: [],
  };

  it("adds up what a player has solved, in free play too", () => {
    expect(solvedIn(records)).toBe(0);
    const totals = [
      { genre: "skyscrapers", tier: "beginner", solved: 12 },
      { genre: "guchopa-2", tier: "beginner", solved: 3 },
    ];
    const free = [{ genre: "skyscrapers", solved: 5 }];
    expect(solvedIn({ ...records, totals })).toBe(15);
    expect(solvedIn({ ...records, totals, free })).toBe(20);
  });
});

describe("usedHelp", () => {
  it("is true after a hint or a check", () => {
    expect(usedHelp(play("beginner", { checksUsed: 0 }))).toBe(false);
    expect(usedHelp(play("beginner", { checksUsed: 1 }))).toBe(true);
    expect(usedHelp(play("beginner", { checksUsed: 0, hintsUsed: 1 }))).toBe(
      true,
    );
  });
});

describe("playNotes", () => {
  it("names hints, checks and a late play", () => {
    expect(playNotes(play("beginner", { checksUsed: 0 }), en)).toEqual([]);
    expect(
      playNotes(
        play("beginner", { hintsUsed: 1, checksUsed: 2, official: false }),
        en,
      ),
    ).toEqual(["1 hint", "2 checks", "after its day"]);
    expect(
      playNotes(play("beginner", { hintsUsed: 3, checksUsed: 1 }), en),
    ).toEqual(["3 hints", "1 check"]);
  });
});

describe("playOf", () => {
  it("finds the play of a genre and tier", () => {
    const plays = [play("beginner"), play("advanced")];
    expect(playOf(plays, "skyscrapers", "advanced")).toBe(plays[1]);
    expect(playOf(plays, "skyscrapers", "intermediate")).toBeUndefined();
    expect(playOf(plays, "other", "beginner")).toBeUndefined();
  });
});

describe("formatTime", () => {
  it("shows minutes and seconds", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(7_999)).toBe("0:07");
    expect(formatTime(754_000)).toBe("12:34");
    expect(formatTime(3_599_999)).toBe("59:59");
  });

  it("shows hours after an hour", () => {
    expect(formatTime(3_600_000)).toBe("1:00:00");
    expect(formatTime(3_723_000)).toBe("1:02:03");
  });
});
