import { HelpDialog } from "../../shared/Dialog";
import { defaultMessages, type Messages } from "../messages/default-messages";
import { cluesFromSolution } from "../utils/clues";

export interface HowToPlayModalProps {
  onClose: () => void;
  /** The texts, `rules` above all. English by default. */
  messages?: Messages;
}

// 4x4 example puzzle
const EXAMPLE_GRID = [
  [4, 3, 2, 1],
  [2, 1, 4, 3],
  [1, 2, 3, 4],
  [3, 4, 1, 2],
];
// Counted from the grid, so that the two can't disagree.
const CLUES = cluesFromSolution(EXAMPLE_GRID);
// Highlight row index 1: [2, 1, 4, 3], which the messages go through
const HIGHLIGHT_ROW = 1;

export function HowToPlayModal({
  onClose,
  messages: t = defaultMessages,
}: HowToPlayModalProps) {
  return (
    <HelpDialog messages={t} onClose={onClose}>
      <section>
        <h3 className="mb-1 text-base font-semibold">{t.rules.goal}</h3>
        <p>{t.rules.goalText}</p>
      </section>

      <section>
        <h3 className="mb-1 text-base font-semibold">{t.rules.clues}</h3>
        <p>{t.rules.cluesText}</p>
      </section>

      <section>
        <h3 className="mb-2 text-base font-semibold">{t.rules.example}</h3>
        <div className="mb-3 flex justify-center">
          <ExampleGrid />
        </div>
        <p>{t.rules.exampleText}</p>
        <ul className="mt-1 ml-5 list-disc">
          {t.rules.exampleBuildings.map((text, i) => (
            <li key={i}>{text}</li>
          ))}
        </ul>
        <p className="mt-1">{t.rules.exampleResult}</p>
      </section>

      <section>
        <h3 className="mb-1 text-base font-semibold">{t.rules.play}</h3>
        <div className="space-y-2">
          {t.rules.playTexts.map((text, i) => (
            <p key={i}>{text}</p>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-1 text-base font-semibold">{t.rules.keyboard}</h3>
        <p>{t.rules.keyboardText}</p>
      </section>
    </HelpDialog>
  );
}

function ExampleGrid() {
  const n = 4;
  const cellSize = "w-9 h-9";
  const clueSize = "w-9 h-9";

  const clueCell = (value: number | null) => (
    <div
      className={`${clueSize} flex items-center justify-center text-xs text-gray-500 dark:text-gray-400 font-medium`}
    >
      {value ?? ""}
    </div>
  );

  const boardCell = (value: number, highlight: boolean) => (
    <div
      className={`${cellSize} flex items-center justify-center border border-gray-400 dark:border-slate-500 text-sm font-bold ${
        highlight
          ? "bg-blue-100 dark:bg-blue-900/40"
          : "bg-white dark:bg-slate-700"
      }`}
    >
      {value}
    </div>
  );

  return (
    <div
      className="inline-grid gap-0"
      style={{
        gridTemplateColumns: `repeat(${n + 2}, auto)`,
      }}
    >
      {/* Top clue row */}
      <div />
      {CLUES.top.map((v, i) => (
        <div key={`t${i}`}>{clueCell(v)}</div>
      ))}
      <div />

      {/* Board rows with left/right clues */}
      {EXAMPLE_GRID.map((row, r) => (
        <div key={`r${r}`} className="contents">
          {clueCell(CLUES.left[r])}
          {row.map((v, c) => (
            <div key={`c${r}${c}`}>{boardCell(v, r === HIGHLIGHT_ROW)}</div>
          ))}
          {clueCell(CLUES.right[r])}
        </div>
      ))}

      {/* Bottom clue row */}
      <div />
      {CLUES.bottom.map((v, i) => (
        <div key={`b${i}`}>{clueCell(v)}</div>
      ))}
      <div />
    </div>
  );
}
