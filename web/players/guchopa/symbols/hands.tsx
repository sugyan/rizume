import type { ReactNode } from "react";
import type { SymbolSet } from "./types";

function glyph(shapes: ReactNode): ReactNode {
  return (
    <svg className="guchopa-glyph" viewBox="0 0 48 48" aria-hidden="true">
      {shapes}
    </svg>
  );
}

/**
 * The default symbols: bold silhouettes of a fist, an open hand and a hand with
 * two fingers up, all of them right hands seen from the palm. The three differ
 * in shape, so they can be told apart without colour and at small sizes. The
 * scissors have the V wide open, and the other two fingers folded with the thumb
 * across: a V on a plain palm looks like a rabbit.
 */
export const handSymbols: SymbolSet = {
  hands: [
    {
      label: "rock",
      render: () =>
        glyph(
          <path
            fill="currentColor"
            d="M4.7 13.9A4.6 4.6 0 0 1 12.35 10.6A4.6 4.6 0 0 1 20.85 9.4A4.6 4.6 0 0 1 29.35 9.8A4.6 4.6 0 0 1 36.68 8.08C39.95 11.03 43.5 14.6 43.5 21.5V30.6A11 11 0 0 1 32.5 41.6H14.35A4.15 4.15 0 0 1 14.35 33.3H34.3A4.4 4.4 0 0 0 38.7 28.9V23.2A1 1 0 0 0 36.7 23.2V29.1A2.2 2.2 0 0 1 34.5 31.3H32.4A2.2 2.2 0 0 1 30.2 29.1V23.2A1 1 0 0 0 28.2 23.2V29.1A2.2 2.2 0 0 1 26 31.3H23.9A2.2 2.2 0 0 1 21.7 29.1V23.2A1 1 0 0 0 19.7 23.2V29.1A2.2 2.2 0 0 1 17.5 31.3H15.4A2.2 2.2 0 0 1 13.2 29.1V23.2A1 1 0 0 0 11.2 23.2V29.1A2.2 2.2 0 0 1 9 31.3H9.2A4.5 4.5 0 0 1 4.7 26.8Z"
          />,
        ),
    },
    {
      label: "paper",
      render: () =>
        glyph(
          <path
            fill="currentColor"
            d="M8 27.13L5.44 12.98A2.7 2.7 0 0 1 10.76 12.02L12.84 23.53A.7 .7 0 0 0 14.22 23.36L13.21 7.67A2.7 2.7 0 0 1 18.6 7.33L19.53 21.74A.7 .7 0 0 0 20.93 21.71L21.4 5.92A2.7 2.7 0 0 1 26.8 6.08L26.3 22.82A.7 .7 0 0 0 27.69 22.93L29.42 9.16A2.7 2.7 0 0 1 34.78 9.84L32.97 24.26A1.4 1.4 0 0 0 35.4 25.37L37.64 22.87A2.9 2.9 0 0 1 42.03 26.65L31.31 39.57A9.5 9.5 0 0 1 24 43H16.5A8.5 8.5 0 0 1 8 34.5Z"
          />,
        ),
    },
    {
      label: "scissors",
      render: () =>
        glyph(
          <path
            fill="currentColor"
            d="M36.6 6.73L29.24 24.94A1.6 1.6 0 0 1 26.22 24.79L20.9 6.23A3.3 3.3 0 0 0 14.55 8.05L17.89 19.65A.6 .6 0 0 0 18.4 20A5.1 5.1 0 0 1 22.49 24.71L22.78 29.54A.6 .6 0 0 0 23.46 30L30.89 28.94A1 1 0 0 1 31.17 30.93L16.97 32.93A3.1 3.1 0 0 0 17.83 39.08L23.38 38.28A1 1 0 0 1 23.66 40.27L18.11 41.05A5.1 5.1 0 0 1 13.66 32.53A.6 .6 0 0 0 13.76 32.14L13.4 27.37A2.9 2.9 0 0 0 7.61 27.83L8.29 36.49A8.8 8.8 0 0 0 17.06 44.6H27.8A9.2 9.2 0 0 0 35.81 30.87A4.5 4.5 0 0 1 35.55 26.96L42.73 9.2A3.3 3.3 0 0 0 36.6 6.73ZM20.78 29.82L20.49 24.82A3.1 3.1 0 0 0 14.37 24.36A.6 .6 0 0 0 14.55 24.84A4.9 4.9 0 0 1 15.39 27.22L15.65 30.56A.6 .6 0 0 0 16.34 31L20.36 30.43A.6 .6 0 0 0 20.78 29.82Z"
          />,
        ),
    },
  ],
};
