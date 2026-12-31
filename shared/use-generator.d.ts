/**
 * How long a puzzle is in the making before there is a way out of it, in ms. Most
 * come sooner, and a button that comes up for a moment would only be in the way.
 */
export declare const SLOW_MS = 1000;
/** What an engine is asked for, and how that goes. */
export interface Generator<Q> {
    /** The request that the engine is working on. */
    request: Q | null;
    /** Whether it takes long. */
    slow: boolean;
    /** The last request, if it failed. */
    failed: {
        request: Q;
        error: unknown;
    } | null;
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
export declare function useGenerator<Q, R>({ first, ...props }: {
    /** What to ask for right away. Only that of the first render counts. */
    first?: Q | null;
    generate: (request: Q, signal: AbortSignal) => Promise<R>;
    onGenerated: (result: R, request: Q) => void;
    onFailed?: () => void;
    /** Called when a request begins to be `slow`. */
    onSlow?: () => void;
}): Generator<Q>;
