import type { GameAction } from "../../players/skyscrapers";
import { describe, expect, it } from "vitest";
import { PlayRecorder } from "./recorder";

/** A clock that moves only when told to. */
function fakeClock(start = 10_000) {
  let now = start;
  return {
    now: () => now,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

describe("PlayRecorder", () => {
  it("times the play from Start", () => {
    const clock = fakeClock();
    const recorder = new PlayRecorder(clock.now);
    expect(recorder.elapsed()).toBe(0);
    clock.advance(1500);
    expect(recorder.elapsed()).toBe(1500);
  });

  it("logs events at the timer's time", () => {
    const clock = fakeClock();
    const recorder = new PlayRecorder<GameAction>(clock.now);
    clock.advance(1200.4);
    recorder.record({
      kind: "action",
      action: { type: "SET_VALUE", value: 3 },
    });
    clock.advance(300.3);
    recorder.record({ kind: "hint" });
    expect(recorder.finish().events).toEqual([
      {
        at: 1200,
        event: { kind: "action", action: { type: "SET_VALUE", value: 3 } },
      },
      { at: 1501, event: { kind: "hint" } },
    ]);
  });

  it("leaves pauses out of the time", () => {
    const clock = fakeClock();
    const recorder = new PlayRecorder(clock.now);
    clock.advance(1000);
    recorder.pause();
    expect(recorder.paused).toBe(true);
    clock.advance(60_000);
    expect(recorder.elapsed()).toBe(1000);
    // Anything that comes while paused is logged at the pause's time.
    recorder.record({ kind: "action", action: { type: "DESELECT" } });
    recorder.resume();
    expect(recorder.paused).toBe(false);
    clock.advance(500);
    expect(recorder.finish()).toEqual({
      timeMs: 1500,
      events: [
        { at: 1000, event: { kind: "pause" } },
        { at: 1000, event: { kind: "action", action: { type: "DESELECT" } } },
        { at: 1000, event: { kind: "resume", pausedMs: 60_000 } },
      ],
    });
  });

  it("pauses and resumes once each", () => {
    const clock = fakeClock();
    const recorder = new PlayRecorder(clock.now);
    recorder.resume();
    clock.advance(100);
    recorder.pause();
    clock.advance(100);
    recorder.pause();
    clock.advance(100);
    recorder.resume();
    recorder.resume();
    expect(recorder.finish()).toEqual({
      timeMs: 100,
      events: [
        { at: 100, event: { kind: "pause" } },
        { at: 100, event: { kind: "resume", pausedMs: 200 } },
      ],
    });
  });

  it("stops at finish", () => {
    const clock = fakeClock();
    const recorder = new PlayRecorder(clock.now);
    clock.advance(4000);
    const first = recorder.finish();
    expect(recorder.finished).toBe(true);
    clock.advance(4000);
    recorder.record({ kind: "action", action: { type: "UNDO" } });
    recorder.pause();
    expect(recorder.elapsed()).toBe(4000);
    expect(recorder.finish()).toEqual(first);
    expect(first).toEqual({ timeMs: 4000, events: [] });
  });

  it("stops at the pause if the play finishes while paused", () => {
    const clock = fakeClock();
    const recorder = new PlayRecorder(clock.now);
    clock.advance(2000);
    recorder.pause();
    clock.advance(9000);
    expect(recorder.finish().timeMs).toBe(2000);
    expect(recorder.paused).toBe(false);
  });

  // Each genre's player has a name of its own for the action.
  it.each(["CHECK", "check"])("counts hints and checks (%s)", (type) => {
    const recorder = new PlayRecorder(fakeClock().now);
    recorder.record({ kind: "hint" });
    recorder.record({ kind: "action", action: { type } });
    recorder.record({ kind: "hint" });
    recorder.record({ kind: "action", action: { type: "undo" } });
    expect(recorder.hintsUsed).toBe(2);
    expect(recorder.checksUsed).toBe(1);
  });
});
