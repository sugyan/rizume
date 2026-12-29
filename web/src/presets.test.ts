import { expect, it } from "vitest";
import tiersToml from "../../crates/gen/tiers.toml?raw";
import { PRESETS as GUCHOPA_PRESETS } from "../players/guchopa/app/options";
import type { Preset } from "../players/shared/preset";
import { PRESETS as SKYSCRAPERS_PRESETS } from "../players/skyscrapers/engine/types";
import { PRESETS as ZEBRA_LOOP_PRESETS } from "../players/zebra-loop/types";

/**
 * The daily tiers by their genre, each with its usual size and the easiest of its
 * difficulties.
 */
function dailyTiers(): Record<string, Preset[]> {
  const genres: Record<string, Preset[]> = {};
  for (const [, genre, tier, n, difficulty] of tiersToml.matchAll(
    /^\[([\w-]+)\.([\w-]+)\]\nn = (\d+)\n(?:every = .+\n)?difficulties = \["(\w+)"/gm,
  )) {
    (genres[genre] ??= []).push({
      tier,
      size: Number(n),
      difficulty,
    } as Preset);
  }
  return genres;
}

it("recommends in free play what the daily puzzles are", () => {
  expect(dailyTiers()).toEqual({
    skyscrapers: SKYSCRAPERS_PRESETS,
    "guchopa-2": GUCHOPA_PRESETS[2],
    "guchopa-3": GUCHOPA_PRESETS[3],
    "zebra-loop": ZEBRA_LOOP_PRESETS,
  });
});
