import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import apacheLicense from "../../../LICENSES/Apache-2.0.txt?raw";
import fontLicense from "../../node_modules/@fontsource/google-sans/LICENSE?raw";
import notices from "../../public/third-party-notices.txt?raw";
import * as japanese from "./ja/policies";
import * as english from "./policies";

/** A text without its words: its headings, lists and links, in their order. */
function outline(body: ReactNode): string[] {
  return renderToStaticMarkup(body).match(/<[^/][^>]*>/g) ?? [];
}

describe.each(["privacy", "terms"] as const)("%s", (name) => {
  it("has the same sections, lists and links in every language", () => {
    const sections = outline(english[name].body);
    expect(sections).toContain('<h2 id="contact">');
    expect(outline(japanese[name].body)).toEqual(sections);
  });
});

it("links the terms to the notices, which have the text of each license", () => {
  expect(outline(english.terms.body)).toContain(
    '<a href="/third-party-notices.txt">',
  );
  expect(notices).toContain("https://github.com/googlefonts/noto-emoji");
  expect(notices).toContain(apacheLicense);
  expect(notices).toContain(fontLicense);
});
