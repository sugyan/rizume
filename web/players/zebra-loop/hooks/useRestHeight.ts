import { useLayoutEffect, type RefObject } from "react";

/** The parts that the board takes no notice of. */
const BESIDE_THE_REST = "[data-slot=footer], [data-slot=hint]";

/**
 * Keeps the CSS variable `--zebra-rest-height` of a layout at what stands above and
 * under the board in a single column, which limits the board so that the whole fits
 * into the window. The footer has no part in it, since it may be below the window,
 * and neither has a hint, nor what an answer takes beyond the room that the notes
 * keep: the board stays as it is when these come and go.
 */
export function useRestHeight(layoutRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const layout = layoutRef.current;
    const board = layout?.querySelector(".zebra-board");
    if (!layout || !board) return;
    const heightOf = (part: Element | null | undefined) =>
      part?.getBoundingClientRect().height ?? 0;
    const measure = () => {
      const gap = parseFloat(getComputedStyle(layout).rowGap) || 0;
      const room = layout.querySelector("[data-slot=room]");
      let rest = heightOf(room) - heightOf(room?.parentElement);
      for (const part of layout.children) {
        if (part === board || part.matches(BESIDE_THE_REST)) continue;
        rest += heightOf(part) + gap;
      }
      layout.style.setProperty("--zebra-rest-height", `${Math.ceil(rest)}px`);
    };
    measure();
    // The texts wrap anew with the width, the language and the font, and the
    // host can bring a notice or take it away.
    const sizes = new ResizeObserver(measure);
    const observe = () => {
      sizes.disconnect();
      for (const part of layout.children) {
        if (part !== board) sizes.observe(part);
      }
    };
    observe();
    const parts = new MutationObserver(() => {
      observe();
      measure();
    });
    parts.observe(layout, { childList: true });
    return () => {
      sizes.disconnect();
      parts.disconnect();
    };
  }, [layoutRef]);
}
