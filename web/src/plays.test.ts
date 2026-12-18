import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchMyDay,
  formatDays,
  formatTime,
  playOf,
  submitPlay,
  type Play,
  type Submission,
} from "./plays";

function play(tier: string, overrides: Partial<Play> = {}): Play {
  return {
    id: `id-${tier}`,
    date: "2026-12-17",
    genre: "skyscrapers",
    tier,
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

describe("formatDays", () => {
  it("says day for one", () => {
    expect(formatDays(1)).toBe("1 day");
    expect(formatDays(2)).toBe("2 days");
  });
});
