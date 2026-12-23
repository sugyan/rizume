import { useEffect, useState } from "react";
import { fetchReplay, type ReplayResult } from "./replay/api";
import {
  advance,
  usualSpeed,
  type Playback,
  type Speed,
} from "./replay/playback";

export type ReplayState = { status: "loading" } | ReplayResult;

/** Loads the replay of the play `id`. */
export function useReplay(id: string): ReplayState {
  const [state, setState] = useState<ReplayState>({ status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    fetchReplay(id, controller.signal).then(setState, (error: unknown) => {
      if (controller.signal.aborted) return;
      setState({
        status: "error",
        message: error instanceof Error ? error.message : String(error),
      });
    });
    return () => controller.abort();
  }, [id]);
  return state;
}

/**
 * The most that a replay goes on in one step, in milliseconds. The browser
 * draws nothing while the page is hidden, and the replay then waits.
 */
const LONGEST_STEP_MS = 100;

/** Where a replay is, and how to move it. */
export interface ReplayClock {
  /** The time on the play's timer. */
  at: number;
  playing: boolean;
  speed: Speed;
  setSpeed: (speed: Speed) => void;
  /** Plays on, or from the start once the replay is over. */
  play: () => void;
  pause: () => void;
  /** Goes to a time, and plays on from there if it was playing. */
  seek: (at: number) => void;
  /** Keeps a replay where it is until the pointer that is down is up again. */
  hold: () => void;
}

/**
 * Runs a replay from its start: at once with `autoplay`, unless the visitor
 * asked their device for less motion.
 */
export function useReplayClock(
  playback: Playback<unknown>,
  autoplay: boolean,
): ReplayClock {
  const { endsAt } = playback;
  const [{ at, playing }, setClock] = useState(() => ({
    at: 0,
    playing:
      autoplay &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  }));
  const [speed, setSpeed] = useState(() => usualSpeed(playback));

  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!held) return;
    const release = () => setHeld(false);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [held]);

  const running = playing && !held;
  useEffect(() => {
    if (!running) return;
    let last: number | null = null;
    let request = requestAnimationFrame(function step(now) {
      if (last !== null) {
        const ms = Math.min(now - last, LONGEST_STEP_MS);
        setClock((clock) => {
          const at = advance(playback, clock.at, ms, speed);
          return { at, playing: at < endsAt };
        });
      }
      last = now;
      request = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(request);
  }, [running, playback, endsAt, speed]);

  return {
    at,
    playing,
    speed,
    setSpeed,
    play: () => setClock({ at: at < endsAt ? at : 0, playing: true }),
    pause: () => setClock({ at, playing: false }),
    seek: (at) => setClock((clock) => ({ ...clock, at })),
    hold: () => setHeld(true),
  };
}
