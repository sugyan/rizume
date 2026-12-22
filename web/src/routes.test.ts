import { describe, expect, it } from "vitest";
import {
  archivePath,
  dailyPath,
  dayPath,
  isDate,
  playerPath,
  redirectFor,
  routeFor,
} from "./routes";

/** The id others know a player by, as the Worker issues them. */
const PLAYER = "0123456789abcdef0123456789abcdef";

describe("routeFor", () => {
  it.each([
    ["/", { page: "home" }],
    ["/skyscrapers", { page: "skyscrapers-day", date: null }],
    ["/skyscrapers/", { page: "skyscrapers-day", date: null }],
    [
      "/skyscrapers/2026-12-09",
      { page: "skyscrapers-day", date: "2026-12-09" },
    ],
    [
      "/skyscrapers/2026-12-09/",
      { page: "skyscrapers-day", date: "2026-12-09" },
    ],
    [
      "/skyscrapers/2026-12-09/beginner",
      { page: "skyscrapers-daily", date: "2026-12-09", tier: "beginner" },
    ],
    [
      "/skyscrapers/2026-12-09/tier-2",
      { page: "skyscrapers-daily", date: "2026-12-09", tier: "tier-2" },
    ],
    ["/skyscrapers/free", { page: "skyscrapers-free-play" }],
    ["/skyscrapers/free/", { page: "skyscrapers-free-play" }],
    ["/skyscrapers/archive", { page: "skyscrapers-archive" }],
    ["/skyscrapers/archive/", { page: "skyscrapers-archive" }],
    ["/guchopa/free", { page: "guchopa-free-play" }],
    ["/guchopa", { page: "guchopa-free-play" }],
    ["/login", { page: "login" }],
    ["/login/", { page: "login" }],
    ["/me", { page: "me" }],
    ["/me/", { page: "me" }],
    ["/settings", { page: "settings" }],
    ["/settings/", { page: "settings" }],
    [`/players/${PLAYER}`, { page: "player", id: PLAYER }],
    [`/players/${PLAYER}/`, { page: "player", id: PLAYER }],
  ])("shows %s as %j", (pathname, route) => {
    expect(routeFor(pathname)).toEqual(route);
  });

  it.each([
    "/nope",
    "/skyscrapers/free/extra",
    "/skyscrapers/archive/2026-12-09",
    "/archive",
    "/skyscrapers/2026-12-9",
    "/skyscrapers/2026-02-30",
    "/skyscrapers/today",
    "/skyscrapers/2026-12-09/Beginner",
    "/skyscrapers/2026-12-09/beginner/extra",
    "/skyscrapers//2026-12-09",
    "/guchopa/2026-12-09",
    "/guchopa/archive",
    "/guchopa/free/extra",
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
    "/guchopa/free",
    "/login",
  ])("keeps %s", (pathname) => {
    expect(redirectFor(pathname)).toBeNull();
  });

  it.each([
    ["/skyscrapers/", "/skyscrapers"],
    ["/skyscrapers/free/", "/skyscrapers/free"],
    ["/skyscrapers/2026-12-09//", "/skyscrapers/2026-12-09"],
    ["/guchopa", "/guchopa/free"],
    ["/guchopa/", "/guchopa/free"],
    ["/login/", "/login"],
    ["//", "/"],
  ])("sends %s to %s", (pathname, target) => {
    expect(redirectFor(pathname)).toBe(target);
  });

  it.each(["/nope", "/nope/", "//evil.example/", "/skyscrapers/2026-02-30/"])(
    "leaves %s, which has no page, alone",
    (pathname) => {
      expect(redirectFor(pathname)).toBeNull();
    },
  );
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
    expect(routeFor(dayPath("2026-12-09"))).toEqual({
      page: "skyscrapers-day",
      date: "2026-12-09",
    });
    expect(routeFor(dailyPath("2026-12-09", "advanced"))).toEqual({
      page: "skyscrapers-daily",
      date: "2026-12-09",
      tier: "advanced",
    });
    expect(routeFor(archivePath())).toEqual({ page: "skyscrapers-archive" });
    expect(routeFor(playerPath(PLAYER))).toEqual({
      page: "player",
      id: PLAYER,
    });
  });

  it("names the archive's page in the query string", () => {
    expect(archivePath()).toBe("/skyscrapers/archive");
    expect(archivePath("2026-12-08")).toBe(
      "/skyscrapers/archive?to=2026-12-08",
    );
  });
});
