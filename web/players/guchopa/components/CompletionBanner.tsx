import type { Messages } from "../messages";
import type { Assists } from "../state/types";
import { Button } from "./Button";

/** The properties of `CompletionBanner`. */
export interface CompletionBannerProps {
  messages: Messages;
  /** The help the player used, summed up under the title. Left out where none was offered. */
  assists?: Assists | undefined;
  /** Offers another puzzle when given. */
  onNewPuzzle?: (() => void) | undefined;
}

/**
 * What the player sees once the board is solved: the title and the help
 * that was used, with the button for another puzzle beside them where the
 * banner is wide enough for both.
 */
export function CompletionBanner({
  messages,
  assists,
  onNewPuzzle,
}: CompletionBannerProps) {
  return (
    <div className="guchopa-banner">
      <div className="guchopa-banner-text">
        <p className="guchopa-banner-title">{messages.solvedTitle}</p>
        {assists !== undefined && (
          <p className="guchopa-banner-detail">
            {messages.solvedDetail(assists)}
          </p>
        )}
      </div>
      {onNewPuzzle !== undefined && (
        <Button variant="primary" onPress={onNewPuzzle}>
          {messages.newPuzzle}
        </Button>
      )}
    </div>
  );
}
