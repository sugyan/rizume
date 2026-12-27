import { expect, test } from "@playwright/test";
import { defaultMessages, boardOf, headerOf, puzzleOn } from "./support";

test("without a seed a puzzle comes, and its seed is shown", async ({
  page,
}) => {
  await page.goto("/");
  const seeds = new Set<string>();
  for (let k = 0; k < 2; k++) {
    await page.getByRole("button", { name: "Generate" }).click();
    await expect(boardOf(page)).toBeFocused();
    const line = await page.getByText(/^Seed: \d+$/).textContent();
    const seed = line!.replace("Seed: ", "");
    seeds.add(seed);
    await page.getByRole("button", { name: "New puzzle" }).click();
  }
  expect(seeds.size).toBe(2);
});

test("a typed seed gives the same puzzle twice", async ({ page }) => {
  await page.goto("/");
  const puzzles = [];
  for (let k = 0; k < 2; k++) {
    await page.getByRole("radio", { name: "8×8" }).check();
    await page.getByRole("radio", { name: "Medium" }).check();
    await page.getByLabel("Seed", { exact: true }).fill("12345678901234567890");
    await page.keyboard.press("Enter");
    puzzles.push(await puzzleOn(page));
    await expect(page.getByText("Seed: 12345678901234567890")).toBeVisible();
    await page.getByRole("button", { name: "New puzzle" }).click();
  }
  expect(puzzles[0].n).toBe(8);
  expect(puzzles[1]).toEqual(puzzles[0]);
});

test("a seed that is no number is refused in words", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Seed", { exact: true }).fill("12a");
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByRole("alert")).toHaveText(
    defaultMessages.form.seedInvalid,
  );
  await expect(boardOf(page)).toHaveCount(0);
});

test("every difficulty gives a puzzle that has it", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Easy", "Medium", "Hard", "Expert", "Master"]) {
    await page.getByRole("radio", { name }).check();
    await page.getByRole("button", { name: "Generate" }).click();
    await expect(headerOf(page)).toContainText(name);
    expect((await puzzleOn(page)).n).toBe(6);
    // Nothing above the player says that it has another one.
    const note = page.locator(".zebra-app > :not(.zebra-player) [role=status]");
    await expect(note).toHaveCount(0);
    await page.getByRole("button", { name: "New puzzle" }).click();
  }
});
