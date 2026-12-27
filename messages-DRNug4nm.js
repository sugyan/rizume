import { useId } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// players/shared/press.ts
/**
* Whether it is the second click of a double click. A third click in a row is a
* press again: whoever goes on clicking means it, and a button that took none of
* these clicks would seem dead.
*/
function isDoubleClick({ detail }) {
	return detail === 2;
}
/**
* Keeps a key that is held down from pressing a button again and again, or the
* title of a part that is folded, as Enter does in a browser. Space presses it
* once, when it is let go.
*/
function ignoreHeldKey(event) {
	if (event.repeat && event.key === "Enter") event.preventDefault();
}
// players/shared/tap.ts
/**
* How far a finger may travel between touching down and lifting for the
* gesture to still count as a tap, in CSS pixels. Farther than that, the
* player was scrolling or changed their mind.
*/
var TAP_SLOP = 10;
/**
* How long after a tap the clicks that browsers synthesise for it are
* ignored, in milliseconds.
*/
var CLICK_SUPPRESSION_MS = 500;
/**
* How soon after a tap the next one on the same element makes a double tap of
* the two, in milliseconds, from one lift of the finger to the other.
*/
var DOUBLE_TAP_MS = 400;
var touches = /* @__PURE__ */ new Map();
var suppressClicksUntil = 0;
/** The element of the last handled tap, until the next pointer goes down. */
var tapped = null;
/** The last handled tap, and how many there were in a row with it. */
var last = {
	element: null,
	time: 0,
	count: 0
};
var guarded = /* @__PURE__ */ new WeakSet();
/**
* Ignores clicks from now on. The time for it runs from when the page is free
* again, which a timer tells: a tap can keep the page busy for longer than that,
* with a hint that is worked out in it, and its own click waits as long.
*/
function suppressClicks() {
	suppressClicksUntil = 1e400;
	setTimeout(() => {
		suppressClicksUntil = performance.now() + CLICK_SUPPRESSION_MS;
	}, 0);
}
/** The mouse events that browsers synthesise for a tap, after its pointer events. */
var SYNTHESISED = [
	"mousedown",
	"mouseup",
	"click"
];
/**
* Swallows the synthesised events of a handled tap that land outside the
* tapped element. That happens when the tap moved something else under the
* finger: it opened or closed a dialog, or it replaced the view.
*/
function swallowStray(event) {
	if (tapped === null || performance.now() >= suppressClicksUntil) return;
	if (tapped.contains(event.target)) return;
	event.preventDefault();
	event.stopPropagation();
}
/** A new pointer starts a gesture of its own; what follows belongs to it. */
function forgetTap() {
	tapped = null;
}
function guard(document) {
	if (guarded.has(document)) return;
	guarded.add(document);
	document.addEventListener("pointerdown", forgetTap, true);
	for (const type of SYNTHESISED) document.addEventListener(type, swallowStray, true);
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
function tapHandlers(find, onTap) {
	return {
		onPointerDown(event) {
			if (event.pointerType === "mouse" || event.button !== 0) return;
			const element = find(event);
			if (element !== null) touches.set(event.pointerId, {
				element,
				x: event.clientX,
				y: event.clientY
			});
		},
		onPointerUp(event) {
			const touch = touches.get(event.pointerId);
			if (touch === void 0) return;
			touches.delete(event.pointerId);
			if (Math.hypot(event.clientX - touch.x, event.clientY - touch.y) > TAP_SLOP) return;
			suppressClicks();
			tapped = touch.element;
			guard(touch.element.ownerDocument);
			last = {
				element: touch.element,
				time: event.timeStamp,
				count: touch.element === last.element && event.timeStamp - last.time < DOUBLE_TAP_MS ? last.count + 1 : 1
			};
			onTap(touch.element, last.count);
		},
		onPointerCancel(event) {
			touches.delete(event.pointerId);
		},
		onClick(event) {
			if (performance.now() < suppressClicksUntil) return;
			const element = find(event);
			if (element !== null) onTap(element, event.detail);
		}
	};
}
// players/shared/Controls.tsx
function Icon({ children }) {
	return /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 2,
		strokeLinecap: "round",
		strokeLinejoin: "round",
		className: "block size-5",
		"aria-hidden": "true",
		children
	});
}
var undoIcon = /* @__PURE__ */ jsxs(Icon, { children: [/* @__PURE__ */ jsx("path", { d: "M9 14 4 9l5-5" }), /* @__PURE__ */ jsx("path", { d: "M4 9h10.5a5.5 5.5 0 0 1 0 11H11" })] });
var resetIcon = /* @__PURE__ */ jsxs(Icon, { children: [/* @__PURE__ */ jsx("path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" }), /* @__PURE__ */ jsx("path", { d: "M3 3v5h5" })] });
var checkIcon = /* @__PURE__ */ jsxs(Icon, { children: [/* @__PURE__ */ jsx("circle", {
	cx: "12",
	cy: "12",
	r: "9"
}), /* @__PURE__ */ jsx("path", { d: "m8.5 12 2.5 2.5 4.5-5" })] });
var hintIcon = /* @__PURE__ */ jsxs(Icon, { children: [
	/* @__PURE__ */ jsx("path", { d: "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" }),
	/* @__PURE__ */ jsx("path", { d: "M9 18h6" }),
	/* @__PURE__ */ jsx("path", { d: "M10 22h4" })
] });
/** The height and the shape of these buttons, for one that stands beside them. */
var controlButton = "flex h-14 flex-col items-center justify-center gap-0.5 rounded-md border text-xs whitespace-nowrap cursor-pointer touch-manipulation select-none";
var barButton = `${controlButton} min-w-12 px-px`;
/**
* Buttons that stay together. Each is as wide as its column may get, or gives way
* down to its label where the bar has less room than that.
*/
var buttonGroup = "grid max-w-max grow basis-[min-content] auto-cols-[minmax(max-content,4.5rem)] grid-flow-col gap-x-1.5";
/** What an icon does while its button is at work: nothing if that is quick. */
var busyIcon = "motion-safe:animate-[pulse_1s_0.2s_ease-in-out_infinite] motion-reduce:opacity-40";
var plainColors = "border-gray-400 bg-white text-gray-700 not-aria-disabled:hover:bg-gray-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:not-aria-disabled:hover:bg-slate-700";
var helpColors = "border-amber-500 bg-amber-50 font-semibold text-amber-900 not-aria-disabled:hover:bg-amber-100 dark:border-amber-600 dark:bg-amber-900/30 dark:text-amber-100 dark:not-aria-disabled:hover:bg-amber-900/50";
/** The handlers for the presses of a button: `count` of them in a row. */
var pressHandlers = (onPress) => tapHandlers((event) => event.currentTarget, (_button, count) => onPress(count));
/**
* A button of the bar. One that is disabled only says so and takes no press. It
* keeps the focus, which the keys of a player need, when its own press was the
* last one possible.
*/
function Button({ label, icon, onPress, disabled }) {
	return /* @__PURE__ */ jsxs("button", {
		type: "button",
		className: `${barButton} aria-disabled:cursor-not-allowed aria-disabled:opacity-50 ${plainColors}`,
		"aria-disabled": disabled || void 0,
		...pressHandlers(() => {
			if (!disabled) onPress();
		}),
		children: [icon, label]
	});
}
/**
* Check or Hint, with how many times it was used in this play.
*
* The count sits beside the button rather than in it, so that the name of the
* button stays the same however often it is pressed; screen readers hear the
* count as its description. It keeps to the width of the button, which can stand
* at the edge of the page.
*
* A double click, a double tap and a key that is held down are one press. A third
* click or tap in a row is the next one.
*/
function CountedButton({ label, icon, messages, button: { onPress, used, disabled = false, busy = false } }) {
	const usedId = useId();
	return /* @__PURE__ */ jsxs("div", {
		className: "relative",
		children: [/* @__PURE__ */ jsxs("button", {
			type: "button",
			className: `${barButton} w-full aria-disabled:not-aria-busy:cursor-not-allowed aria-disabled:not-aria-busy:opacity-50 aria-busy:cursor-progress ${helpColors}`,
			onKeyDown: ignoreHeldKey,
			"aria-disabled": disabled || busy || void 0,
			"aria-busy": busy || void 0,
			"aria-describedby": used > 0 ? usedId : void 0,
			...pressHandlers((count) => {
				if (!disabled && !busy && count !== 2) onPress();
			}),
			children: [/* @__PURE__ */ jsx("span", {
				className: busy ? busyIcon : void 0,
				children: icon
			}), label]
		}), used > 0 && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
			className: "pointer-events-none absolute -top-2 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-700 px-1 text-[11px] font-bold text-white tabular-nums dark:bg-amber-500 dark:text-slate-900",
			"aria-hidden": "true",
			children: used
		}), /* @__PURE__ */ jsx("span", {
			id: usedId,
			className: "sr-only",
			children: messages.used(used)
		})] })]
	});
}
/**
* The controls that every player has, whatever its puzzle, in one bar: Undo and
* Reset on the left, which only change the board, and Check and Hint on the right,
* which tell something about the solution. A page may count those against a play
* (`onAction` reports each check, `onHintRequest` each hint), so they look
* different from the rest and show how many times they were used. Redo has no
* button: it is there for the keys alone.
*
* All four stand in one line on a phone, down to a window of 320 px. Where the bar
* has less room than their labels need, as in a narrow column beside a board,
* Check and Hint go below the others.
*/
function Controls({ messages, canUndo, onUndo, canReset, onReset, check, hint }) {
	return /* @__PURE__ */ jsxs("div", {
		role: "group",
		"aria-label": messages.controlsLabel,
		className: "mx-auto flex w-full max-w-md min-w-0 flex-wrap justify-between gap-x-3 gap-y-2",
		children: [/* @__PURE__ */ jsxs("div", {
			className: buttonGroup,
			children: [/* @__PURE__ */ jsx(Button, {
				label: messages.undo,
				icon: undoIcon,
				onPress: onUndo,
				disabled: !canUndo
			}), /* @__PURE__ */ jsx(Button, {
				label: messages.reset,
				icon: resetIcon,
				onPress: onReset,
				disabled: !canReset
			})]
		}), (check || hint) && /* @__PURE__ */ jsxs("div", {
			className: buttonGroup,
			children: [check && /* @__PURE__ */ jsx(CountedButton, {
				label: messages.check,
				icon: checkIcon,
				messages,
				button: check
			}), hint && /* @__PURE__ */ jsx(CountedButton, {
				label: messages.hint,
				icon: hintIcon,
				messages,
				button: hint
			})]
		})]
	});
}
// players/shared/messages.ts
/** These texts in English. */
var controlsMessages = {
	controlsLabel: "Game controls",
	undo: "Undo",
	reset: "Reset",
	check: "Check",
	hint: "Hint",
	used: (times) => `Used ${times} ${times === 1 ? "time" : "times"}`
};
export { tapHandlers as a, controlButton as i, Controls as n, ignoreHeldKey as o, busyIcon as r, isDoubleClick as s, controlsMessages as t };
