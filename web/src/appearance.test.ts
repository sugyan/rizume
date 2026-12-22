import { describe, expect, it } from "vitest";
import indexHtml from "../index.html?raw";
import { isDark, parseAppearance, THEME_COLORS } from "./appearance";

describe("parseAppearance", () => {
  it("reads what the visitor picked", () => {
    expect(parseAppearance("light")).toBe("light");
    expect(parseAppearance("dark")).toBe("dark");
  });

  it("follows the system without a pick it knows", () => {
    expect(parseAppearance(null)).toBe("system");
    expect(parseAppearance("")).toBe("system");
    expect(parseAppearance("sepia")).toBe("system");
  });
});

describe("isDark", () => {
  it("follows the pick over the system", () => {
    expect(isDark("light", true)).toBe(false);
    expect(isDark("dark", false)).toBe(true);
  });

  it("follows the system otherwise", () => {
    expect(isDark("system", true)).toBe(true);
    expect(isDark("system", false)).toBe(false);
  });
});

/**
 * Runs the script in index.html, and returns what it makes of the page.
 * `stored` is what the browser keeps, or an error if storage is blocked.
 */
function firstPaint(stored: string | null | Error, systemIsDark: boolean) {
  const script = /<script>(.*?)<\/script>/s.exec(indexHtml)?.[1];
  if (script === undefined) throw new Error("index.html has no script");
  const classes = new Set<string>();
  const themeColor = {
    content: /<meta name="theme-color" content="(.*?)"/.exec(indexHtml)?.[1],
  };
  new Function("localStorage", "matchMedia", "document", script)(
    {
      getItem: () => {
        if (stored instanceof Error) throw stored;
        return stored;
      },
    },
    () => ({ matches: systemIsDark }),
    {
      documentElement: { classList: classes },
      querySelector: () => themeColor,
    },
  );
  return { dark: classes.has("dark"), themeColor: themeColor.content };
}

describe("the script in index.html", () => {
  it.each([null, "light", "dark", "", "sepia"])(
    "agrees with this code when the browser keeps %j",
    (stored) => {
      for (const systemIsDark of [false, true]) {
        const dark = isDark(parseAppearance(stored), systemIsDark);
        expect(firstPaint(stored, systemIsDark)).toEqual({
          dark,
          themeColor: dark ? THEME_COLORS.dark : THEME_COLORS.light,
        });
      }
    },
  );

  it("follows the system when storage is blocked", () => {
    const blocked = new Error("blocked");
    expect(firstPaint(blocked, true).dark).toBe(true);
    expect(firstPaint(blocked, false).dark).toBe(false);
  });
});
