import type { ReactNode } from "react";
import SolvedBoards from "../src/home/SolvedBoards";
import { tiers as japaneseTiers } from "../src/i18n/ja/tiers";
import { SealMark } from "../src/Logo";
import { DAILY, TIERS, type LinkCard } from "./cards";

/**
 * A link card. It can't follow its reader's language, so all of its words but
 * the names are there in both of the site's languages.
 */
export default function Card({
  card: { puzzle },
  board,
}: {
  card: LinkCard;
  /** The board of its puzzle, if it has one. */
  board: ReactNode;
}) {
  if (puzzle === null) {
    return (
      <div className="link-card link-card-site">
        <p className="link-card-name">
          <SealMark />
          Rizume
        </p>
        <p className="link-card-tagline">理詰めで解く、毎日のパズル</p>
        <p className="link-card-tagline-en">
          Daily puzzles, solved by pure logic
        </p>
        {/* The picture stays the same every day, so the stamp has no date. */}
        <SolvedBoards date="RIZUME" className="link-card-boards" />
      </div>
    );
  }
  const { genre, tier, sizes } = puzzle;
  return (
    <div className="link-card">
      <p className="link-card-name">
        <SealMark />
        Rizume
      </p>
      <p className="link-card-genre">{DAILY[genre].name}</p>
      <p className="link-card-puzzle">
        {tier !== null && (
          <>
            <b>{japaneseTiers[tier]}</b> {TIERS[tier]}{" "}
          </>
        )}
        {sizes.map((n) => `${n}×${n}`).join(" · ")}
      </p>
      <div className="link-card-sheet" data-genre={genre}>
        {board}
      </div>
    </div>
  );
}
