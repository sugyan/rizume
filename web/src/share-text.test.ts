import { describe, expect, it } from "vitest";
import { en } from "./i18n/en";
import { pages } from "./i18n/ja/pages";
import { translated } from "./i18n/translation";
import type { PublicPlay } from "./plays";
import { dayText, freePlayText, playText } from "./share-text";

const ja = translated(en, pages);
const ORIGIN = "https://rizume.app";

function play(tier: string, overrides: Partial<PublicPlay> = {}): PublicPlay {
  return {
    id: `id-${tier}`,
    date: "2026-12-30",
    genre: "skyscrapers",
    tier,
    n: 6,
    timeMs: 229_000,
    hintsUsed: 0,
    checksUsed: 0,
    official: true,
    ...overrides,
  };
}

describe("playText", () => {
  it("tells the result in the player's language, with a link to the puzzle", () => {
    expect(playText(play("advanced"), 12, ORIGIN, en)).toBe(
      [
        "💮 Rizume 2026-12-30",
        "🟢 Skyscrapers Advanced 3:49",
        "🔥 12-day streak",
        "https://rizume.app/skyscrapers/2026-12-30/advanced",
      ].join("\n"),
    );
    expect(playText(play("advanced"), 12, ORIGIN, ja)).toBe(
      [
        "💮 Rizume 2026-12-30",
        "🟢 Skyscrapers 上級 3:49",
        "🔥 12日連続",
        "https://rizume.app/skyscrapers/2026-12-30/advanced",
      ].join("\n"),
    );
  });

  it("says how much help the play used, with a color and the counts", () => {
    const line = (overrides: Partial<PublicPlay>, t = en) =>
      playText(play("advanced", overrides), 0, ORIGIN, t).split("\n")[1];
    expect(line({ checksUsed: 1 })).toBe(
      "🟡 Skyscrapers Advanced 3:49 (1 check)",
    );
    expect(line({ hintsUsed: 1 })).toBe(
      "🟠 Skyscrapers Advanced 3:49 (1 hint)",
    );
    expect(line({ hintsUsed: 2, checksUsed: 3 })).toBe(
      "🟠 Skyscrapers Advanced 3:49 (2 hints, 3 checks)",
    );
    expect(line({ hintsUsed: 2, checksUsed: 3 }, ja)).toBe(
      "🟠 Skyscrapers 上級 3:49（ヒント2回、チェック3回）",
    );
  });

  it("leaves out a streak that has only begun, and one that isn't the play's", () => {
    for (const streak of [0, 1]) {
      expect(playText(play("advanced"), streak, ORIGIN, en)).not.toContain(
        "🔥",
      );
    }
    expect(playText(play("advanced"), 2, ORIGIN, en)).toContain(
      "🔥 2-day streak",
    );
  });
});

describe("dayText", () => {
  it("lists the day's results, with a link to the day", () => {
    const plays = [
      play("beginner", { timeMs: 23_000 }),
      play("intermediate", { timeMs: 84_000 }),
      play("advanced", { checksUsed: 1 }),
    ];
    expect(dayText(plays, 12, ORIGIN, en)).toBe(
      [
        "💮 Rizume 2026-12-30 Skyscrapers",
        "🟢 Beginner 0:23",
        "🟢 Intermediate 1:24",
        "🟡 Advanced 3:49 (1 check)",
        "🔥 12-day streak",
        "https://rizume.app/skyscrapers/2026-12-30",
      ].join("\n"),
    );
    expect(dayText(plays, 12, ORIGIN, ja)).toBe(
      [
        "💮 Rizume 2026-12-30 Skyscrapers",
        "🟢 初級 0:23",
        "🟢 中級 1:24",
        "🟡 上級 3:49（チェック1回）",
        "🔥 12日連続",
        "https://rizume.app/skyscrapers/2026-12-30",
      ].join("\n"),
    );
  });
});

describe("freePlayText", () => {
  it("tells the result in the player's language, with a link to the puzzle", () => {
    const url = `${ORIGIN}/skyscrapers/puzzles/0123456789abcdef0123456789abcdef`;
    const play = { timeMs: 229_000, hintsUsed: 0, checksUsed: 1 };
    expect(freePlayText("Skyscrapers 6×6 Expert", play, url, en)).toBe(
      [
        "💮 Rizume Free play",
        "🟡 Skyscrapers 6×6 Expert 3:49 (1 check)",
        url,
      ].join("\n"),
    );
    expect(freePlayText("Skyscrapers 6×6 エキスパート", play, url, ja)).toBe(
      [
        "💮 Rizume フリープレイ",
        "🟡 Skyscrapers 6×6 エキスパート 3:49（チェック1回）",
        url,
      ].join("\n"),
    );
  });
});
