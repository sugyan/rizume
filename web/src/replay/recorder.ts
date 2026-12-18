import type { PlayEvent, TimedEvent } from "./log";

/**
 * Times a daily play and logs what happens in it (docs/design.md, 6.1). The
 * timer starts when the recorder is made, at Start, and stops at `finish`,
 * when the board is complete. It doesn't run while the play is paused.
 */
export class PlayRecorder {
  readonly #now: () => number;
  readonly #startedAt: number;
  /** Paused milliseconds, up to the latest resume. */
  #pausedMs = 0;
  #pausedAt: number | null = null;
  #finishedAt: number | null = null;
  readonly #events: TimedEvent[] = [];
  #hints = 0;
  #checks = 0;

  /**
   * @param now The clock, in milliseconds. It must never go back, as
   *   `performance.now()` doesn't.
   */
  constructor(now: () => number) {
    this.#now = now;
    this.#startedAt = now();
  }

  /** Milliseconds on the timer: the time since Start, less the pauses. */
  elapsed(): number {
    const at = this.#finishedAt ?? this.#pausedAt ?? this.#now();
    return at - this.#startedAt - this.#pausedMs;
  }

  get paused(): boolean {
    return this.#pausedAt !== null;
  }

  get finished(): boolean {
    return this.#finishedAt !== null;
  }

  /** Times the player asked for a hint. */
  get hintsUsed(): number {
    return this.#hints;
  }

  /** Checks, whether the player pressed Check or Hint ran one. */
  get checksUsed(): number {
    return this.#checks;
  }

  /** Logs an event at the timer's time. Nothing is logged after `finish`. */
  record(event: PlayEvent): void {
    if (this.finished) return;
    if (event.kind === "hint") this.#hints += 1;
    if (event.kind === "action" && event.action.type === "CHECK") {
      this.#checks += 1;
    }
    this.#events.push({ at: Math.round(this.elapsed()), event });
  }

  /** Stops the timer until `resume`. */
  pause(): void {
    if (this.paused || this.finished) return;
    this.record({ kind: "pause" });
    this.#pausedAt = this.#now();
  }

  /** Starts the timer again after `pause`. */
  resume(): void {
    if (this.#pausedAt === null || this.finished) return;
    const pausedMs = this.#now() - this.#pausedAt;
    this.#pausedMs += pausedMs;
    this.#pausedAt = null;
    this.record({ kind: "resume", pausedMs: Math.round(pausedMs) });
  }

  /**
   * Stops the timer for good, when the board is complete, and returns the
   * play's time in milliseconds and its events, in order.
   */
  finish(): { timeMs: number; events: readonly TimedEvent[] } {
    if (this.#finishedAt === null) {
      // A play that finishes while paused stopped its timer at the pause.
      this.#finishedAt = this.#pausedAt ?? this.#now();
      this.#pausedAt = null;
    }
    return { timeMs: Math.round(this.elapsed()), events: this.#events };
  }
}
