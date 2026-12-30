import type { ReactNode } from "react";
import SolvedBoards from "../src/home/SolvedBoards";
import { SealMark } from "../src/Logo";
import { DAILY, TIERS, type LinkCard } from "./cards";

/**
 * A link card. It can't follow its reader's language, so its words are in
 * English, as its title and its description are.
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
        <p className="link-card-tagline">
          Daily puzzles,
          <br />
          solved by pure logic
        </p>
        {/* In Japanese too, since the site is in both languages. */}
        <p className="link-card-tagline-ja">理詰めで解く、毎日のパズル</p>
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
        {tier !== null && `${TIERS[tier]} `}
        {sizes.map((n) => `${n}×${n}`).join(" · ")}
      </p>
      <div className="link-card-sheet" data-genre={genre}>
        {board}
      </div>
      {/* The link doesn't lead to this very puzzle. */}
      <p className="link-card-stamp">SAMPLE</p>
    </div>
  );
}
