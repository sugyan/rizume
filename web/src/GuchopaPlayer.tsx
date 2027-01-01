import {
  Player,
  type GameAction,
  type Hand,
  type PlayerProps,
  type Puzzle,
} from "../players/guchopa";
import { useGuchopaTheme } from "./appearance";
import { usePlayerText, useText } from "./i18n/language";
import type { BoardProps } from "./TimedPlay";

/** The player of both of guchopa's games, which has its own button for the rules. */
export default function GuchopaPlayer({
  puzzle,
  solution,
  difficulty,
  onComplete,
  onAction,
  onHintRequest,
  engine,
  autoCandidates,
  onAutoCandidatesChange,
}: BoardProps<Puzzle, Hand[][], GameAction> &
  Pick<PlayerProps, "engine" | "autoCandidates" | "onAutoCandidatesChange">) {
  return (
    <div className="mx-auto max-w-2xl px-5 pt-5 pb-10">
      <Player
        puzzle={puzzle}
        solution={solution}
        title={useText().genres[`guchopa-${puzzle.rules.hands}` as const]}
        difficulty={difficulty ?? undefined}
        engine={engine}
        {...usePlayerText("guchopa")}
        theme={useGuchopaTheme()}
        celebrate={false}
        autoCandidates={autoCandidates}
        onAutoCandidatesChange={onAutoCandidatesChange}
        onSolved={onComplete}
        onAction={onAction}
        onHintRequest={onHintRequest}
      />
    </div>
  );
}
