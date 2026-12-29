/*
 * Whole games on the real engine: its hints lead from the first cell to the
 * solved board, the keyboard alone solves a puzzle, and a solved board moves
 * nothing on the page.
 */
import { expect, test } from "@playwright/test";
import { withoutSettling } from "../../shared/e2e/hint";
import { defaultMessages } from "../messages";
import {
  allGenerated,
  cellAt,
  consoleProblems,
  foundPuzzles,
  generated,
  HAND_NAMES,
  linkTo,
  shownNames,
  solvedNames,
  typeFromCorner,
  typeSolution,
  whatIfDifficulties,
} from "./support";
import {
  boardMarks,
  expectHintsUsed,
  followHints,
  hintPanel,
  inHint,
  kindsOf,
} from "./hints";
import {
  CONTROLS,
  excess,
  expectOneRow,
  LAYOUT,
  overflow,
  shownBoard,
  shownButtons,
} from "./layout";

/** `three-hands.spec.ts` plays the others. */
const twoHandPuzzles = allGenerated().filter(
  ({ puzzle }) => puzzle.rules.hands === 2,
);

test.describe("the hints of the engine", () => {
  // A whole game through the hint panel is hundreds of clicks, each of which
  // waits for the page; a slow machine needs more than the usual time.
  test.describe.configure({ timeout: 90_000 });
  test.beforeEach(({ page }) => withoutSettling(page));

  test("solve an easy puzzle, one row or column at a time", async ({
    page,
  }) => {
    const easy = generated("easy");
    const problems = consoleProblems(page);
    await page.goto(easy.link);
    await expect(page.getByRole("grid")).toBeVisible();

    const hints = await followHints(page);
    // An easy step points at its line and then explains it.
    expect(new Set(hints.map((frames) => kindsOf(frames).join(" ")))).toEqual(
      new Set(["nudge explanation"]),
    );

    expect(await shownNames(page)).toEqual(
      solvedNames(easy.puzzle, easy.solution),
    );
    await expectHintsUsed(page, hints.length);
    await expect(page.getByRole("status")).toHaveText("Solved!");
    expect(problems).toEqual([]);
  });

  test("solve a puzzle that needs a what-if", async ({ page }) => {
    const { puzzle, solution, link } = generated("master");
    const problems = consoleProblems(page);
    await page.goto(link);
    await expect(page.getByRole("grid")).toBeVisible();

    const hints = await followHints(page);
    // A what-if assumes a hand, follows what it forces and ends in a contradiction.
    const whatIfs = hints
      .map(kindsOf)
      .filter((kinds) => kinds.includes("assumption"));
    expect(whatIfs.length).toBeGreaterThan(0);
    // The engine makes no puzzle with more of them.
    expect(whatIfs.length).toBeLessThanOrEqual(3);
    for (const kinds of whatIfs) {
      expect(kinds.slice(0, 2)).toEqual(["nudge", "assumption"]);
      expect(kinds.slice(-2)).toEqual(["contradiction", "conclusion"]);
      expect(kinds.slice(2, -2).length).toBeGreaterThan(0);
      expect(new Set(kinds.slice(2, -2))).toEqual(new Set(["implication"]));
    }

    expect(await shownNames(page)).toEqual(solvedNames(puzzle, solution));
    await expectHintsUsed(page, hints.length);
    expect(problems).toEqual([]);
  });

  test.describe("on a phone", () => {
    test.use({ hasTouch: true, viewport: { width: 360, height: 740 } });

    // Every puzzle of the two hardest tiers, and every one that is larger than most.
    const tiers = whatIfDifficulties();
    const played = twoHandPuzzles.filter(
      ({ puzzle, result }) =>
        ["expert", "master"].includes(result.difficulty) || puzzle.size >= 10,
    );
    for (const { name, puzzle, result, solution, link } of played) {
      test(`solve the ${result.difficulty} puzzle ${name}, and show the cells that they fill`, async ({
        page,
      }) => {
        // The largest board takes a few hundred frames.
        test.setTimeout(180_000);
        const problems = consoleProblems(page);
        await page.goto(link);
        await expect(page.getByRole("grid")).toBeVisible();
        const { beyond } = await shownBoard(page);
        const places = new Set<number>();
        const hints = await followHints(page, {
          press: (button) => button.tap(),
          look: async () => {
            // A board that is wider than its frame has scrolled to the cells,
            // unless they are too far apart to be in view together.
            const { frame, scrolled, targets } = await shownBoard(page);
            places.add(scrolled);
            if (targets === null) return;
            if (targets.right - targets.left > frame.right - frame.left - 16)
              return;
            expect(targets.left).toBeGreaterThanOrEqual(frame.left);
            expect(targets.right).toBeLessThanOrEqual(frame.right);
          },
        });
        expect(
          hints.some((frames) => kindsOf(frames).includes("contradiction")),
        ).toBe(tiers.includes(result.difficulty));
        expect(await shownNames(page)).toEqual(solvedNames(puzzle, solution));
        // The hints lead to both sides of a board that scrolls, and move no other one.
        if (beyond.across > 0)
          expect(Math.max(...places)).toBeGreaterThan(beyond.across / 2);
        else expect([...places]).toEqual([0]);
        expect(problems).toEqual([]);
      });
    }
  });

  for (const technique of ["last-pair", "group-count"] as const) {
    test(`explain a ${technique} in stages, in a game that they solve`, async ({
      page,
    }) => {
      const request = foundPuzzles().staged[technique];
      const problems = consoleProblems(page);
      await page.goto(linkTo(request));
      await expect(page.getByRole("grid")).toBeVisible();

      const { name } = defaultMessages.hints.technique[technique];
      const seen: Awaited<ReturnType<typeof boardMarks>>[][] = [];
      const hints = await followHints(page, {
        look: async ({ title }, at) => {
          if (title !== name) return;
          if (at === 1) seen.push([]);
          seen.at(-1)?.push(await boardMarks(page));
        },
      });

      const staged = hints.filter(([nudge]) => nudge?.title === name);
      expect(staged.length).toBeGreaterThan(0);
      expect(seen).toHaveLength(staged.length);
      for (const [index, frames] of staged.entries()) {
        // The nudge, and then explanations that share its title: three for a
        // last-pair, and one per kind of group and the count for a group-count.
        const [first, ...stages] = kindsOf(frames);
        expect(first).toBe("nudge");
        expect(new Set(stages)).toEqual(new Set(["explanation"]));
        expect(new Set(frames.map(({ title }) => title))).toEqual(
          new Set([name]),
        );
        const [nudge, ...boards] = seen[index] ?? [];
        expect(nudge).toEqual({ ghosts: 0, targets: 0, broken: 0, groups: 0 });
        const last = boards.at(-1);
        expect(last?.ghosts).toBe(last?.targets);
        expect(last?.broken).toBe(0);
        if (technique === "last-pair") {
          expect(stages).toHaveLength(3);
          const [need, trial, end] = boards;
          expect(need).toEqual({ ghosts: 0, targets: 2, broken: 0, groups: 0 });
          // The trial fills the whole line and marks the three in a row or the sign that it breaks.
          expect(trial?.targets).toBe(2);
          expect(trial?.ghosts).toBeGreaterThanOrEqual(2);
          expect(trial?.broken).toBeGreaterThanOrEqual(2);
          expect(end).toEqual({ ghosts: 2, targets: 2, broken: 0, groups: 0 });
        } else {
          expect(stages.length).toBeGreaterThanOrEqual(2);
          // Every kind of group has a frame with its groups; the count has all of them.
          const kinds = boards.slice(0, -1);
          for (const board of kinds) {
            expect(board.groups).toBeGreaterThan(0);
            expect(board.ghosts).toBe(0);
          }
          expect(last?.groups).toBe(
            kinds.reduce((sum, { groups }) => sum + groups, 0),
          );
        }
      }

      await expectHintsUsed(page, hints.length);
      expect(problems).toEqual([]);
    });
  }

  test("explain a rectangle side by side, in an expert game that needs no what-if", async ({
    page,
  }) => {
    const request = foundPuzzles().staged.rectangle;
    const problems = consoleProblems(page);
    await page.goto(linkTo(request));
    await expect(page.getByRole("grid")).toBeVisible();

    const name = defaultMessages.hints.technique.rectangle.name;
    const seen: unknown[] = [];
    const hints = await followHints(page, {
      look: async ({ title }) => {
        if (!title.startsWith(name)) return;
        const ways = await hintPanel(page).getByRole("img").count();
        seen.push({ title, ways, ...(await boardMarks(page)) });
      },
    });
    // The corners are outlined where the hint speaks of all four. The first side
    // and the line of the step list the ways to complete them.
    const plain = { title: name, ways: 0, ghosts: 0, targets: 0, broken: 0 };
    const side = (at: number) => `${name} (side ${at} of 3)`;
    expect(seen).toEqual([
      { ...plain, groups: 0 },
      { ...plain, groups: 1 },
      { ...plain, groups: 0, title: side(1), ways: 3 },
      { ...plain, groups: 0, title: side(2) },
      { ...plain, groups: 0, title: side(3) },
      { ...plain, groups: 1 },
      { ...plain, groups: 0, ways: 1, ghosts: 4, targets: 4 },
    ]);
    expect(new Set(hints.flatMap(kindsOf))).toEqual(
      new Set(["nudge", "explanation"]),
    );

    await expectHintsUsed(page, hints.length);
    expect(problems).toEqual([]);
  });

  test("tell a chain that no puzzle asks for deduction by deduction, and lead on to the end", async ({
    page,
  }) => {
    // One right entry of a player can leave a board on which every what-if
    // is longer than the chains of the puzzles that the engine makes. The
    // hint is then the shortest of them, however long.
    const { request, entry, deductions, placed } = foundPuzzles().beyond;
    const problems = consoleProblems(page);
    await page.goto(linkTo(request));
    await expect(page.getByRole("grid")).toBeVisible();
    await cellAt(page, entry.cell).click();
    await page.keyboard.press(String(entry.hand + 1));
    await expect(cellAt(page, entry.cell)).toHaveAccessibleName(
      new RegExp(`, ${HAND_NAMES[entry.hand]}`),
    );

    await page.getByRole("button", { name: "Hint" }).click();
    const panel = hintPanel(page);
    const title = panel.getByRole("heading");
    await expect(title).toHaveText("What if? Long chain");
    expect(deductions).toBeGreaterThan(4);
    // The technique, the assumption, every deduction, the contradiction and the conclusion.
    await expect(panel).toContainText(`Step 1 of ${deductions + 4}`);
    await inHint(page, "Next").click();
    await expect(title).toHaveText("Suppose…");
    for (let told = 1; told <= deductions; told += 1) {
      await inHint(page, "Next").click();
      await expect(title).toHaveText(`Then… (${told} of ${deductions})`);
      await expect(panel.locator(".guchopa-hint-frame")).toHaveAttribute(
        "data-kind",
        "implication",
      );
      // Every deduction shows the cells that it fills, one at least, and the
      // hands before it stay on the board.
      await expect(
        page.locator(".guchopa-cell[data-highlight='target']").first(),
      ).toBeVisible();
      expect((await boardMarks(page)).ghosts).toBeGreaterThan(told / 2);
    }
    await inHint(page, "Next").click();
    await expect(title).toHaveText("Contradiction");
    await inHint(page, "Next").click();
    await expect(title).toHaveText("Conclusion");
    await expect(panel).toContainText(
      `Step ${deductions + 4} of ${deductions + 4}`,
    );
    await inHint(page, "Apply").click();
    await expect(panel).toBeHidden();
    await expect(cellAt(page, placed.cell)).toHaveAccessibleName(
      new RegExp(`, ${HAND_NAMES[placed.hand]}`),
    );

    // The entry was a right one: the hints lead on to the solved board.
    const hints = await followHints(page);
    expect(hints.length).toBeGreaterThan(0);
    await expect(page.getByText("Solved!")).toBeVisible();
    await expectHintsUsed(page, hints.length + 1);
    expect(problems).toEqual([]);
  });
});

test.describe("the keyboard alone", () => {
  test("solves a small puzzle", async ({ page }) => {
    const { puzzle, solution, link } = generated("small");
    const problems = consoleProblems(page);
    await page.goto(link);
    await expect(page.getByRole("grid")).toBeVisible();

    // Tab leads to the board, which is one stop: a cell of it has the focus.
    const focused = page.locator(".guchopa-cell:focus");
    for (
      let presses = 0;
      presses < 10 && (await focused.count()) === 0;
      presses += 1
    ) {
      await page.keyboard.press("Tab");
    }
    await expect(focused).toHaveCount(1);
    // The selection stops at the edges, so this ends in the top left cell.
    for (let step = 1; step < puzzle.size; step += 1) {
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("ArrowLeft");
    }
    await expect(
      page.getByRole("gridcell", { name: /^Row 1, column 1,/ }),
    ).toBeFocused();

    await typeFromCorner(page, solution);
    await expect(page.getByText("Solved!")).toBeVisible();
    expect(await shownNames(page)).toEqual(solvedNames(puzzle, solution));
    expect(problems).toEqual([]);
  });
});

test.describe("a solved board", { tag: LAYOUT }, () => {
  const largest = generated("largest");
  // This one is whole on a phone, where the largest one scrolls in its frame.
  const large = generated("large");

  for (const [width, height] of [
    [1280, 800],
    [360, 740],
  ] as const) {
    test.describe(`in a window of ${width} by ${height}`, () => {
      test.use({ viewport: { width, height } });

      for (const { puzzle, solution, link } of [largest, large]) {
        const size = `${puzzle.size} by ${puzzle.size}`;
        test(`of ${size} cells keeps its controls in place and the page in view`, async ({
          page,
        }) => {
          await page.goto(link);
          await expect(page.getByRole("grid")).toBeVisible();
          const places = () =>
            Promise.all(
              ["Undo", "Reset", "Check"].map((name) =>
                page.getByRole("button", { name, exact: true }).boundingBox(),
              ),
            );
          const before = await places();
          await expectOneRow(page);
          expect(await excess(page)).toBe(0);
          const { beyond } = await shownBoard(page);

          await typeSolution(page, solution);
          await expect(page.getByText("Solved!")).toBeVisible();
          expect(await places()).toEqual(before);
          for (const { name, space, hidden } of await shownButtons(
            page,
            `${CONTROLS} button, .guchopa-outcome button`,
          )) {
            expect(
              space,
              `the space beside the label of ${name}`,
            ).toBeGreaterThan(4);
            expect(hidden, `what ${name} does not show of its label`).toBe(0);
          }
          // The next puzzle is offered under the controls.
          const next = page.getByRole("button", { name: "Next puzzle" });
          await expect(next).toBeInViewport({ ratio: 1 });
          expect((await next.boundingBox())?.y).toBeGreaterThan(
            before[0]?.y ?? Infinity,
          );
          // Under a board that does not fit into the window, the line with the seed is not in view.
          if (beyond.across === 0) expect(await excess(page)).toBe(0);
          expect(await page.evaluate(() => window.scrollY)).toBe(0);
        });
      }
    });
  }

  for (const [width, height] of [
    [360, 740],
    [390, 844],
  ] as const) {
    test.describe(`with larger text in a window of ${width} by ${height}`, () => {
      test.use({ hasTouch: true, viewport: { width, height } });

      test("keeps its controls in one row and within reach", async ({
        page,
      }) => {
        await page.goto(largest.link);
        await expect(page.getByRole("grid")).toBeVisible();
        // Everything one eighth larger, as for a visitor who sets a larger
        // font size: the row has that much room to spare in any font.
        await page.addStyleTag({ content: "html { font-size: 112.5%; }" });
        await expectOneRow(page);

        await typeSolution(page, largest.solution);
        await expect(page.getByText("Solved!")).toBeVisible();
        await expectOneRow(page);
        expect(await overflow(page)).toBe(0);
        // The page can be higher than the window now. Then it scrolls, and nothing covers a button.
        for (const button of await page
          .locator("button:not([aria-disabled])")
          .all()) {
          await button.tap({ trial: true });
        }
      });
    });
  }
});
