/**
 * Reads a seed, typed by a person or from a URL. Returns it in the form that
 * the engine expects, or `null` when the text is not an unsigned 64-bit
 * integer.
 */
export declare function parseSeed(text: string): string | null;
/**
 * Whether `value` is a seed in the form the engine expects: an unsigned
 * 64-bit integer in decimal without sign, spaces or leading zeros.
 */
export declare function isSeed(value: string): boolean;
/**
 * A fresh random seed from the platform's cryptographic random number
 * generator. Engines can use this as their `randomSeed`.
 */
export declare function randomSeed(): string;
