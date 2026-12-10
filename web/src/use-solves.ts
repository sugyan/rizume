import { useSyncExternalStore } from "react";
import {
  parseSolves,
  serializeSolves,
  withSolve,
  type Solve,
  type Solves,
} from "./streak";

/** The localStorage key that holds this browser's solves. */
const KEY = "rizume.solves";

// Where solves go when the browser refuses localStorage. They then last
// until the page is closed.
let memory: string | null = null;
let memoryOnly = false;

function load(): string | null {
  if (memoryOnly) return memory;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    memoryOnly = true;
    return memory;
  }
}

function save(raw: string): void {
  if (!memoryOnly) {
    try {
      window.localStorage.setItem(KEY, raw);
      return;
    } catch {
      memoryOnly = true;
    }
  }
  memory = raw;
}

// useSyncExternalStore needs the same object back while nothing changed.
let cached: { raw: string | null; solves: Solves } | null = null;

function snapshot(): Solves {
  const raw = load();
  if (cached === null || cached.raw !== raw) {
    cached = { raw, solves: parseSolves(raw) };
  }
  return cached.solves;
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Other tabs' writes arrive as storage events. Writes to other keys
  // leave the snapshot as it was, so they don't re-render.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** This browser's solved daily puzzles. Re-renders when one is added. */
export function useSolves(): Solves {
  return useSyncExternalStore(subscribe, snapshot);
}

/** Records a solved daily puzzle, as `withSolve` adds it. */
export function recordSolve(date: string, key: string, solve: Solve): void {
  const solves = snapshot();
  const next = withSolve(solves, date, key, solve);
  if (next === solves) return;
  save(serializeSolves(next));
  for (const listener of listeners) listener();
}
