import { useState } from "react";

/**
 * How the site celebrates a solved puzzle, whatever its genre: a rainbow of
 * light crosses the whole window once, over the puzzle and not as a part of
 * it (docs/design.md, 6.3). How it looks is in index.css. A visitor who asks
 * for less motion doesn't see it.
 */
export default function SolvedEffect() {
  const [over, setOver] = useState(false);
  if (over) return null;
  return (
    <div
      aria-hidden="true"
      className="solved-effect"
      onAnimationEnd={() => setOver(true)}
    />
  );
}
