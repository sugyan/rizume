import { useEffect, useId, useRef } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// players/shared/Icon.tsx
/** A drawing of 24 by 24 units for a button, in the color of its text. */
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
/** `tapHandlers` for a button by itself. */
function pressHandlers(onPress) {
	return tapHandlers((event) => event.currentTarget, onPress);
}
// players/shared/Controls.tsx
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
			...pressHandlers((_button, count) => {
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
// players/shared/dom.ts
/** What an element lies in on the page. In a shadow tree that can be an element outside of it. */
function parentOf(element) {
	const root = element.getRootNode();
	const host = root instanceof ShadowRoot ? root.host : null;
	return element.assignedSlot ?? element.parentElement ?? host;
}
/** Whether an element lies in another one on the page, or is that one. */
function liesIn(element, other) {
	for (let around = element; around !== null; around = parentOf(around)) if (around === other) return true;
	return false;
}
// players/shared/Dialog.tsx
/** Closes the dialog that a button is in, with an answer for `onClose`. */
function closeDialog(button, answer = "") {
	button.closest("dialog")?.close(answer);
}
/**
* Closes a dialog on Escape. The browser would do that as well, but it does
* not mark the key as used, and code of the page that does something of its own
* on Escape could not tell that this one was for the dialog.
*/
function closeOnEscape(dialog, event) {
	if (event.key !== "Escape" || event.defaultPrevented || !dialog.open) return;
	event.preventDefault();
	dialog.close();
}
/**
* Whether another modal dialog lies over this one: one that neither holds it
* nor lies in it. The page does not tell which of the two was opened later,
* and need not: where it was this one, the browser closes it on Escape.
*/
function isCovered(dialog) {
	try {
		return [...dialog.ownerDocument.querySelectorAll("dialog:modal")].some((other) => !liesIn(dialog, other) && !liesIn(other, dialog));
	} catch {
		return false;
	}
}
/** How many dialogs hold the page, and what lets go of it. */
var holders = 0;
var letGo = () => {};
/**
* Keeps the page behind a dialog from scrolling. The page gives up the room of
* its scroll bar, which the veil could not cover, and keeps as much free at its
* edge, so that nothing on it moves. Returns what ends all that.
*/
function holdPage({ documentElement: page }) {
	holders += 1;
	if (holders === 1) {
		const { style } = page;
		const { overflow, scrollbarGutter, paddingRight } = style;
		const widthOf = () => page.getBoundingClientRect().width;
		const before = widthOf();
		style.overflow = "hidden";
		style.scrollbarGutter = "auto";
		style.paddingRight = `${widthOf() - before}px`;
		letGo = () => {
			Object.assign(style, {
				overflow,
				scrollbarGutter,
				paddingRight
			});
		};
	}
	return () => {
		holders -= 1;
		if (holders === 0) letGo();
	};
}
/**
* A window over the page, open for as long as it is rendered. It is a native
* modal `<dialog>`: the browser keeps the focus and the pointer inside and gives
* the focus back to what had it before.
*/
function Dialog({ labelledBy, describedBy, initialFocus, width, onClose, children }) {
	const dialogRef = useRef(null);
	const closedByCleanupRef = useRef(false);
	const downBesideRef = useRef(false);
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		const release = holdPage(dialog.ownerDocument);
		dialog.showModal();
		initialFocus.current?.focus();
		const { body } = dialog.ownerDocument;
		const onBodyKey = (event) => {
			if (event.target === body && !isCovered(dialog)) closeOnEscape(dialog, event);
		};
		body.addEventListener("keydown", onBodyKey);
		return () => {
			body.removeEventListener("keydown", onBodyKey);
			release();
			if (!dialog.open) return;
			closedByCleanupRef.current = true;
			dialog.close();
		};
	}, [initialFocus]);
	return /* @__PURE__ */ jsx("dialog", {
		ref: dialogRef,
		"aria-labelledby": labelledBy,
		"aria-describedby": describedBy,
		onClose: (event) => {
			if (closedByCleanupRef.current) closedByCleanupRef.current = false;
			else onClose(event.currentTarget.returnValue);
		},
		onKeyDown: (event) => closeOnEscape(event.currentTarget, event),
		onPointerDown: (event) => {
			downBesideRef.current = event.target === event.currentTarget;
		},
		onClick: (event) => {
			const { currentTarget: dialog, target } = event;
			if (downBesideRef.current && target === dialog) dialog.close();
			downBesideRef.current = false;
		},
		className: `m-auto w-full border-0 bg-transparent p-4 text-gray-900 scheme-light backdrop:bg-black/50 dark:text-slate-100 dark:scheme-dark dark:backdrop:bg-black/60 [&:lang(ja)]:[word-break:auto-phrase] ${width}`,
		children
	});
}
var panel = "rounded-lg bg-white dark:bg-slate-800";
var button = "min-h-11 cursor-pointer touch-manipulation rounded-md border px-4 text-sm font-medium select-none";
var plainButton = `${button} border-gray-400 bg-white text-gray-900 hover:bg-gray-200 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700`;
var dangerButton = `${button} border-red-700 bg-red-700 text-white hover:bg-red-800`;
/**
* Asks before something is thrown away. The focus starts on Cancel, so that a
* key pressed in haste throws nothing away.
*/
function ConfirmDialog({ title, message, confirmLabel, cancelLabel, onConfirm, onCancel }) {
	const [titleId, messageId] = [useId(), useId()];
	const cancelRef = useRef(null);
	return /* @__PURE__ */ jsx(Dialog, {
		labelledBy: titleId,
		describedBy: messageId,
		initialFocus: cancelRef,
		width: "max-w-sm",
		onClose: (answer) => answer === "confirm" ? onConfirm() : onCancel(),
		children: /* @__PURE__ */ jsxs("div", {
			className: `${panel} p-6`,
			children: [
				/* @__PURE__ */ jsx("h2", {
					id: titleId,
					className: "m-0 text-lg font-semibold",
					children: title
				}),
				/* @__PURE__ */ jsx("p", {
					id: messageId,
					className: "mt-2 mb-5 text-sm leading-relaxed",
					children: message
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "flex flex-wrap justify-end gap-2",
					children: [/* @__PURE__ */ jsx("button", {
						ref: cancelRef,
						type: "button",
						className: plainButton,
						...pressHandlers((button) => closeDialog(button)),
						children: cancelLabel
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						className: dangerButton,
						...pressHandlers((button) => closeDialog(button, "confirm")),
						children: confirmLabel
					})]
				})
			]
		})
	});
}
/**
* The window that explains a puzzle. Its title and the × stay in view over the
* text, which scrolls and ends with a button that closes the window as well.
*/
function HelpDialog({ messages, contentRef, onClose, children }) {
	const titleId = useId();
	const ownRef = useRef(null);
	const content = contentRef ?? ownRef;
	return /* @__PURE__ */ jsx(Dialog, {
		labelledBy: titleId,
		initialFocus: content,
		width: "max-w-xl",
		onClose,
		children: /* @__PURE__ */ jsxs("div", {
			className: `${panel} flex max-h-[min(85dvh,calc(100dvh-4.5rem))] flex-col`,
			children: [/* @__PURE__ */ jsxs("header", {
				className: "flex items-center justify-between border-b border-gray-300 py-1.5 pr-2 pl-5 dark:border-slate-600",
				children: [/* @__PURE__ */ jsx("h2", {
					id: titleId,
					className: "m-0 text-lg font-bold",
					children: messages.howToPlay
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "flex size-11 cursor-pointer touch-manipulation items-center justify-center rounded-md border-0 bg-transparent p-0 text-gray-600 select-none hover:bg-gray-200 dark:text-slate-300 dark:hover:bg-slate-700",
					"aria-label": messages.close,
					...pressHandlers((button) => closeDialog(button)),
					children: /* @__PURE__ */ jsxs(Icon, { children: [/* @__PURE__ */ jsx("path", { d: "M6 6 18 18" }), /* @__PURE__ */ jsx("path", { d: "M18 6 6 18" })] })
				})]
			}), /* @__PURE__ */ jsxs("div", {
				ref: content,
				role: "region",
				"aria-labelledby": titleId,
				tabIndex: 0,
				className: "flex flex-col gap-6 overflow-y-auto overscroll-contain rounded-b-lg px-5 pb-4 text-sm leading-relaxed not-has-[>nav]:pt-4 has-[>nav]:scroll-pt-14 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400",
				children: [children, /* @__PURE__ */ jsx("button", {
					type: "button",
					className: `${plainButton} w-full shrink-0`,
					...pressHandlers((button) => closeDialog(button)),
					children: messages.gotIt
				})]
			})]
		})
	});
}
// players/shared/messages.ts
/** The texts of `Controls` in English. */
var controlsMessages = {
	controlsLabel: "Game controls",
	undo: "Undo",
	reset: "Reset",
	check: "Check",
	hint: "Hint",
	used: (times) => `Used ${times} ${times === 1 ? "time" : "times"}`
};
/** The texts of the dialogs in English. */
var dialogMessages = {
	howToPlay: "How to play",
	close: "Close",
	gotIt: "Got it",
	resetTitle: "Reset the puzzle?",
	leaveTitle: "Leave this puzzle?",
	leaveConfirm: "New puzzle",
	cancel: "Cancel"
};
// players/shared/seed.ts
/** The largest seed: every generator takes any 64-bit number. */
var MAX_SEED = 2n ** 64n - 1n;
/**
* The seed that a text names, typed or from a URL; `null` if it is no whole
* number that a generator takes. Full-width digits, as a Japanese keyboard
* may give them, count as digits.
*/
function parseSeed(text) {
	const digits = text.normalize("NFKC").trim();
	if (!/^[0-9]+$/.test(digits)) return null;
	const seed = BigInt(digits);
	return seed <= MAX_SEED ? seed : null;
}
/** A new seed, for an engine's `randomSeed`. */
function randomSeed() {
	return crypto.getRandomValues(/* @__PURE__ */ new BigUint64Array(1))[0];
}
export { ConfirmDialog as a, parentOf as c, controlButton as d, pressHandlers as f, isDoubleClick as h, dialogMessages as i, Controls as l, ignoreHeldKey as m, randomSeed as n, HelpDialog as o, tapHandlers as p, controlsMessages as r, liesIn as s, parseSeed as t, busyIcon as u };
