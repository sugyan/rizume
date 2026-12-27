/** The largest seed: the generator takes any 64-bit number. */
export declare const MAX_SEED: bigint;
/**
 * The seed that a text names, typed or from a URL; `null` if it is no whole
 * number that the generator takes. Full-width digits, as a Japanese keyboard
 * may give them, count as digits.
 */
export declare function parseSeed(text: string): bigint | null;
