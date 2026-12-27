import { useEffect, useRef, useState } from "react";

/**
 * How long a puzzle is in the making before there is a way out of it, in ms. Most
 * come sooner, and a button that comes up for a moment would only be in the way.
 */
export const SLOW_MS = 1000;

/** What an engine is asked for, and how that goes. */
export interface Generator<Q> {
  /** The request that the engine is working on. */
  request: Q | null;
  /** Whether it takes long. */
  slow: boolean;
  /** The last request, if it failed. */
  failed: { request: Q; error: unknown } | null;
  /** Asks for a puzzle, in place of the one that is in the making. */
  start: (request: Q) => void;
  /** Gives the request up, and forgets a failure. */
  stop: () => void;
}

/**
 * Asks an engine for one puzzle at a time.
 *
 * A request ends with `onGenerated`, or with `failed`. An engine that throws
 * fails like one that rejects. Once the request is given up, or the component is
 * gone, the engine is told with the signal, and an answer that comes all the same
 * is dropped.
 */
export function useGenerator<Q, R>({
  first,
  ...props
}: {
  /** What to ask for right away. Only that of the first render counts. */
  first?: Q | null;
  generate: (request: Q, signal: AbortSignal) => Promise<R>;
  onGenerated: (result: R, request: Q) => void;
  onFailed?: () => void;
  /** Called when a request begins to be `slow`. */
  onSlow?: () => void;
}): Generator<Q> {
  // In an object of its own, so that the same request can be made again.
  const [job, setJob] = useState<{ request: Q } | null>(() =>
    first == null ? null : { request: first },
  );
  const [slow, setSlow] = useState<typeof job>(null);
  const [failed, setFailed] = useState<Generator<Q>["failed"]>(null);

  // The engine answers later, and the component may have rendered again by then.
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    if (!job) return;
    const { request } = job;
    const controller = new AbortController();
    const { signal } = controller;
    let ended = false;
    const timer = setTimeout(() => {
      setSlow(job);
      latest.current.onSlow?.();
    }, SLOW_MS);
    const end = () => {
      ended = true;
      setJob(null);
    };
    const run = async () => {
      // React runs an effect twice under StrictMode, but asks the engine once.
      await null;
      if (signal.aborted) return;
      let result: R;
      try {
        result = await latest.current.generate(request, signal);
      } catch (error) {
        if (signal.aborted) return;
        end();
        setFailed({ request, error });
        latest.current.onFailed?.();
        return;
      }
      if (signal.aborted) return;
      end();
      latest.current.onGenerated(result, request);
    };
    void run();
    return () => {
      clearTimeout(timer);
      if (!ended) controller.abort();
    };
  }, [job]);

  return {
    request: job && job.request,
    slow: job !== null && slow === job,
    failed,
    start: (request) => {
      setFailed(null);
      setJob({ request });
    },
    stop: () => {
      setFailed(null);
      setJob(null);
    },
  };
}
