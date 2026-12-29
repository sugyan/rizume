import type { Page } from "@playwright/test";
import { formMessages } from "../messages";

/**
 * Opens the choice of everything by itself in the form for a new puzzle, where it is
 * closed.
 */
export async function openOwnChoice(page: Page) {
  const button = page.getByRole("button", { name: formMessages.ownChoice });
  if ((await button.getAttribute("aria-expanded")) === "false")
    await button.click();
}
