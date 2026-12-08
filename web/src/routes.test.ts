import { describe, expect, it } from "vitest";
import { pageFor, redirectFor } from "./routes";

describe("pageFor", () => {
  it.each([
    ["/", "home"],
    ["/skyscrapers/free", "skyscrapers-free-play"],
    ["/skyscrapers", "skyscrapers-free-play"],
    ["/skyscrapers/", "skyscrapers-free-play"],
    ["/skyscrapers/free/", "skyscrapers-free-play"],
  ])("shows %s as %s", (pathname, page) => {
    expect(pageFor(pathname)).toBe(page);
  });

  it.each([
    "/nope",
    "/skyscrapers/2026-12-08",
    "/skyscrapers/free/extra",
    "/Skyscrapers",
    "/api",
    "/index.html",
  ])("has no page at %s", (pathname) => {
    expect(pageFor(pathname)).toBe("not-found");
  });
});

describe("redirectFor", () => {
  it.each(["/", "/skyscrapers/free"])("keeps %s", (pathname) => {
    expect(redirectFor(pathname)).toBeNull();
  });

  it.each([
    ["/skyscrapers", "/skyscrapers/free"],
    ["/skyscrapers/", "/skyscrapers/free"],
    ["/skyscrapers/free/", "/skyscrapers/free"],
    ["//", "/"],
  ])("sends %s to %s", (pathname, target) => {
    expect(redirectFor(pathname)).toBe(target);
  });

  it.each(["/nope", "/nope/", "//evil.example/", "/skyscrapers/2026-12-08"])(
    "leaves %s, which has no page, alone",
    (pathname) => {
      expect(redirectFor(pathname)).toBeNull();
    },
  );
});
