/** What an element lies in on the page. In a shadow tree that can be an element outside of it. */
export function parentOf(element: Element): Element | null {
  const root = element.getRootNode();
  const host = root instanceof ShadowRoot ? root.host : null;
  return element.assignedSlot ?? element.parentElement ?? host;
}

/** Whether an element lies in another one on the page, or is that one. */
export function liesIn(element: Element, other: Element): boolean {
  for (
    let around: Element | null = element;
    around !== null;
    around = parentOf(around)
  ) {
    if (around === other) return true;
  }
  return false;
}
