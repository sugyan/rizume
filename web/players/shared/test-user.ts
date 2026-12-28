import { act } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { vi } from "vitest";
import { HINT_SETTLE_MS } from "./HintPanel";

/** Moves the clock of a test, which is that of `unhurriedUser` or another fake one. */
export function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** Lets the moment pass in which the buttons of a hint take no press. */
export const settle = () => wait(HINT_SETTLE_MS);

/**
 * Somebody who takes that moment before every press, on a clock that only the test
 * moves. `vi.useRealTimers` and `vi.unstubAllGlobals` give the real one back.
 */
export function unhurriedUser(): UserEvent {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  // Testing Library goes on by itself only on a clock of Jest.
  const { advanceTimersByTime } = vi;
  vi.stubGlobal("jest", { advanceTimersByTime });
  return userEvent.setup({ delay: HINT_SETTLE_MS, advanceTimers: wait });
}
