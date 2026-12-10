import { describe, expect, it } from "vitest";
import {
  addDays,
  formatDays,
  parseSolves,
  puzzleKey,
  serializeSolves,
  solvedOnDate,
  streak,
  withSolve,
  type Solves,
} from "./streak";

const BEGINNER = puzzleKey("skyscrapers", "beginner");
const ADVANCED = puzzleKey("skyscrapers", "advanced");

/** Solves of the beginner puzzle on each date, on that date. */
function onDates(...dates: string[]): Solves {
  return dates.reduce<Solves>(
    (solves, date) =>
      withSolve(solves, date, BEGINNER, { at: 1, onDate: true }),
    {},
  );
}

describe("puzzleKey", () => {
  it("joins the genre and the tier", () => {
    expect(BEGINNER).toBe("skyscrapers/beginner");
  });
});

describe("formatDays", () => {
  it("says day for one", () => {
    expect(formatDays(1)).toBe("1 day");
    expect(formatDays(2)).toBe("2 days");
  });
});

describe("addDays", () => {
  it("crosses months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("knows leap days", () => {
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(addDays("2100-03-01", -1)).toBe("2100-02-28");
  });
});

describe("withSolve", () => {
  it("adds a solve beside the day's others", () => {
    const solves = withSolve(onDates("2026-12-09"), "2026-12-09", ADVANCED, {
      at: 2,
      onDate: true,
    });
    expect(Object.keys(solves["2026-12-09"]).sort()).toEqual([
      ADVANCED,
      BEGINNER,
    ]);
  });

  it("keeps a puzzle's first solve", () => {
    const solves = onDates("2026-12-09");
    const again = withSolve(solves, "2026-12-09", BEGINNER, {
      at: 2,
      onDate: true,
    });
    expect(again).toBe(solves);
  });

  it("replaces a late solve with one on the date", () => {
    const late = withSolve({}, "2026-12-09", BEGINNER, {
      at: 1,
      onDate: false,
    });
    const onDate = withSolve(late, "2026-12-09", BEGINNER, {
      at: 2,
      onDate: true,
    });
    expect(onDate["2026-12-09"][BEGINNER]).toEqual({ at: 2, onDate: true });
    expect(
      withSolve(onDate, "2026-12-09", BEGINNER, late["2026-12-09"][BEGINNER]),
    ).toBe(onDate);
  });
});

describe("solvedOnDate", () => {
  it("ignores solves after the date", () => {
    const late = withSolve({}, "2026-12-09", BEGINNER, {
      at: 1,
      onDate: false,
    });
    expect(solvedOnDate(late, "2026-12-09")).toBe(false);
    expect(solvedOnDate(onDates("2026-12-09"), "2026-12-09")).toBe(true);
    expect(solvedOnDate({}, "2026-12-09")).toBe(false);
  });
});

describe("streak", () => {
  it("is zero with no solves", () => {
    expect(streak({}, "2026-12-09")).toBe(0);
  });

  it("counts the days in a row up to today", () => {
    const solves = onDates("2026-12-07", "2026-12-08", "2026-12-09");
    expect(streak(solves, "2026-12-09")).toBe(3);
  });

  it("stays alive until today is over", () => {
    const solves = onDates("2026-12-07", "2026-12-08");
    expect(streak(solves, "2026-12-09")).toBe(2);
  });

  it("ends when a day is missed", () => {
    const solves = onDates("2026-12-05", "2026-12-06", "2026-12-08");
    expect(streak(solves, "2026-12-09")).toBe(1);
    expect(streak(solves, "2026-12-10")).toBe(0);
  });

  it("doesn't count a puzzle solved after its date", () => {
    const solves = withSolve(
      onDates("2026-12-07", "2026-12-09"),
      "2026-12-08",
      BEGINNER,
      { at: 1, onDate: false },
    );
    expect(streak(solves, "2026-12-09")).toBe(1);
  });

  it("runs across a year", () => {
    const solves = onDates("2026-12-31", "2027-01-01");
    expect(streak(solves, "2027-01-01")).toBe(2);
  });
});

describe("parseSolves", () => {
  it("reads what serializeSolves wrote", () => {
    const solves = withSolve(
      onDates("2026-12-08", "2026-12-09"),
      "2026-12-09",
      ADVANCED,
      { at: 5, onDate: false },
    );
    expect(parseSolves(serializeSolves(solves))).toEqual(solves);
  });

  it("starts empty with nothing stored", () => {
    expect(parseSolves(null)).toEqual({});
  });

  it("drops what it can't read", () => {
    expect(parseSolves("not json")).toEqual({});
    expect(parseSolves("[]")).toEqual({});
    expect(parseSolves('{"version":2,"solves":{}}')).toEqual({});
    expect(parseSolves('{"version":1,"solves":[]}')).toEqual({});
  });

  it("keeps the well-formed entries", () => {
    const raw = JSON.stringify({
      version: 1,
      solves: {
        "2026-12-09": {
          [BEGINNER]: { at: 1, onDate: true },
          [ADVANCED]: { at: "1", onDate: true },
        },
        "2026-12-08": { [BEGINNER]: { at: 1 } },
        "Dec 7": { [BEGINNER]: { at: 1, onDate: true } },
        "2026-12-06": "solved",
      },
    });
    expect(parseSolves(raw)).toEqual({
      "2026-12-09": { [BEGINNER]: { at: 1, onDate: true } },
    });
  });
});
