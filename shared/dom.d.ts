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
/**
 * Gives the focus to the player in an element, whose keys work only while it is in
 * there. The player marks what takes the focus for it with `data-takes-keys`, and with
 * `data-quiet` that shows no ring for now: nobody may be at the keys. Returns whether
 * there is a player.
 */
export declare function focusPlayer(around: Element, quiet?: boolean): boolean;
