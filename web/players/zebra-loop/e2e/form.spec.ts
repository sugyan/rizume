import { expect, test, type Page } from "@playwright/test";
import { openOwnChoice } from "../../shared/e2e/form";
import { defaultMessages, boardOf, headerOf, puzzleOn } from "./support";

const radio = (page: Page, name: string) =>
  page.getByRole("radio", { name, exact: true });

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
  await openOwnChoice(page);
  await radio(page, "8×8").check();
  await radio(page, "Medium").check();
  const puzzles = [];
  for (let k = 0; k < 2; k++) {
    // The form that comes back has the same choice in sight.
    await expect(radio(page, "8×8")).toBeChecked();
    await expect(radio(page, "Medium")).toBeChecked();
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

test("every recommended puzzle comes as the form says", async ({ page }) => {
  await page.goto("/");
  for (const [tier, n, difficulty] of [
    ["Beginner", 6, "Easy"],
    ["Intermediate", 8, "Hard"],
    ["Advanced", 8, "Expert"],
  ] as const) {
    const choice = radio(page, `${tier} ${n}×${n} · ${difficulty}`);
    await choice.check();
    await page.getByRole("button", { name: "Generate" }).click();
    await expect(headerOf(page)).toContainText(difficulty);
    expect((await puzzleOn(page)).n).toBe(n);
    await page.getByRole("button", { name: "New puzzle" }).click();
    await expect(choice).toBeChecked();
    await expect(page.getByRole("group", { name: "Size" })).toHaveCount(0);
  }
});

test("every difficulty gives a puzzle that has it", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Easy", "Medium", "Hard", "Expert", "Master"]) {
    await openOwnChoice(page);
    await radio(page, name).check();
    await page.getByRole("button", { name: "Generate" }).click();
    await expect(headerOf(page)).toContainText(name);
    expect((await puzzleOn(page)).n).toBe(6);
    // Nothing above the player says that it has another one.
    const note = page.locator(".zebra-app > :not(.zebra-player) [role=status]");
    await expect(note).toHaveCount(0);
    await page.getByRole("button", { name: "New puzzle" }).click();
  }
});
