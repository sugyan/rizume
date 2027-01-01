import type { ComponentProps } from "react";
import { PUZZLE_SIZES } from "../../players/zebra-loop";
import { PRESETS } from "../../players/zebra-loop/types";
import {
  solveFreeZebraLoop,
  zebraLoopFreePlayEngine,
} from "../engine/zebra-loop";
import FreePlay from "../free/FreePlay";
import FreePuzzle from "../free/FreePuzzle";
import { settleAmong } from "../free/kind";
import { useKeptSwitch } from "../kept";
import ZebraLoopHowToPlay from "../ZebraLoopHowToPlay";
import ZebraLoopPlayer from "../ZebraLoopPlayer";

const settle = settleAmong(PUZZLE_SIZES, PRESETS);

/**
 * Zebra Loop free play: its form and new puzzles, at /zebra-loop/free, or the
 * stored puzzle with the id `puzzle`, at /zebra-loop/puzzles/{id}.
 */
export default function ZebraLoopFreePlay({
  puzzle,
}: {
  puzzle: string | null;
}) {
  const genre = {
    genre: "zebra-loop",
    Board,
    HowToPlay: ZebraLoopHowToPlay,
  } as const;
  return puzzle === null ? (
    <FreePlay
      {...genre}
      settle={settle}
      make={({ n, difficulty }, seed, signal) =>
        zebraLoopFreePlayEngine.generatePuzzle(
          n,
          seed,
          difficulty ?? undefined,
          { signal },
        )
      }
    />
  ) : (
    <FreePuzzle {...genre} id={puzzle} solve={solveFreeZebraLoop} />
  );
}

/** The player, whose automatic crosses stay on or off from puzzle to puzzle. */
function Board(props: Omit<ComponentProps<typeof ZebraLoopPlayer>, "engine">) {
  const [auto, turn] = useKeptSwitch("zebra-loop-auto-crosses", true);
  return (
    <ZebraLoopPlayer
      engine={zebraLoopFreePlayEngine}
      autoCrosses={auto}
      onAutoCrossesChange={turn}
      {...props}
    />
  );
}
