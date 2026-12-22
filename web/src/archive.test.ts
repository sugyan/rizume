import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchPastDays,
  parseArchiveSearch,
  tiersOf,
  type PastDay,
  type PastDays,
} from "./archive";
import { archivePath } from "./routes";

/** A day with a puzzle for each of `tiers`. */
function day(date: string, tiers: string[], genre = "skyscrapers"): PastDay {
  return {
    date,
    puzzles: tiers.map((tier) => ({ genre, tier, n: 4, difficulty: "easy" })),
  };
}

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

describe("parseArchiveSearch", () => {
  it("reads the date that archivePath writes", () => {
    const path = archivePath("skyscrapers", "2026-12-08");
    const url = new URL(path, "https://example.com");
    expect(parseArchiveSearch(url.search)).toBe("2026-12-08");
  });

  it.each(["", "?to=", "?to=2026-02-30", "?to=2026-12-8", "?from=2026-12-08"])(
    "falls back to the newest page for %j",
    (search) => {
      expect(parseArchiveSearch(search)).toBeNull();
    },
  );
});

describe("fetchPastDays", () => {
  const pastDays: PastDays = {
    days: [day("2026-12-08", ["beginner"])],
    older: "2026-11-24",
  };

  it("asks for the newest page without a date", async () => {
    const fetch = respond(200, pastDays);
    await expect(fetchPastDays(null)).resolves.toEqual(pastDays);
    expect(fetch.mock.calls[0][0]).toBe("/api/days");
  });

  it("asks for the page that starts at a date", async () => {
    const fetch = respond(200, pastDays);
    await expect(fetchPastDays("2026-12-08")).resolves.toEqual(pastDays);
    expect(fetch.mock.calls[0][0]).toBe("/api/days?to=2026-12-08");
  });

  it("rejects on an error", async () => {
    respond(500, {
      error: { code: "internal", message: "Something went wrong" },
    });
    await expect(fetchPastDays(null)).rejects.toThrow("Something went wrong");
  });
});

describe("tiersOf", () => {
  it("lists each tier of a genre's puzzles once, easiest first", () => {
    expect(
      tiersOf("skyscrapers", [
        day("2026-12-09", ["advanced", "beginner"]),
        day("2026-12-08", ["other"], "guchopa"),
        day("2026-12-07", ["weekly", "advanced", "intermediate", "beginner"]),
      ]),
    ).toEqual(["beginner", "intermediate", "advanced", "weekly"]);
  });
});
