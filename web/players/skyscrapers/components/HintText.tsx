import type { BoardCell } from "../state/types";
import type { HintReason, HintResult } from "../engine/types";
import { useMessages } from "../messages/context";
import type { Messages } from "../messages/default-messages";
import { candidateDiffs, type CellCandidateDiff } from "../utils/hint";

/** What one of the sets of texts says of a reason. */
function tell(
  texts: Messages["hint"]["places" | "reasons"],
  reason: HintReason,
): string | undefined {
  // Each text takes the reasons of its own kind, which is the kind it is
  // looked up by, but the type of the lookup can't tell. There is none for a
  // kind that only a newer engine knows, and the hint is shown without it.
  const text = texts[reason.kind] as
    ((reason: HintReason) => string) | undefined;
  return text?.(reason);
}

/** The first part of a hint: what its technique goes by, and where to look. */
export function HintPlace({
  hint: { step },
  filledMemo,
}: {
  hint: HintResult;
  /** Whether Hint has filled in memo marks for it. */
  filledMemo: boolean;
}) {
  const t = useMessages();
  return (
    <>
      <p>{t.hint.descriptions[step.technique]}</p>
      <p>{tell(t.hint.places, step.reason)}</p>
      {filledMemo && (
        <p className="text-xs text-gray-600 dark:text-slate-400">
          {t.hint.autoFilled}
        </p>
      )}
    </>
  );
}

/** Its second part: why, and what follows for the cells. */
export function HintStep({
  hint,
  board,
}: {
  hint: HintResult;
  board: BoardCell[][];
}) {
  const t = useMessages();
  return (
    <>
      <p>{tell(t.hint.reasons, hint.step.reason)}</p>
      <p className="font-bold">{t.hint.actions(hint.step.actions)}</p>
      <div className="text-xs text-gray-600 dark:text-slate-400">
        <p>{t.hint.candidates}</p>
        {candidateDiffs(hint, board).map((diff) => {
          const { value } = board[diff.row][diff.col];
          return (
            <div
              key={`${diff.row},${diff.col}`}
              className="mt-1 flex items-center gap-2"
            >
              <span className="w-12 text-gray-900 dark:text-slate-100">
                {t.hint.cell(diff.row, diff.col)}
              </span>
              {value !== null ? (
                t.hint.confirmed(value)
              ) : (
                <>
                  <CandidateChips diff={diff} n={board.length} />
                  {diff.userEmpty && t.hint.noMarks}
                </>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function CandidateChips({ diff, n }: { diff: CellCandidateDiff; n: number }) {
  const expectedSet = new Set(diff.expected);
  const userSet = new Set([
    ...diff.extra,
    ...diff.expected.filter((v) => !diff.missing.includes(v)),
  ]);
  const all: number[] = [];
  for (let v = 1; v <= n; v++) all.push(v);

  return (
    <div className="flex flex-wrap gap-1">
      {all.map((v) => {
        const inExpected = expectedSet.has(v);
        const inUser = userSet.has(v);
        let cls =
          "inline-flex items-center justify-center w-6 h-6 text-xs rounded border ";
        if (inExpected && inUser) {
          cls +=
            "bg-green-100 text-green-800 border-green-400 dark:bg-green-900/40 dark:text-green-200 dark:border-green-700";
        } else if (inUser && !inExpected) {
          cls +=
            "bg-red-100 text-red-800 border-red-400 dark:bg-red-900/40 dark:text-red-200 dark:border-red-700";
        } else if (inExpected && !inUser) {
          cls +=
            "bg-transparent text-gray-400 border-dashed border-gray-400 dark:text-slate-500 dark:border-slate-500";
        } else {
          return null;
        }
        return (
          <span key={v} className={cls}>
            {v}
          </span>
        );
      })}
    </div>
  );
}
