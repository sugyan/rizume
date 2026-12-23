import {
  Player,
  type GameAction,
  type Puzzle,
  type Solution,
} from "zebra-loop-player";
import DailyPlay, { type DailyBoardProps } from "../DailyPlay";
import { solveZebraLoop, zebraLoopEngine } from "../engine/zebra-loop";
import { useLanguage } from "../i18n/language";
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

/** The player, whose heading names the puzzle. */
function Board(props: DailyBoardProps<Puzzle, Solution, GameAction>) {
  return (
    <div className="zebra-app mx-auto max-w-2xl px-5 pt-5 pb-10">
      <Player engine={zebraLoopEngine} lang={useLanguage()} {...props} />
    </div>
  );
}
