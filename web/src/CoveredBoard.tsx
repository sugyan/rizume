import { useEffect, useRef, type ReactNode } from "react";
import { focusPlayer } from "../players/shared/dom";

/**
 * A puzzle's player, with a dialog in front of it before Start and while
 * paused (docs/design.md, 6.1). Behind the dialog, the player keeps its place
 * but is too blurred to read, and it takes no input. The dialog covers the
 * player and not the page, so what is around the player still works.
 */
export default function CoveredBoard({
  dialog,
  children,
}: {
  /** What the dialog says, or null while the puzzle is in play. */
  dialog: ReactNode;
  children: ReactNode;
}) {
  const covered = dialog !== null;

  // `inert` keeps the focus out, and with it the keys. They work again as soon as the
  // dialog is gone, unless the visitor went to something else on the page.
  const boardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (covered || boardRef.current === null) return;
    const { activeElement, body } = document;
    if (activeElement === null || activeElement === body) {
      focusPlayer(boardRef.current);
    }
  }, [covered]);

  return (
    <div className="relative">
      {/* The blur comes at once, and clears in a moment. */}
      <div
        ref={boardRef}
        inert={covered}
        className={
          covered
            ? "blur-[6px]"
            : "duration-200 motion-safe:transition-[filter]"
        }
      >
        {children}
      </div>
      {covered && (
        <div className="absolute inset-x-5 inset-y-4">
          {/* Below the top half of a small board, which shows what is coming,
              but always inside the window. */}
          <div className="h-56" />
          <div className="sticky top-4 bottom-4 mx-auto max-w-xs rounded-xl border border-gray-200 bg-white px-5 py-6 text-center shadow-xl dark:border-slate-600 dark:bg-slate-800">
            {dialog}
          </div>
        </div>
      )}
    </div>
  );
}
