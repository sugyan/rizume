import {
  Player,
  type GameAction,
  type Hand,
  type Puzzle,
} from "../../players/guchopa";
import { useGuchopaTheme } from "../appearance";
import DailyPlay, { type DailyBoardProps } from "../DailyPlay";
import { guchopaEngines, solveGuchopa } from "../engine/guchopa";
import GuchopaHowToPlay from "../GuchopaHowToPlay";
import { usePlayerText } from "../i18n/language";
import { guchopaCodes } from "../replay/guchopa";

/** One daily guchopa puzzle, at /guchopa-2/{date}/{tier}. */
export default function GuchopaDaily(props: { date: string; tier: string }) {
  return (
    <DailyPlay
      {...props}
      genre="guchopa-2"
      solve={solveGuchopa}
      codes={guchopaCodes}
      Board={Board}
      HowToPlay={GuchopaHowToPlay}
    />
  );
}

/** The player, which has a button of its own for the rules. */
function Board({
  puzzle,
  solution,
  difficulty,
  onComplete,
  onAction,
  onHintRequest,
}: DailyBoardProps<Puzzle, Hand[][], GameAction>) {
  return (
    <div className="mx-auto max-w-2xl px-5 pt-5 pb-10">
      <Player
        puzzle={puzzle}
        solution={solution}
        difficulty={difficulty}
        engine={guchopaEngines["guchopa-2"]}
        {...usePlayerText("guchopa")}
        theme={useGuchopaTheme()}
        hintPlacement="beside"
        celebrate={false}
        completionBanner="show"
        onSolved={onComplete}
        onAction={onAction}
        onHintRequest={onHintRequest}
      />
    </div>
  );
}
