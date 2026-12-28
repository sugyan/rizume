/** What an element lies in on the page. In a shadow tree that can be an element outside of it. */
export declare function parentOf(element: Element): Element | null;
/** Whether an element lies in another one on the page, or is that one. */
export declare function liesIn(element: Element, other: Element): boolean;
