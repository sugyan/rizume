/** What an engine's call for a puzzle can be given besides the puzzle's own. */
export interface GenerateOptions {
    /**
     * Aborts when nobody waits for the puzzle any more. An engine that can stop
     * its work does so then, and rejects. One that cannot may ignore the signal: an
     * answer that comes all the same is dropped.
     */
    signal?: AbortSignal;
}
