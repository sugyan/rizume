import type { ComponentProps } from "react";
import { PUZZLE_SIZES } from "../../players/skyscrapers";
import { PRESETS } from "../../players/skyscrapers/engine/types";
import {
  makeSkyscrapers,
  skyscrapersFreePlayEngine,
  solveFreeSkyscrapers,
} from "../engine/skyscrapers";
import FreePlay from "../free/FreePlay";
import FreePuzzle from "../free/FreePuzzle";
import { settleAmong } from "../free/kind";
import { useKeptSwitch } from "../kept";
import SkyscrapersHowToPlay from "../SkyscrapersHowToPlay";
import SkyscrapersPlayer from "../SkyscrapersPlayer";

const settle = settleAmong(PUZZLE_SIZES, PRESETS);

/**
 * Skyscrapers free play: its form and new puzzles, at /skyscrapers/free, or the
 * stored puzzle with the id `puzzle`, at /skyscrapers/puzzles/{id}.
 */
export default function SkyscrapersFreePlay({
  puzzle,
}: {
  puzzle: string | null;
}) {
  const genre = {
    genre: "skyscrapers",
    Board,
    HowToPlay: SkyscrapersHowToPlay,
  } as const;
  return puzzle === null ? (
    <FreePlay
      {...genre}
      settle={settle}
      make={({ n, difficulty }, seed, signal) =>
        makeSkyscrapers(n, seed, difficulty ?? undefined, signal)
      }
      isNotFound={(error) =>
        String(error).includes("failed to generate puzzle at target")
      }
    />
  ) : (
    <FreePuzzle {...genre} id={puzzle} solve={solveFreeSkyscrapers} />
  );
}

/** The player, whose automatic candidates stay on or off from puzzle to puzzle. */
function Board(
  props: Omit<ComponentProps<typeof SkyscrapersPlayer>, "engine">,
) {
  const [auto, turn] = useKeptSwitch("skyscrapers-auto-candidates", false);
  return (
    <SkyscrapersPlayer
      engine={skyscrapersFreePlayEngine}
      autoCandidates={auto}
      onAutoCandidatesChange={turn}
      {...props}
    />
  );
}
