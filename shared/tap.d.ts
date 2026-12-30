import type { MouseEvent, PointerEvent, SyntheticEvent } from "react";
/** The event handlers that `tapHandlers` produces. Spread them onto an element. */
export interface TapHandlers {
    onPointerDown: (event: PointerEvent) => void;
    onPointerUp: (event: PointerEvent) => void;
    onPointerCancel: (event: PointerEvent) => void;
    onClick: (event: MouseEvent) => void;
}
/**
 * Makes taps reliable on touch screens: every tap counts exactly once, also
 * when taps follow each other quickly.
 *
 * Touch and pen input is handled from the pointer events themselves. A tap is
 * a pointer that goes down on an element and up again close by without the
 * browser cancelling it, so starting to scroll on the board changes nothing.
 * This path does not depend on `click`, which some mobile browsers drop or
 * deliver to the previously tapped element when taps come in quick
 * succession. The click that follows a handled tap is ignored. When the
 * tap changed what lies under the finger, that click and the mouse events
 * around it would hit something the player never touched, so they are
 * stopped before they reach it.
 *
 * A mouse keeps the usual behaviour: it acts on `click`, as do keyboards and
 * assistive technology that activate an element.
 *
 * `find` returns the element a pointer event belongs to, or `null` when the
 * event did not hit anything that can be tapped. `onTap` receives that
 * element, and how many taps or clicks in a row this is, as `detail` tells it
 * of a click: 2 for the second one of a double tap, and 0 for a key.
 */
export declare function tapHandlers(find: (event: SyntheticEvent) => Element | null, onTap: (element: Element, count: number) => void): TapHandlers;
/** `tapHandlers` for a button by itself. */
export declare function pressHandlers(onPress: (button: Element, count: number) => void): TapHandlers;
