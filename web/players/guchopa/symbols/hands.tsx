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
 * The default symbols: bold silhouettes of a fist, an open hand and a hand
 * with two fingers up. The three differ in shape, so they can be told apart
 * without colour and at small sizes. The scissors show the folded fingers and
 * the thumb across them, because a V on a plain palm looks like a rabbit.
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
          <>
            <g
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="5.4"
            >
              <path d="M18.1 27 15.9 9.5" />
              <path d="M24.5 26 23.9 6" />
              <path d="M30.9 26 32.1 7.5" />
              <path d="M37.1 28 39.9 12.5" />
              <path d="M16.5 36 8 26" strokeWidth="5.8" />
            </g>
            <path
              fill="currentColor"
              d="M14.5 25H40v9.5a8.5 8.5 0 0 1-8.5 8.5H24a9.5 9.5 0 0 1-9.5-9.5Z"
            />
          </>,
        ),
    },
    {
      label: "scissors",
      render: () =>
        glyph(
          <path
            fill="currentColor"
            d="M5.66 8.82L12.49 26.73A1.6 1.6 0 0 1 12.55 27.69L10.57 35.63A5.6 5.6 0 0 0 13.12 41.8L17.92 44.69A5 5 0 0 0 20.49 45.4H31.49A5 5 0 0 0 35.79 42.97L37.08 40.8A5.4 5.4 0 0 1 33.05 39.08A5.5 5.5 0 0 1 31.34 40.02L21.47 43.31A1 1 0 1 1 20.84 41.41L30.71 38.12A3.5 3.5 0 0 0 28.49 31.48L15.59 35.78A1 1 0 0 1 14.96 33.88L23.4 31.07V28A5.8 5.8 0 0 1 33.88 24.57A1.6 1.6 0 0 1 33.9 23.54L39.37 8.15A4 4 0 0 0 31.83 5.45L25.67 22.79A1.6 1.6 0 0 1 23.97 23.84L20.7 23.43A1.6 1.6 0 0 1 19.41 22.41L13.14 5.98A4 4 0 0 0 5.66 8.82ZM35 28V33.76A5.5 5.5 0 0 1 34.36 37.55A3.4 3.4 0 0 0 40.4 35.4V29.8A3.4 3.4 0 0 0 34.93 27.1A5.8 5.8 0 0 1 35 28ZM25.4 30.4L27.88 29.58A5.5 5.5 0 0 1 33 30.48V28A3.8 3.8 0 0 0 25.4 28Z"
          />,
        ),
    },
  ],
};
