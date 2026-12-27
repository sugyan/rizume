import type { Page } from "@playwright/test";

/**
 * What touches in the line over the board, or sticks out of it, at every width that
 * it can have, with names of a difficulty that a host may have. What doesn't fit
 * goes into a second line, and the font decides at which width.
 */
export const touchingInHeader = (page: Page): Promise<string[]> =>
  page.locator("[data-slot=header]").evaluate((header) => {
    const title = header.querySelector("h1")!;
    const name = header.querySelector("[aria-hidden]")!;
    const [help, leave] = header.querySelectorAll("button");
    const things: [string, Element][] = [
      ["the title", title],
      ["the difficulty", name.parentElement!],
      ["the rules", help.firstElementChild!],
      ["the way to a new puzzle", leave],
    ];
    const problems = new Set<string>();
    const boxes = (of: typeof things) =>
      of.map(([what, element]) => {
        const box = element.getBoundingClientRect();
        return { what, box };
      });
    const touch = (a: DOMRect, b: DOMRect) =>
      a.left < b.right &&
      b.left < a.right &&
      a.top < b.bottom &&
      b.top < a.bottom;
    for (const text of ["Easy", "Quite hard", "Rather difficult"]) {
      name.textContent = text;
      for (let width = 240; width <= 448; width++) {
        (header as HTMLElement).style.width = `${width}px`;
        const line = header.getBoundingClientRect();
        const pairs = [boxes(things), boxes([things[3], ["the ?", help]])];
        for (const parts of pairs)
          parts.forEach((a, index) => {
            const at = `at ${width} px with "${text}"`;
            if (a.box.left < line.left || a.box.right > line.right + 0.5)
              problems.add(`${a.what} sticks out ${at}`);
            for (const b of parts.slice(index + 1))
              if (touch(a.box, b.box))
                problems.add(`${a.what} touches ${b.what} ${at}`);
          });
      }
    }
    return [...problems];
  });
