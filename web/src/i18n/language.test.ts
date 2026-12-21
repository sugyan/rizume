import { describe, expect, it } from "vitest";
import { pickLanguage } from "./language";

const OFFERED = ["en", "ja"] as const;

describe("pickLanguage", () => {
  it("keeps the visitor's pick over the browser's languages", () => {
    expect(pickLanguage(OFFERED, "ja", ["en-US"])).toBe("ja");
    expect(pickLanguage(OFFERED, "en", ["ja-JP"])).toBe("en");
  });

  it("ignores a pick the site doesn't offer", () => {
    expect(pickLanguage(OFFERED, "fr", ["ja"])).toBe("ja");
  });

  it("takes the first browser language the site offers", () => {
    expect(pickLanguage(OFFERED, null, ["fr-FR", "ja-JP", "en"])).toBe("ja");
    expect(pickLanguage(OFFERED, null, ["EN-gb", "ja"])).toBe("en");
  });

  it("falls back to the first language offered", () => {
    expect(pickLanguage(OFFERED, null, ["fr", "de"])).toBe("en");
    expect(pickLanguage(OFFERED, null, [])).toBe("en");
  });
});
