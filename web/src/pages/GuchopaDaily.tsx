import {
  Player,
  type GameAction,
  type Hand,
  type Puzzle,
} from "../../players/guchopa";
import { useGuchopaTheme } from "../appearance";
import DailyPlay, { type DailyBoardProps } from "../DailyPlay";
import { guchopaEngine, solveGuchopa } from "../engine/guchopa";
import type { GuchopaGenre } from "../guchopa";
import GuchopaHowToPlay from "../GuchopaHowToPlay";
import { usePlayerText, useText } from "../i18n/language";
import { guchopaCodes } from "../replay/guchopa";

/**
 * One daily puzzle of either of guchopa's games, at /guchopa-2/{date}/{tier}
 * and /guchopa-3/{date}/{tier}.
 */
export default function GuchopaDaily(props: {
  genre: GuchopaGenre;
  date: string;
  tier: string;
}) {
  return (
    <DailyPlay
      {...props}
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
        title={useText().genres[`guchopa-${puzzle.rules.hands}` as const]}
        difficulty={difficulty}
        engine={guchopaEngine}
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
