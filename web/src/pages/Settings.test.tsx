// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import "../../players/shared/test-setup";
import type { Identity } from "../account";
import type { MeState } from "../use-account";
import Settings from "./Settings";

const BLUESKY: Identity = {
  provider: "atproto",
  subject: "did:plc:aliceaaaaaaaaaaaaaaaaaaa",
  handle: "alice.test",
};
const GOOGLE: Identity = {
  provider: "google",
  subject: "110000000000000000001",
  handle: null,
};

const visitor = vi.hoisted(() => ({ state: { status: "loading" } as MeState }));
vi.mock(import("../use-account"), async (importOriginal) => ({
  ...(await importOriginal()),
  useMe: () => visitor.state,
}));

/** Shows the page at `/settings` and `search` to a visitor with these logins. */
function show(identities: Identity[], search = "") {
  visitor.state = {
    status: "ok",
    me: {
      uid: "0123456789abcdef0123456789abcdef",
      identities,
      showName: null,
      publicId: null,
      showReplays: null,
    },
  };
  window.history.replaceState(null, "", `/settings${search}`);
  render(<Settings />);
}

/** Where the button sends the form that it is in, and how. */
function target(button: string): string {
  const { form } = screen.getByRole<HTMLButtonElement>("button", {
    name: button,
  });
  return `${form?.method} ${form?.getAttribute("action")}`;
}

const seen = (text: string | RegExp) => screen.queryByText(text) !== null;

beforeEach(() => {
  // No profile from Bluesky. The handle is the one of the last login.
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it("only offers to log in while the visitor hasn't", () => {
  show([], "?error=failed");
  expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
    "href",
    "/login?returnTo=%2Fsettings",
  );
  expect(seen("How others see you")).toBe(false);
  expect(screen.queryByRole("button", { name: /with/ })).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("offers Bluesky to a player with a Google account, who has no name", () => {
  show([GOOGLE]);
  expect(seen("Logged in with Google.")).toBe(true);
  expect(seen(/^Others see you as Anonymous\./)).toBe(true);
  expect(screen.queryByRole("button", { name: "Anonymous" })).toBeNull();
  expect(target("Log in with Bluesky")).toBe("post /oauth/link");
  expect(screen.queryByRole("button", { name: /Google/ })).toBeNull();
});

it("fills in the handle again when adding a Bluesky account fails", () => {
  show([GOOGLE], "?error=handle&handle=alice.tset");
  expect(screen.getByRole("alert").textContent).toMatch(/^No Bluesky account/);
  expect(screen.getByLabelText("Bluesky handle")).toHaveValue("alice.tset");
});

it("offers Google to a player with a Bluesky account", () => {
  show([BLUESKY], "?error=taken");
  expect(seen("Logged in with Bluesky as @alice.test.")).toBe(true);
  expect(screen.getByRole("button", { name: "Anonymous" })).toBeVisible();
  expect(target("Continue with Google")).toBe("post /oauth/google/link");
  expect(screen.queryByLabelText("Bluesky handle")).toBeNull();
  expect(screen.getByRole("alert").textContent).toMatch(/can't be added/);
});

it("offers nothing to add to a player with both", () => {
  show([BLUESKY, GOOGLE]);
  expect(
    seen("You can log in with Google, or with Bluesky as @alice.test."),
  ).toBe(true);
  expect(screen.queryByRole("button", { name: /with/ })).toBeNull();
});
