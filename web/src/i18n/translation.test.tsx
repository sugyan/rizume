import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { translated } from "./translation";

const english = {
  play: "Play",
  board: {
    size: (n: number) => `${n} by ${n}`,
    controls: { undo: "Undo", reset: "Reset" },
  },
  rules: [<b>One</b>, "Two"] as ReactNode[],
  note: (<i>Note</i>) as ReactNode,
};

describe("translated", () => {
  it("takes each text that the translation has, and else the English one", () => {
    const texts = translated(english, {
      play: "Jouer",
      board: { controls: { undo: "Annuler" } },
    });
    expect(texts).toEqual({
      ...english,
      play: "Jouer",
      board: {
        size: english.board.size,
        controls: { undo: "Annuler", reset: "Reset" },
      },
    });
    expect(texts.board.size(4)).toBe("4 by 4");
  });

  it("takes a function, a list and JSX whole", () => {
    const rules = ["Un"];
    const note = <i>Remarque</i>;
    const texts = translated(english, {
      board: { size: (n) => `${n} sur ${n}` },
      rules,
      note,
    });
    expect(texts.board.size(4)).toBe("4 sur 4");
    expect(texts.rules).toBe(rules);
    expect(texts.note).toBe(note);
  });

  it("leaves the English texts as they are", () => {
    translated(english, { board: { controls: { undo: "Annuler" } } });
    expect(english.board.controls.undo).toBe("Undo");
  });
});
