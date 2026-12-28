/** What an element lies in on the page. In a shadow tree that can be an element outside of it. */
export function parentOf(element: Element): Element | null {
  const root = element.getRootNode();
  const host = root instanceof ShadowRoot ? root.host : null;
  return element.assignedSlot ?? element.parentElement ?? host;
}

/**
 * Scrolls as little as it takes to show an element. It is done at once, also
 * on a page that asks for smooth scrolling: what is measured or scrolled to
 * next has to find the page where it will stay.
 */
export function show(element: Element | null) {
  element?.scrollIntoView({
    block: "nearest",
    inline: "nearest",
    behavior: "instant",
  });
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

/** What has the focus, as seen from an element, which can be in a shadow tree. */
export function focusedNear(element: Element): Element | null {
  const root = element.getRootNode();
  const inTree = root instanceof ShadowRoot ? root.activeElement : null;
  return inTree ?? element.ownerDocument.activeElement;
}
