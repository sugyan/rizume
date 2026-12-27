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
 * scissors show the two folded fingers beside the V, and the thumb across them
 * with its tip up: a V on a plain palm looks like a rabbit.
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
            d="M10.98 37.73L5.37 16.78A2.75 2.75 0 0 1 10.69 15.36L13.01 24.04A.7 .7 0 0 0 14.38 23.78L12.55 8.89A2.9 2.9 0 0 1 18.31 8.19L19.71 19.54A.7 .7 0 0 0 21.1 19.45V6.8A2.9 2.9 0 0 1 26.91 6.8L26.9 19.04A.7 .7 0 0 0 28.29 19.12L29.54 8.98A2.9 2.9 0 0 1 35.3 9.69L33.15 27.14A1.3 1.3 0 0 0 35.28 28.29L40.27 24.11A3 3 0 0 1 44.3 28.55L30.84 41.69A9.5 9.5 0 0 1 24.2 44.4H19.68A9 9 0 0 1 10.98 37.73Z"
          />,
        ),
    },
    {
      label: "scissors",
      render: () =>
        glyph(
          <path
            fill="currentColor"
            d="M27.58 24.06A.9 .9 0 0 0 29.3 24.09L34.78 7.21A3.15 3.15 0 0 1 40.78 9.15L36.38 22.68A3 3 0 0 0 37.15 25.77A10.6 10.6 0 0 1 29.8 44H19.71A10 10 0 0 1 10.1 36.76L7.34 27.12A2.45 2.45 0 0 1 12.06 25.77L14.5 34.33A5 5 0 0 0 17.99 37.77L26.68 40.13A.95 .95 0 0 0 27.18 38.29L18.49 35.94A3.1 3.1 0 0 1 19.67 29.87L34.57 31.64A.95 .95 0 0 0 34.79 29.75L22.49 28.29A.4 .4 0 0 1 22.15 28L16.49 8.27A3.15 3.15 0 0 1 22.55 6.53ZM15.04 29.31L13.43 23.71A2.65 2.65 0 0 1 18.53 22.25L20.02 27.45A.4 .4 0 0 1 19.61 27.96A5 5 0 0 0 15.71 29.47A.4 .4 0 0 1 15.04 29.31Z"
          />,
        ),
    },
  ],
};
