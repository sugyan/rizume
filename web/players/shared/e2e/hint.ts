import type { Page } from "@playwright/test";
import { HINT_SETTLE_MS } from "../HintPanel";

/**
 * Takes the wait out of the hints on every page that is opened from now on: the
 * moment in which their buttons take no press is over at once. A game that is won
 * by its hints alone has a hundred of these.
 */
export async function withoutSettling(page: Page) {
  await page.addInitScript((moment) => {
    const { setTimeout } = window;
    const sooner = (run: TimerHandler, delay?: number, ...told: unknown[]) =>
      setTimeout(run, delay === moment ? 0 : delay, ...told);
    window.setTimeout = sooner as typeof setTimeout;
  }, HINT_SETTLE_MS);
}
