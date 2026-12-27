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
 * without colour and at small sizes. The scissors are the fist with two of its
 * fingers up: the other two stay folded beside them, with the thumb across. A V
 * on a plain palm looks like a rabbit.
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
            d="M36.59 24.28L39.93 8.54A3.5 3.5 0 0 0 33.07 7.07L29.99 21.66A1.2 1.2 0 0 1 27.66 21.73L23.68 7.09A3.5 3.5 0 0 0 16.92 8.92L19.1 16.94A.6 .6 0 0 0 19.64 17.38A5.3 5.3 0 0 1 23.99 22.31L24.28 27.65A.6 .6 0 0 0 24.97 28.21L32.87 26.96A1 1 0 0 1 33.19 28.94L17.99 31.34A3.3 3.3 0 0 0 19.05 37.86L24.95 36.92A1 1 0 0 1 25.26 38.9L19.29 39.84A5.3 5.3 0 0 1 14.5 31.12A.6 .6 0 0 0 14.61 30.72L14.19 25.17A3.1 3.1 0 0 0 8 25.64L8.76 35.54A9.8 9.8 0 0 0 18.53 44.6H28.9A10.4 10.4 0 0 0 37.39 28.2A5 5 0 0 1 36.59 24.28ZM22.3 28.09L22 22.42A3.3 3.3 0 0 0 15.4 22.6A.6 .6 0 0 0 15.5 22.82A5.1 5.1 0 0 1 16.19 25.01L16.48 28.92A.6 .6 0 0 0 17.17 29.46L21.8 28.71A.6 .6 0 0 0 22.3 28.09Z"
          />,
        ),
    },
  ],
};
