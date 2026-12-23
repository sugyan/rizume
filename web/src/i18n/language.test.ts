import { describe, expect, it } from "vitest";
import { chooseLanguage } from "./language";

const OFFERED = ["en", "ja"] as const;

describe("chooseLanguage", () => {
  it("keeps the visitor's pick over the browser's languages", () => {
    expect(chooseLanguage(OFFERED, "ja", ["en-US"])).toBe("ja");
    expect(chooseLanguage(OFFERED, "en", ["ja-JP"])).toBe("en");
  });

  it("ignores a pick the site doesn't offer", () => {
    expect(chooseLanguage(OFFERED, "fr", ["ja"])).toBe("ja");
  });

  it("takes the first browser language the site offers", () => {
    expect(chooseLanguage(OFFERED, null, ["fr-FR", "ja-JP", "en"])).toBe("ja");
    expect(chooseLanguage(OFFERED, null, ["EN-gb", "ja"])).toBe("en");
  });

  it("falls back to the first language offered", () => {
    expect(chooseLanguage(OFFERED, null, ["fr", "de"])).toBe("en");
    expect(chooseLanguage(OFFERED, null, [])).toBe("en");
  });
});
