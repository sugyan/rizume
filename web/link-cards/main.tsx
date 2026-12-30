/**
 * The page that draw.ts takes the pictures of. It shows the card that `?card=`
 * names, or all of them one below the other.
 */
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-jp";
import { halfSolvedBoard } from "./boards";
import Card from "./Card";
import { LINK_CARDS } from "./cards";
import "./cards.css";

const name = new URLSearchParams(window.location.search).get("card");
const cards = await Promise.all(
  LINK_CARDS.filter((card) => name === null || card.name === name).map(
    async (card) => ({
      card,
      // A genre's own card has the board of its last tier.
      board:
        card.puzzle &&
        (await halfSolvedBoard(
          card.puzzle.genre,
          card.puzzle.tier ?? "advanced",
        )),
    }),
  ),
);

createRoot(document.getElementById("root")!).render(
  cards.map(({ card, board }) => (
    <Card key={card.name} card={card} board={board} />
  )),
);
