/** How hard a puzzle can be, from the easiest on. They are the same for every genre. */
export const DIFFICULTIES = [
  "easy",
  "medium",
  "hard",
  "expert",
  "master",
] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];

/**
 * The difficulty that a text names, from a URL or a stored setting, in any case;
 * `undefined` if it is missing or names none.
 */
export function normalizeDifficultyParam(
  raw: string | undefined | null,
): Difficulty | undefined {
  const lower = raw?.toLowerCase();
  return DIFFICULTIES.find((difficulty) => difficulty === lower);
}
