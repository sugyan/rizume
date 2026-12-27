import { useState } from "react";
import {
  HowToPlayModal,
  Player,
  type GameAction,
  type Puzzle,
  type Solution,
  type Technique,
} from "../../players/zebra-loop";
import DailyPlay, { type DailyBoardProps } from "../DailyPlay";
import { solveZebraLoop, zebraLoopEngine } from "../engine/zebra-loop";
import { usePlayerText } from "../i18n/language";
import { zebraLoopCodes } from "../replay/zebra-loop";
import ZebraLoopHowToPlay from "../ZebraLoopHowToPlay";

/** One daily Zebra Loop puzzle, at /zebra-loop/{date}/{tier}. */
export default function ZebraLoopDaily(props: { date: string; tier: string }) {
  return (
    <DailyPlay
      {...props}
      genre="zebra-loop"
      solve={solveZebraLoop}
      codes={zebraLoopCodes}
      Board={Board}
      HowToPlay={ZebraLoopHowToPlay}
    />
  );
}

/**
 * The player, whose heading names the puzzle. From a hint, it opens the rules
 * at the hint's technique.
 */
function Board(props: DailyBoardProps<Puzzle, Solution, GameAction>) {
  const text = usePlayerText("zebra-loop");
  const [rules, setRules] = useState<{ technique?: Technique } | null>(null);
  return (
    <div className="zebra-app mx-auto max-w-2xl px-5 pt-5 pb-10">
      <Player
        engine={zebraLoopEngine}
        {...text}
        {...props}
        onShowHowToPlay={(technique) => setRules({ technique })}
      />
      {rules && (
        <HowToPlayModal
          {...text}
          technique={rules.technique}
          onClose={() => setRules(null)}
        />
      )}
    </div>
  );
}
