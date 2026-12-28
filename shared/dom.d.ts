/** What an element lies in on the page. In a shadow tree that can be an element outside of it. */
export declare function parentOf(element: Element): Element | null;
/**
 * Scrolls as little as it takes to show an element. It is done at once, also
 * on a page that asks for smooth scrolling: what is measured or scrolled to
 * next has to find the page where it will stay.
 */
export declare function show(element: Element | null): void;
/** Whether an element lies in another one on the page, or is that one. */
export declare function liesIn(element: Element, other: Element): boolean;
/** What has the focus, as seen from an element, which can be in a shadow tree. */
export declare function focusedNear(element: Element): Element | null;
