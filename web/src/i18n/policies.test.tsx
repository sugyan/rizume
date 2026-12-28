import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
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
