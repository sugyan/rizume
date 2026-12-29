import type { Hand } from "../engine/types";
import type { HintFrame, HintPiece } from "../hint/frame";
import type { SymbolSet } from "../symbols/types";
import { customProperties } from "./css";

/** One hand in a list, or the place of a cell that holds none. */
function Slot({
  hand,
  symbols,
  placed = false,
  agreeing = false,
  compared = false,
}: {
  hand: Hand | null;
  symbols: SymbolSet;
  placed?: boolean;
  agreeing?: boolean;
  compared?: boolean;
}) {
  return (
    <span
      className="guchopa-hint-slot"
      data-placed={placed || undefined}
      data-agreeing={agreeing || undefined}
      data-compared={compared || undefined}
    >
      {hand !== null && (
        <span className="guchopa-hand" data-hand={hand}>
          {symbols.hands[hand].render()}
        </span>
      )}
    </span>
  );
}

/** Ways to fill a line, one row of hands for each. */
function Rows({
  rows,
  symbols,
  placed,
  agreeing = [],
  compared = [],
}: {
  rows: readonly { hands: readonly (Hand | null)[]; label: string }[];
  symbols: SymbolSet;
  placed: readonly number[];
  agreeing?: readonly number[];
  compared?: readonly number[] | undefined;
}) {
  const size = Math.max(0, ...rows.map((row) => row.hands.length));
  return (
    <div
      className="guchopa-hint-completions"
      style={customProperties({ "--guchopa-n": size })}
    >
      {rows.map((row, index) => (
        <div
          key={index}
          className="guchopa-hint-completion"
          role="img"
          aria-label={row.label}
        >
          {row.hands.map((hand, position) => (
            <Slot
              key={position}
              hand={hand}
              symbols={symbols}
              placed={placed.includes(position)}
              agreeing={agreeing.includes(position)}
              compared={compared.includes(position)}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function Piece({ piece, symbols }: { piece: HintPiece; symbols: SymbolSet }) {
  switch (piece.kind) {
    case "text":
      return <p className="guchopa-hint-paragraph">{piece.text}</p>;
    case "conclusion":
      return <p className="guchopa-hint-conclusion">{piece.text}</p>;
    case "list":
      return (
        <ul className="guchopa-hint-list">
          {piece.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      );
    case "completions":
      return (
        <Rows
          rows={piece.rows}
          symbols={symbols}
          placed={piece.placed}
          agreeing={piece.agreeing}
          compared={piece.compared}
        />
      );
    case "fits":
      return <Rows rows={piece.rows} symbols={symbols} placed={piece.placed} />;
    case "units":
      return (
        <div className="guchopa-hint-units">
          {piece.units.map((unit, index) => (
            <div
              key={index}
              className="guchopa-hint-unit"
              role="group"
              aria-label={unit.name}
            >
              <span className="guchopa-hint-unit-name" aria-hidden="true">
                {unit.name}
              </span>
              {unit.ways.map((way, at) => (
                <div
                  key={at}
                  className="guchopa-hint-way"
                  role="img"
                  aria-label={way.label}
                  data-status={way.status}
                >
                  {way.hands.map((hand, position) => (
                    <Slot
                      key={position}
                      hand={hand}
                      symbols={symbols}
                      // The number counts these, and the other hands step back.
                      placed={hand !== piece.hand}
                    />
                  ))}
                  <span className="guchopa-hint-count">{way.count}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      );
  }
}

/** What a frame of a hint says, for the panel of the hint. */
export function HintText({
  frame,
  symbols,
}: {
  frame: HintFrame;
  symbols: SymbolSet;
}) {
  return (
    <div className="guchopa-hint-frame" data-kind={frame.kind}>
      {frame.pieces.map((piece, index) => (
        <Piece key={index} piece={piece} symbols={symbols} />
      ))}
    </div>
  );
}
