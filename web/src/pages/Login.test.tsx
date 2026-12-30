// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import "../../players/shared/test-setup";
import Login from "./Login";

function show(search: string) {
  window.history.replaceState(null, "", `/login${search}`);
  render(<Login />);
}

/** Where the button sends the form that it is in, and what with. */
function target(button: string): string {
  const { form } = screen.getByRole<HTMLButtonElement>("button", {
    name: button,
  });
  const fields = new URLSearchParams(
    [...new FormData(form!)].map(([name, value]) => [name, String(value)]),
  );
  return `${form!.method} ${form!.getAttribute("action")}?${fields}`;
}

it("starts a login with Google or Bluesky", () => {
  show("");
  expect(target("Continue with Google")).toBe("get /oauth/google/login?");
  expect(target("Log in with Bluesky")).toBe("get /oauth/login?handle=");
  expect(screen.queryByRole("alert")).toBeNull();
});

it("comes back to the page that led here, and says what went wrong", () => {
  show("?error=handle&handle=alice.tset&returnTo=%2Fme");
  expect(target("Continue with Google")).toBe(
    "get /oauth/google/login?returnTo=%2Fme",
  );
  expect(target("Log in with Bluesky")).toBe(
    "get /oauth/login?returnTo=%2Fme&handle=alice.tset",
  );
  expect(screen.getByRole("link", { name: "Go back" })).toHaveAttribute(
    "href",
    "/me",
  );
  expect(screen.getByRole("alert").textContent).toMatch(/^No Bluesky account/);
});
