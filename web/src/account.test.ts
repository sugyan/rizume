import { afterEach, describe, expect, it, vi } from "vitest";
import {
  accountName,
  blueskyAccount,
  fetchMe,
  hasGoogleAccount,
  isLoggedIn,
  logOut,
  loginPath,
  parseLoginSearch,
  safeReturnTo,
  saveShowName,
  saveShowReplays,
  type Me,
} from "./account";

function respond(status: number, body?: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(body === undefined ? null : JSON.stringify(body), {
          status,
        }),
    ),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const ANONYMOUS: Me = {
  uid: "0123456789abcdef0123456789abcdef",
  identities: [],
  showName: null,
  publicId: null,
  showReplays: null,
};

const ALICE: Me = {
  uid: "0123456789abcdef0123456789abcdef",
  identities: [
    {
      provider: "atproto",
      subject: "did:plc:aliceaaaaaaaaaaaaaaaaaaa",
      handle: "alice.test",
    },
  ],
  showName: null,
  publicId: null,
  showReplays: null,
};

/** Alice, once she logs in with Google as well. */
const GOOGLE = {
  provider: "google",
  subject: "110000000000000000001",
  handle: null,
};

describe("fetchMe", () => {
  it("returns who the visitor is", async () => {
    respond(200, ALICE);
    await expect(fetchMe()).resolves.toEqual(ALICE);
    expect(fetch).toHaveBeenCalledWith("/api/me", { signal: undefined });
  });

  it("rejects on an HTTP error", async () => {
    respond(500, { error: { code: "internal", message: "internal error" } });
    await expect(fetchMe()).rejects.toThrow("HTTP 500");
  });
});

describe("the visitor's logins", () => {
  it.each([
    ["none", [], false, false, false],
    ["Bluesky", [ALICE.identities[0]], true, true, false],
    ["Google", [GOOGLE], true, false, true],
    ["both", [GOOGLE, ALICE.identities[0]], true, true, true],
  ])("tells %s", (_, identities, loggedIn, bluesky, google) => {
    const me = { ...ANONYMOUS, identities };
    expect(isLoggedIn(me)).toBe(loggedIn);
    expect(blueskyAccount(me)).toBe(bluesky ? ALICE.identities[0] : null);
    expect(hasGoogleAccount(me)).toBe(google);
  });
});

describe("accountName", () => {
  it("is null for a visitor who didn't log in", () => {
    expect(accountName(ANONYMOUS)).toBeNull();
  });

  it("is null for one with a Google account only, which has no name", () => {
    expect(accountName({ ...ALICE, identities: [GOOGLE] })).toBeNull();
  });

  it("is the Bluesky handle", () => {
    expect(accountName(ALICE)).toBe("@alice.test");
  });

  it("is the DID when the handle didn't verify", () => {
    const me = {
      ...ALICE,
      identities: [{ ...ALICE.identities[0], handle: null }],
    };
    expect(accountName(me)).toBe("did:plc:aliceaaaaaaaaaaaaaaaaaaa");
  });
});

describe("logOut", () => {
  it("posts to the Worker", async () => {
    respond(204);
    await expect(logOut()).resolves.toBeUndefined();
    expect(fetch).toHaveBeenCalledWith("/oauth/logout", { method: "POST" });
  });

  it("rejects when the Worker refuses", async () => {
    respond(403, { error: { code: "forbidden", message: "forbidden" } });
    await expect(logOut()).rejects.toThrow("HTTP 403");
  });
});

describe("saveShowName", () => {
  it("sends the choice, and returns what others see", async () => {
    const shown = { showName: true, publicId: "f".repeat(32) };
    respond(200, shown);
    await expect(saveShowName(true)).resolves.toEqual(shown);
    expect(fetch).toHaveBeenCalledWith("/api/me/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"showName":true}',
    });
  });

  it("rejects when the Worker refuses", async () => {
    respond(403, { error: { code: "login_required", message: "Log in" } });
    await expect(saveShowName(true)).rejects.toThrow("HTTP 403");
  });
});

describe("saveShowReplays", () => {
  it("sends the choice", async () => {
    respond(200, { showReplays: false });
    await expect(saveShowReplays(false)).resolves.toEqual({
      showReplays: false,
    });
    expect(fetch).toHaveBeenCalledWith("/api/me/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"showReplays":false}',
    });
  });

  it("rejects when the Worker fails", async () => {
    respond(500, { error: { code: "internal", message: "internal error" } });
    await expect(saveShowReplays(true)).rejects.toThrow("HTTP 500");
  });
});

describe("safeReturnTo", () => {
  it.each([
    "/",
    "/skyscrapers",
    "/skyscrapers/2026-12-14/beginner",
    "/skyscrapers/free?n=7&seed=123&difficulty=hard",
    "/login?returnTo=%2Fskyscrapers",
    "/apis",
    "/oauthx",
    "/skyscrapers/api",
  ])("keeps %s", (path) => {
    expect(safeReturnTo(path)).toBe(path);
  });

  it.each([
    null,
    "",
    "skyscrapers",
    "https://evil.example/",
    "//evil.example/",
    "/\\evil.example/",
    "javascript:alert(1)",
    "/skyscrapers\n",
    "/skyscrapers\u0085",
    "/api",
    "/api/me",
    "/api?x=1",
    "/oauth",
    "/oauth/login?handle=alice.test",
    "/oauth#top",
  ])("refuses %j", (path) => {
    expect(safeReturnTo(path)).toBe("/");
  });

  it("keeps a path of up to 1024 bytes", () => {
    const longest = `/${"a".repeat(1023)}`;
    expect(safeReturnTo(longest)).toBe(longest);
    expect(safeReturnTo(`${longest}a`)).toBe("/");
    // Bytes in UTF-8, as the Worker counts them, not characters.
    expect(safeReturnTo(`/${"é".repeat(512)}`)).toBe("/");
  });
});

describe("loginPath", () => {
  it("leaves out the top page", () => {
    expect(loginPath("/")).toBe("/login");
  });

  it("carries where to come back to", () => {
    expect(loginPath("/skyscrapers/free?n=7&seed=1")).toBe(
      "/login?returnTo=%2Fskyscrapers%2Ffree%3Fn%3D7%26seed%3D1",
    );
  });

  it("round-trips through the login page's query string", () => {
    const returnTo = "/skyscrapers/2026-12-14/beginner";
    const search = loginPath(returnTo).slice("/login".length);
    expect(parseLoginSearch(search).returnTo).toBe(returnTo);
  });
});

describe("parseLoginSearch", () => {
  it("reads an empty query string", () => {
    expect(parseLoginSearch("")).toEqual({
      error: null,
      handle: "",
      returnTo: "/",
    });
  });

  it("reads what the Worker sends back", () => {
    expect(
      parseLoginSearch(
        "?error=handle&handle=alice.test&returnTo=%2Fskyscrapers",
      ),
    ).toEqual({
      error: "handle",
      handle: "alice.test",
      returnTo: "/skyscrapers",
    });
    expect(parseLoginSearch("?error=cancelled").error).toBe("cancelled");
    expect(parseLoginSearch("?error=taken").error).toBe("taken");
    expect(parseLoginSearch("?error=failed").error).toBe("failed");
  });

  it("reads an unknown error as a failure", () => {
    expect(parseLoginSearch("?error=server_error").error).toBe("failed");
  });

  it("refuses a returnTo that leaves the site", () => {
    expect(parseLoginSearch("?returnTo=https://evil.example/").returnTo).toBe(
      "/",
    );
    expect(parseLoginSearch("?returnTo=javascript:alert(1)").returnTo).toBe(
      "/",
    );
  });
});
