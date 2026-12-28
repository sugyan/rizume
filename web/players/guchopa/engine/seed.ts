import * as seeds from "../../shared/seed";

/**
 * Reads a seed, typed by a person or from a URL. Returns it in the form that
 * the engine expects, or `null` when the text is not an unsigned 64-bit
 * integer.
 */
export function parseSeed(text: string): string | null {
  return seeds.parseSeed(text)?.toString() ?? null;
}

/**
 * Whether `value` is a seed in the form the engine expects: an unsigned
 * 64-bit integer in decimal without sign, spaces or leading zeros.
 */
export function isSeed(value: string): boolean {
  return parseSeed(value) === value;
}

/**
 * A fresh random seed from the platform's cryptographic random number
 * generator. Engines can use this as their `randomSeed`.
 */
export function randomSeed(): string {
  return seeds.randomSeed().toString();
}
