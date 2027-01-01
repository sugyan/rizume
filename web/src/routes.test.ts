import { describe, expect, it } from "vitest";
import wranglerToml from "../../wrangler.toml?raw";
import {
  archivePath,
  dailyPath,
  dayPath,
  freePlayPath,
  GENRES,
  isDate,
  movedTo,
  playerPath,
  puzzlePath,
  redirectFor,
  replayPath,
  routeFor,
} from "./routes";

/** The id others know a player by, as the Worker issues them. */
const PLAYER = "0123456789abcdef0123456789abcdef";
/** A play's id. */
const PLAY = "fedcba9876543210fedcba9876543210";
/** The id of a stored puzzle of free play. */
const PUZZLE = "00112233445566778899aabbccddeeff";

describe("routeFor", () => {
  it.each([
    ["/", { page: "home" }],
    ["/login", { page: "login" }],
    ["/login/", { page: "login" }],
    ["/me", { page: "me" }],
    ["/me/", { page: "me" }],
    ["/settings", { page: "settings" }],
    ["/settings/", { page: "settings" }],
    ["/privacy", { page: "privacy" }],
    ["/privacy/", { page: "privacy" }],
    ["/terms", { page: "terms" }],
    ["/terms/", { page: "terms" }],
    ["/admin", { page: "admin" }],
    [`/players/${PLAYER}`, { page: "player", id: PLAYER }],
    [`/players/${PLAYER}/`, { page: "player", id: PLAYER }],
  ])("shows %s as %j", (pathname, route) => {
    expect(routeFor(pathname)).toEqual(route);
  });

  describe.each(GENRES)("under /%s", (genre) => {
    it.each([
      ["", { page: "day", date: null }],
      ["/", { page: "day", date: null }],
      ["/2026-12-09", { page: "day", date: "2026-12-09" }],
      ["/2026-12-09/", { page: "day", date: "2026-12-09" }],
      [
        "/2026-12-09/beginner",
        { page: "daily", date: "2026-12-09", tier: "beginner" },
      ],
      [
        "/2026-12-09/tier-2",
        { page: "daily", date: "2026-12-09", tier: "tier-2" },
      ],
      [
        `/2026-12-09/beginner/replays/${PLAY}`,
        { page: "replay", date: "2026-12-09", tier: "beginner", id: PLAY },
      ],
      ["/free", { page: "free-play" }],
      ["/free/", { page: "free-play" }],
      [`/puzzles/${PUZZLE}`, { page: "free-puzzle", id: PUZZLE }],
      [`/puzzles/${PUZZLE}/`, { page: "free-puzzle", id: PUZZLE }],
      ["/archive", { page: "archive" }],
      ["/archive/", { page: "archive" }],
    ])("shows %j as %j", (path, route) => {
      expect(routeFor(`/${genre}${path}`)).toEqual({ ...route, genre });
    });
  });

  it.each([
    "/nope",
    "/skyscrapers/free/extra",
    "/skyscrapers/puzzles",
    "/skyscrapers/puzzles/",
    `/skyscrapers/puzzles/${PUZZLE}/extra`,
    "/skyscrapers/archive/2026-12-09",
    "/archive",
    "/skyscrapers/2026-12-9",
    "/skyscrapers/2026-02-30",
    "/skyscrapers/today",
    "/skyscrapers/2026-12-09/Beginner",
    "/skyscrapers/2026-12-09/beginner/extra",
    "/skyscrapers/2026-12-09/beginner/replays",
    `/skyscrapers/2026-12-09/beginner/plays/${PLAY}`,
    `/skyscrapers/2026-12-09/beginner/replays/${PLAY}/extra`,
    `/skyscrapers/2026-12-09/Beginner/replays/${PLAY}`,
    "/skyscrapers//2026-12-09",
    "/Skyscrapers",
    "/api",
    "/index.html",
    "/login/extra",
    "/Login",
    "/oauth/login",
    "/me/plays",
    "/Me",
    "/settings/appearance",
    "/Settings",
    "/players",
    "/players/",
    "/players/@mika.example",
    `/players/${PLAYER}/plays`,
  ])("has no page at %s", (pathname) => {
    expect(routeFor(pathname)).toEqual({ page: "not-found" });
  });
});

describe("redirectFor", () => {
  it.each([
    "/",
    "/skyscrapers",
    "/skyscrapers/free",
    "/skyscrapers/archive",
    "/skyscrapers/2026-12-09",
    "/skyscrapers/2026-12-09/advanced",
    "/guchopa-2",
    "/guchopa-3",
    "/login",
  ])("keeps %s", (pathname) => {
    expect(redirectFor(pathname)).toBeNull();
  });

  it.each([
    ["/skyscrapers/", "/skyscrapers"],
    ["/skyscrapers/free/", "/skyscrapers/free"],
    ["/skyscrapers/2026-12-09//", "/skyscrapers/2026-12-09"],
    ["/guchopa", "/guchopa-2"],
    ["/guchopa/free/", "/guchopa-2/free"],
    ["/guchopa/2026-12-09/advanced", "/guchopa-2/2026-12-09/advanced"],
    ["/login/", "/login"],
    ["//", "/"],
  ])("sends %s to %s", (pathname, target) => {
    expect(redirectFor(pathname)).toBe(target);
  });

  it.each([
    "/nope",
    "/nope/",
    "//evil.example/",
    "/skyscrapers/2026-02-30/",
    "/guchopa/nope",
    "/guchopas",
  ])("leaves %s, which has no page, alone", (pathname) => {
    expect(redirectFor(pathname)).toBeNull();
  });
});

describe("movedTo", () => {
  const FIRST_ORIGIN = "https://rizume.sugyan.workers.dev";

  it.each([
    "/",
    "/skyscrapers/2026-12-09/advanced",
    "/skyscrapers/free?n=7&seed=123&difficulty=hard",
    "/terms#records",
    "/guchopa/",
    "/nope",
    "//evil.example/",
  ])("sends %s to the same page at the site's own origin", (page) => {
    const [, origin] = /^PUBLIC_URL = "(.+)"$/m.exec(wranglerToml)!;
    expect(movedTo(new URL(FIRST_ORIGIN + page))).toBe(origin + page);
  });

  it.each([
    "https://rizume.app/skyscrapers",
    "https://pr-155-rizume.sugyan.workers.dev/skyscrapers",
    "http://127.0.0.1:8787/skyscrapers",
    "http://localhost:5173/",
  ])("leaves %s alone", (url) => {
    expect(movedTo(new URL(url))).toBeNull();
  });
});

describe("isDate", () => {
  it("accepts real dates only", () => {
    expect(isDate("2026-12-09")).toBe(true);
    expect(isDate("2028-02-29")).toBe(true);
    expect(isDate("2026-02-29")).toBe(false);
    expect(isDate("2026-13-01")).toBe(false);
    expect(isDate("2026-1-01")).toBe(false);
    expect(isDate("20261209")).toBe(false);
  });
});

describe("paths", () => {
  it("round-trips through routeFor", () => {
    expect(routeFor(dayPath("guchopa-2", "2026-12-09"))).toEqual({
      page: "day",
      genre: "guchopa-2",
      date: "2026-12-09",
    });
    expect(routeFor(dailyPath("guchopa-2", "2026-12-09", "advanced"))).toEqual({
      page: "daily",
      genre: "guchopa-2",
      date: "2026-12-09",
      tier: "advanced",
    });
    const replay = {
      genre: "guchopa-2",
      date: "2026-12-09",
      tier: "advanced",
      id: PLAY,
    };
    expect(routeFor(replayPath(replay))).toEqual({ page: "replay", ...replay });
    expect(routeFor(archivePath("guchopa-2"))).toEqual({
      page: "archive",
      genre: "guchopa-2",
    });
    expect(routeFor(freePlayPath("guchopa-2"))).toEqual({
      page: "free-play",
      genre: "guchopa-2",
    });
    expect(routeFor(puzzlePath("guchopa-2", PUZZLE))).toEqual({
      page: "free-puzzle",
      genre: "guchopa-2",
      id: PUZZLE,
    });
    expect(routeFor(playerPath(PLAYER))).toEqual({
      page: "player",
      id: PLAYER,
    });
  });

  it("names the archive's page in the query string", () => {
    expect(archivePath("skyscrapers")).toBe("/skyscrapers/archive");
    expect(archivePath("skyscrapers", "2026-12-08")).toBe(
      "/skyscrapers/archive?to=2026-12-08",
    );
  });
});
