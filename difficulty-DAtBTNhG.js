import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// players/shared/CheckResult.tsx
/**
* What Check found, for the line right under the buttons. The board marks the
* entries that are wrong.
*/
function CheckResult({ messages, mistakes, more }) {
	if (mistakes === 0) return /* @__PURE__ */ jsx(Good, { children: messages.checkNone });
	return /* @__PURE__ */ jsxs("span", {
		className: "text-gray-900 dark:text-slate-100",
		children: [/* @__PURE__ */ jsx("strong", { children: messages.checkSome(mistakes) }), more && messages.sentenceGap + more]
	});
}
/** Good news has a color and a mark of its own, so that it is seen as an answer. */
function Good({ children }) {
	return /* @__PURE__ */ jsxs("strong", {
		className: "text-green-700 dark:text-green-400",
		children: [/* @__PURE__ */ jsx(CheckMark, {}), children]
	});
}
/** It stands in the line of the text after it, and is as large. */
function CheckMark() {
	return /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 3.5,
		strokeLinecap: "round",
		strokeLinejoin: "round",
		className: "mr-1 inline-block size-[1.15em] align-[-0.15em]",
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx("path", { d: "m4 13 5 5L20 6" })
	});
}
// players/shared/Icon.tsx
/** A drawing of 24 by 24 units for a button, in the color of its text. */
function Icon({ children, size = "size-5" }) {
	return /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 2,
		strokeLinecap: "round",
		strokeLinejoin: "round",
		className: `block ${size}`,
		"aria-hidden": "true",
		children
	});
}
// players/shared/press.ts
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
// players/shared/button.ts
/** The classes of a button with a label in a dialog or a form, but for its colors. */
var textButton = "min-h-11 cursor-pointer touch-manipulation rounded-md border px-4 text-sm font-medium select-none";
/** A button that looks like a link. */
var linkButton = "min-h-11 cursor-pointer touch-manipulation border-0 bg-transparent px-2 text-sm text-blue-600 underline select-none hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
/** One that isn't the first choice. */
var plainButton$1 = `${textButton} border-gray-400 bg-white text-gray-900 hover:bg-gray-200 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700`;
// players/shared/dom.ts
/** What an element lies in on the page. In a shadow tree that can be an element outside of it. */
function parentOf(element) {
	const root = element.getRootNode();
	const host = root instanceof ShadowRoot ? root.host : null;
	return element.assignedSlot ?? element.parentElement ?? host;
}
/**
* Scrolls as little as it takes to show an element. It is done at once, also
* on a page that asks for smooth scrolling: what is measured or scrolled to
* next has to find the page where it will stay.
*/
function show(element) {
	element?.scrollIntoView({
		block: "nearest",
		inline: "nearest",
		behavior: "instant"
	});
}
/** Whether an element lies in another one on the page, or is that one. */
function liesIn(element, other) {
	for (let around = element; around !== null; around = parentOf(around)) if (around === other) return true;
	return false;
}
/** What has the focus, as seen from an element, which can be in a shadow tree. */
function focusedNear(element) {
	const root = element.getRootNode();
	return (root instanceof ShadowRoot ? root.activeElement : null) ?? element.ownerDocument.activeElement;
}
/**
* Gives the focus to the player in an element, whose keys work only while it is in
* there. The player marks what takes the focus for it with `data-takes-keys`, and with
* `data-quiet` that shows no ring for now: nobody may be at the keys. Returns whether
* there is a player.
*/
function focusPlayer(around, quiet = true) {
	const target = around.querySelector("[data-takes-keys]");
	if (quiet) target?.setAttribute("data-quiet", "");
	target?.focus({ preventScroll: true });
	return target !== null;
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
var dangerButton = `${textButton} border-red-700 bg-red-700 text-white hover:bg-red-800`;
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
						className: plainButton$1,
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
					className: `${plainButton$1} w-full shrink-0`,
					...pressHandlers((button) => closeDialog(button)),
					children: messages.gotIt
				})]
			})]
		})
	});
}
// players/shared/PressButton.tsx
/**
* A button on which every tap counts once (tap.ts). It has the focus by then, which
* a finger, and any press in Safari, would give it later or never: a dialog that it
* opens gives the focus back to it.
*/
function PressButton({ onPress, ...props }) {
	return /* @__PURE__ */ jsx("button", {
		type: "button",
		...props,
		...pressHandlers((button) => {
			button.focus({ preventScroll: true });
			onPress();
		})
	});
}
// players/shared/Frame.tsx
var helpIcon = /* @__PURE__ */ jsxs(Icon, {
	size: "size-6",
	children: [
		/* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "12",
			r: "10"
		}),
		/* @__PURE__ */ jsx("path", { d: "M9.1 9a3 3 0 0 1 5.8 1c0 2-2.9 2.6-2.9 4" }),
		/* @__PURE__ */ jsx("path", { d: "M12 17.5h.01" })
	]
});
/**
* The line over the board: which puzzle it is and how hard, the rules, and the way
* to another puzzle.
*
* It is one line on a phone too, and in a narrow column beside a board, where the
* name gets smaller. The buttons are higher than the line, for a finger, and take
* no more room for it.
*/
function Header({ messages, title, difficulty, onShowHowToPlay, onNewPuzzle }) {
	if (!(title || difficulty || onShowHowToPlay || onNewPuzzle)) return null;
	return /* @__PURE__ */ jsx("div", {
		"data-slot": "header",
		className: "@container mx-auto w-full max-w-md",
		children: /* @__PURE__ */ jsxs("div", {
			className: "flex min-h-8 flex-wrap items-center gap-x-2 gap-y-3 @max-[19rem]:gap-x-1",
			children: [
				title && /* @__PURE__ */ jsx("h1", {
					className: "m-0 text-2xl leading-8 font-bold whitespace-nowrap @max-[21rem]:text-xl @max-[19rem]:text-base",
					children: title
				}),
				difficulty && /* @__PURE__ */ jsxs("span", {
					className: "rounded bg-slate-200 px-2 py-0.5 text-xs whitespace-nowrap text-gray-900 dark:bg-slate-700 dark:text-slate-100",
					children: [/* @__PURE__ */ jsx("span", {
						"aria-hidden": "true",
						children: difficulty
					}), /* @__PURE__ */ jsx("span", {
						className: "sr-only",
						children: messages.difficultyLabel(difficulty)
					})]
				}),
				onShowHowToPlay && /* @__PURE__ */ jsx("div", {
					className: "-my-1.5 -mr-1 -ml-2.5",
					children: /* @__PURE__ */ jsx(PressButton, {
						"aria-label": messages.howToPlay,
						title: messages.howToPlay,
						className: "flex size-11 cursor-pointer touch-manipulation items-center justify-center border-0 bg-transparent p-0 text-gray-500 hover:text-gray-900 dark:text-slate-400 dark:hover:text-slate-100",
						onPress: onShowHowToPlay,
						children: helpIcon
					})
				}),
				onNewPuzzle && /* @__PURE__ */ jsx("div", {
					className: "-my-1.5 ml-auto",
					children: /* @__PURE__ */ jsx(PressButton, {
						className: `min-h-11 cursor-pointer touch-manipulation border-0 bg-transparent px-2 text-sm text-blue-600 underline select-none hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 pr-0 whitespace-nowrap`,
						onPress: onNewPuzzle,
						children: messages.newPuzzle
					})
				})
			]
		})
	});
}
/**
* The line under a puzzle of the form: what gives the same puzzle again. On a phone
* the seed has a line of its own. One tap or click selects it, to copy it.
*/
function MadeOf({ messages, choices, difficulty, seed }) {
	const [before, after] = messages.seedOf(seed).split(seed);
	return /* @__PURE__ */ jsxs("p", {
		className: "m-0 flex flex-wrap justify-center gap-x-2 text-center text-xs leading-5 text-gray-600 dark:text-slate-400",
		children: [/* @__PURE__ */ jsx("span", { children: messages.madeOf(choices, difficulty) }), /* @__PURE__ */ jsxs("span", {
			className: "max-sm:basis-full sm:before:mr-2 sm:before:content-['·']",
			children: [
				before,
				/* @__PURE__ */ jsx("span", {
					className: "tabular-nums select-all",
					children: seed
				}),
				after
			]
		})]
	});
}
/** As wide as the box around it, whatever the length of the text. */
var panelClass = "mx-auto my-2 w-0 min-w-[min(100%,28rem)] scroll-my-2 rounded-md border border-amber-500 bg-amber-50 text-gray-900 dark:border-amber-600 dark:bg-slate-800 dark:text-slate-100";
var plainButton = "flex size-10 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-md text-gray-600 select-none hover:bg-amber-100 dark:text-slate-300 dark:hover:bg-slate-700";
var primaryButton = "h-10 shrink-0 cursor-pointer touch-manipulation rounded-md border border-amber-700 bg-amber-700 px-3 text-sm font-semibold whitespace-nowrap text-white select-none hover:bg-amber-800 dark:border-amber-500 dark:bg-amber-500 dark:text-slate-900 dark:hover:bg-amber-400";
/**
* A hint in words, for the place right after the board that it speaks of, which
* stays in view with it where the window has the room. It comes in parts, so that a
* player who only wants to know where to look can close it before it gives more
* away: first the technique and the place, and in the last part what follows and
* the button that does it on the board.
*
* The buttons are beside the name, over the text, and so stay where they are when
* the text gets longer.
*
* It takes the focus when it opens, and gives it back when it closes. Without a hint
* there is only the live region, in which a screen reader hears the first part, too.
*/
function HintPanel({ messages, hint, onPart, onClose, player }) {
	const panelRef = useRef(null);
	const open = hint !== null;
	const part = hint?.part;
	useLayoutEffect(() => {
		const panel = panelRef.current;
		if (!open || !panel) return;
		show(panel.previousElementSibling);
		show(panel);
	}, [open, part]);
	return /* @__PURE__ */ jsxs("section", {
		ref: panelRef,
		"data-slot": "hint",
		"aria-label": open ? messages.hint : void 0,
		className: open ? panelClass : "sr-only",
		onKeyDown: (event) => {
			ignoreHeldKey(event);
			if (event.key !== "Escape" || event.defaultPrevented) return;
			event.preventDefault();
			onClose();
		},
		children: [hint && /* @__PURE__ */ jsx(Head, {
			messages,
			hint,
			onPart,
			onClose,
			player
		}), /* @__PURE__ */ jsx("div", {
			"aria-live": "polite",
			"aria-atomic": "true",
			className: "space-y-1.5 px-3 pb-2.5 text-sm leading-snug",
			children: hint && /* @__PURE__ */ jsxs(Fragment, { children: [
				/* @__PURE__ */ jsx("p", {
					className: "sr-only",
					children: hint.name
				}),
				hint.parts > 1 && /* @__PURE__ */ jsx("p", {
					className: "sr-only",
					children: messages.hintPart(hint.part + 1, hint.parts)
				}),
				hint.text
			] }, part)
		})]
	});
}
function Head({ messages, hint: { name, part, parts, action, about }, onPart, onClose, player }) {
	const headRef = useRef(null);
	const leadingRef = useRef(null);
	useLayoutEffect(() => {
		const head = headRef.current;
		if (!head) return;
		const before = focusedNear(head);
		const nowhere = before === null || before === head.ownerDocument.body;
		if (nowhere || player.current?.contains(before)) leadingRef.current?.focus({ preventScroll: true });
		return () => {
			const focused = focusedNear(head);
			if (nowhere || !head.contains(focused)) return;
			const preventScroll = !focused?.matches(":focus-visible");
			before.focus({ preventScroll });
		};
	}, [player]);
	const last = part === parts - 1;
	const leading = last ? "action" : "next";
	/** Which of the two the presses are for by now. */
	const [settled, setSettled] = useState(null);
	useEffect(() => {
		if (settled === leading) return;
		const timer = setTimeout(() => setSettled(leading), 400);
		return () => clearTimeout(timer);
	}, [settled, leading]);
	const opening = settled === null;
	return /* @__PURE__ */ jsxs("div", {
		ref: headRef,
		"data-settling": settled === leading ? void 0 : "",
		className: "flex flex-wrap items-center gap-x-1 pt-1 pr-1 pl-3",
		children: [/* @__PURE__ */ jsx("h2", {
			className: "m-0 flex min-h-8 min-w-0 flex-[1_1_5rem] items-center text-sm leading-tight font-bold wrap-anywhere text-amber-900 dark:text-amber-200",
			children: about ? /* @__PURE__ */ jsxs(PressButton, {
				className: "flex min-h-10 cursor-pointer touch-manipulation items-center gap-1.5 text-left hover:underline",
				"aria-label": about.label,
				onPress: () => {
					if (!opening) about.onPress();
				},
				children: [/* @__PURE__ */ jsx("span", {
					className: "min-w-0",
					children: name
				}), /* @__PURE__ */ jsxs(Icon, {
					size: "size-4.5 shrink-0",
					children: [
						/* @__PURE__ */ jsx("circle", {
							cx: "12",
							cy: "12",
							r: "10"
						}),
						/* @__PURE__ */ jsx("path", { d: "M9.1 9a3 3 0 0 1 5.8 1c0 2-2.9 2.6-2.9 4" }),
						/* @__PURE__ */ jsx("path", { d: "M12 17.5h.01" })
					]
				})]
			}) : name
		}), /* @__PURE__ */ jsxs("div", {
			className: "ml-auto flex items-center gap-1",
			children: [
				parts > 1 && /* @__PURE__ */ jsxs("span", {
					"aria-hidden": "true",
					className: "shrink-0 pr-1 text-xs text-gray-600 tabular-nums dark:text-slate-400",
					children: [
						part + 1,
						"/",
						parts
					]
				}),
				part > 0 && /* @__PURE__ */ jsx(PressButton, {
					className: plainButton,
					"aria-label": messages.hintBack,
					onPress: () => {
						if (part === 1) leadingRef.current?.focus({ preventScroll: true });
						onPart(part - 1);
					},
					children: /* @__PURE__ */ jsx(Icon, { children: /* @__PURE__ */ jsx("path", { d: "m15 18-6-6 6-6" }) })
				}),
				/* @__PURE__ */ jsx(PressButton, {
					ref: leadingRef,
					className: primaryButton,
					onPress: () => {
						if (settled !== leading) return;
						if (last) action.onPress();
						else onPart(part + 1);
					},
					children: last ? action.label : messages.hintNext
				}),
				/* @__PURE__ */ jsx(PressButton, {
					className: plainButton,
					"aria-label": messages.hintClose,
					onPress: () => {
						if (!opening) onClose();
					},
					children: /* @__PURE__ */ jsxs(Icon, { children: [/* @__PURE__ */ jsx("path", { d: "M18 6 6 18" }), /* @__PURE__ */ jsx("path", { d: "m6 6 12 12" })] })
				})
			]
		})]
	});
}
// players/shared/Solved.tsx
/**
* That the board is solved, for the line right under the buttons. The rest of the
* celebration is up to the board and the page.
*/
function Solved({ messages }) {
	return /* @__PURE__ */ jsx("span", {
		className: "text-base/5",
		children: /* @__PURE__ */ jsx(Good, { children: messages.solved })
	});
}
/**
* The way on from a solved puzzle, as large as the buttons of `Controls`, for the
* place beside `Solved`. One that is busy says so with its label and takes no
* press. It is not disabled, which would take the focus from it.
*/
function NextPuzzleButton({ label, onPress, busy }) {
	return /* @__PURE__ */ jsxs("button", {
		type: "button",
		className: `${controlButton} min-w-24 border-blue-700 bg-blue-700 px-2 font-semibold text-white not-aria-disabled:hover:bg-blue-800 aria-disabled:cursor-progress aria-disabled:opacity-60 dark:border-blue-500 dark:bg-blue-600 dark:not-aria-disabled:hover:bg-blue-700`,
		onKeyDown: ignoreHeldKey,
		"aria-busy": busy || void 0,
		"aria-disabled": busy || void 0,
		...pressHandlers((_button, count) => {
			if (!busy && count !== 2) onPress();
		}),
		children: [/* @__PURE__ */ jsx("span", {
			className: busy ? busyIcon : void 0,
			children: /* @__PURE__ */ jsxs(Icon, { children: [/* @__PURE__ */ jsx("path", { d: "M5 12h14" }), /* @__PURE__ */ jsx("path", { d: "m13 6 6 6-6 6" })] })
		}), label]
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
	used: (times) => `Used ${times} ${times === 1 ? "time" : "times"}`,
	checkNone: "No mistakes so far.",
	checkSome: (mistakes) => mistakes === 1 ? "There is 1 mistake." : `There are ${mistakes} mistakes.`,
	solved: "Solved!",
	nextPuzzle: "Next puzzle",
	hintNext: "Next",
	hintApply: "Apply",
	hintBack: "Back",
	hintClose: "Close the hint",
	hintPart: (part, parts) => `Step ${part} of ${parts}`,
	sentenceGap: " "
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
/** The texts over and under a board in English. */
var frameMessages = {
	newPuzzle: "New puzzle",
	difficultyLabel: (name) => `Difficulty: ${name}`,
	madeOf: (choices, difficulty) => [...choices, difficulty ?? "Any difficulty"].join(" · "),
	seedOf: (seed) => `Seed: ${seed}`
};
/** The difficulties in English. */
var difficultyNames = {
	easy: "Easy",
	medium: "Medium",
	hard: "Hard",
	expert: "Expert",
	master: "Master"
};
/** The texts of the form in English. */
var formMessages = {
	title: "New puzzle",
	recommended: "Recommended",
	tiers: {
		beginner: "Beginner",
		intermediate: "Intermediate",
		advanced: "Advanced"
	},
	ownChoice: "Choose size and difficulty",
	size: "Size",
	sizeName: (n) => `${n}×${n}`,
	difficulty: "Difficulty",
	anyDifficulty: "Any",
	seed: "Seed",
	seedRandom: "random",
	seedHelp: "Optional. The same seed and settings give the same puzzle, though an update may change it.",
	seedInvalid: "A seed is a whole number from 0 to 18446744073709551615.",
	generate: "Generate",
	generating: "Generating…",
	preparing: "Preparing the puzzle…",
	notFound: (difficulty, seed) => seed === null ? `No ${difficulty.toLowerCase()} puzzle came up. Try again, or choose another difficulty.` : `No ${difficulty.toLowerCase()} puzzle came up for seed ${seed}. Try another seed or another difficulty.`,
	failed: "The puzzle could not be generated. Try again, or reload the page."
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
// players/shared/GenerateForm.tsx
var COLUMNS = {
	2: "grid-cols-2",
	3: "grid-cols-3",
	5: "grid-cols-5"
};
var label = "mb-1.5 block p-0 text-sm font-semibold text-gray-600 dark:text-slate-300";
/**
* One choice of the form, with all its options in sight: radio buttons that look
* like buttons. They stand in columns, so that the same size is at the same place
* for every puzzle, however long the labels are in a language.
*/
function Choice({ legend, options, value, onChange, columns = 3 }) {
	const name = useId();
	return /* @__PURE__ */ jsxs("fieldset", {
		className: "m-0 min-w-0 border-0 p-0",
		children: [/* @__PURE__ */ jsx("legend", {
			className: label,
			children: legend
		}), /* @__PURE__ */ jsx("div", {
			className: `grid gap-1.5 ${COLUMNS[columns]}`,
			children: options.map((option) => /* @__PURE__ */ jsxs("label", {
				title: option.picture === void 0 ? void 0 : option.label,
				className: "relative flex min-h-11 items-center justify-center rounded-md border border-gray-400 bg-white px-0.5 text-center text-sm font-medium text-gray-700 has-checked:border-blue-600 has-checked:bg-blue-50 has-checked:font-bold has-checked:text-blue-800 has-checked:ring-1 has-checked:ring-blue-600 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-600 not-has-checked:hover:bg-gray-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:has-checked:border-blue-400 dark:has-checked:bg-blue-950 dark:has-checked:text-blue-100 dark:has-checked:ring-blue-400 dark:has-focus-visible:outline-blue-400 dark:not-has-checked:hover:bg-slate-700",
				children: [/* @__PURE__ */ jsx("input", {
					type: "radio",
					name,
					checked: option.value === value,
					onChange: () => onChange(option.value),
					className: "absolute -top-px -left-px m-0 size-[calc(100%+2px)] cursor-pointer touch-manipulation opacity-0"
				}), option.picture === void 0 ? option.detail === void 0 ? option.label : /* @__PURE__ */ jsxs("span", {
					className: "min-w-0 py-1.5 wrap-anywhere",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "font-bold @max-[19rem]:text-xs @max-[17rem]:text-[0.6875rem]",
							children: option.label
						}),
						" ",
						/* @__PURE__ */ jsx("span", {
							className: "block text-xs font-normal @max-[17rem]:text-[0.6875rem]",
							children: option.detail
						})
					]
				}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
					className: "sr-only",
					children: option.label
				}), option.picture] })]
			}, option.value))
		})]
	});
}
/**
* The first choice of every form: a puzzle that the genre recommends, with its size
* and its difficulty in one. The choice of everything by itself is behind a button
* under it. It is open from the start where something else is picked, and says what
* that is while it is closed, so that the form always shows what it asks for.
*/
function PresetChoice({ messages: { form, madeOf }, names, presets, value, onChange, picked, children }) {
	const [open, setOpen] = useState(value === void 0);
	if (presets.length === 0) return children;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("div", {
		className: "@container -mb-2",
		children: [/* @__PURE__ */ jsx(Choice, {
			legend: form.recommended,
			options: presets.map(({ tier, size, difficulty }, index) => ({
				value: index,
				label: form.tiers[tier],
				detail: madeOf([form.sizeName(size)], names[difficulty])
			})),
			value: presets.findIndex((preset) => preset === value),
			onChange: (index) => onChange(presets[index])
		}), /* @__PURE__ */ jsxs("button", {
			type: "button",
			"aria-expanded": open,
			className: "block w-full cursor-pointer touch-manipulation border-0 bg-transparent px-2 py-3 text-center text-sm font-semibold text-blue-600 select-none hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300",
			onClick: () => setOpen(!open),
			children: [/* @__PURE__ */ jsxs("span", {
				className: "flex items-center justify-center gap-1",
				children: [form.ownChoice, /* @__PURE__ */ jsx(Icon, {
					size: "size-4",
					children: /* @__PURE__ */ jsx("path", { d: open ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6" })
				})]
			}), !open && value === void 0 && /* @__PURE__ */ jsx("span", {
				className: "block font-normal text-gray-900 dark:text-slate-100",
				children: madeOf(...picked)
			})]
		})]
	}), open && children] });
}
/** The choice of a board size, which is the first one of those that `PresetChoice` opens. */
function SizeChoice({ messages: { form }, sizes, value, onChange }) {
	return /* @__PURE__ */ jsx(Choice, {
		legend: form.size,
		options: sizes.map((n) => ({
			value: n,
			label: form.sizeName(n)
		})),
		value,
		onChange,
		columns: 5
	});
}
/** The choice of a difficulty, which is the last one of them. `null` is any. */
function DifficultyChoice({ messages: { form }, names, difficulties, value, onChange }) {
	return /* @__PURE__ */ jsx(Choice, {
		legend: form.difficulty,
		options: [{
			value: null,
			label: form.anyDifficulty
		}, ...difficulties.map((difficulty) => ({
			value: difficulty,
			label: names[difficulty]
		}))],
		value,
		onChange
	});
}
/**
* The form that asks for a new puzzle, which looks and works the same for every
* genre.
*
* It stays usable while the engine works: a change to it gives up the request,
* which is for a puzzle that nobody asks for any more. What goes wrong takes the
* place of the text under the seed, so that the button stays where it is.
*/
function GenerateForm({ messages: { form, howToPlay, cancel }, generator: { request, slow, stop }, problem, onGenerate, ready, onShowHowToPlay, children }) {
	const id = useId();
	const [seed, setSeed] = useState("");
	const [seedInvalid, setSeedInvalid] = useState(false);
	const seedRef = useRef(null);
	/** Which button was pressed last. */
	const [pressed, setPressed] = useState("generate");
	const busy = request !== null;
	const wrong = seedInvalid ? form.seedInvalid : problem;
	const submit = (button) => {
		if (busy) return;
		setPressed(button);
		const asked = seed.trim() === "" ? null : parseSeed(seed);
		if (asked === null && seed.trim() !== "") {
			setSeedInvalid(true);
			seedRef.current?.focus();
		} else if (ready && button === "play" && asked === null) ready.onPlay();
		else onGenerate(asked);
	};
	/** What a button has while the request that it made goes on. */
	const waiting = (button) => busy && pressed === button && {
		slow,
		label: form.generating
	};
	return /* @__PURE__ */ jsxs("form", {
		"aria-labelledby": `${id}-title`,
		noValidate: true,
		onSubmit: (event) => event.preventDefault(),
		onChange: stop,
		className: "mx-auto grid w-full max-w-md gap-4 rounded-xl border border-gray-300 bg-white p-4 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "-my-2 -mr-2 flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ jsx("h2", {
					id: `${id}-title`,
					className: "m-0 text-lg font-bold",
					children: form.title
				}), /* @__PURE__ */ jsx(PressButton, {
					className: linkButton,
					onPress: onShowHowToPlay,
					children: howToPlay
				})]
			}),
			children,
			/* @__PURE__ */ jsxs("div", { children: [
				/* @__PURE__ */ jsx("label", {
					htmlFor: `${id}-seed`,
					className: label,
					children: form.seed
				}),
				/* @__PURE__ */ jsx("input", {
					ref: seedRef,
					id: `${id}-seed`,
					type: "text",
					inputMode: "numeric",
					autoComplete: "off",
					spellCheck: false,
					placeholder: form.seedRandom,
					value: seed,
					"aria-invalid": seedInvalid || void 0,
					"aria-describedby": `${id}-note`,
					onChange: (event) => {
						setSeed(event.target.value);
						setSeedInvalid(false);
					},
					onKeyDown: (event) => {
						if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
						event.preventDefault();
						submit(ready ? "play" : "generate");
					},
					className: "m-0 block min-h-11 w-full appearance-none rounded-md border border-gray-400 bg-white px-3 text-base text-gray-900 tabular-nums placeholder:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 aria-invalid:border-red-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus-visible:outline-blue-400 dark:aria-invalid:border-red-400"
				}),
				/* @__PURE__ */ jsx("div", {
					id: `${id}-note`,
					className: "mt-1.5 min-h-9 text-xs leading-4.5",
					children: wrong === null ? /* @__PURE__ */ jsx("p", {
						className: "m-0 text-gray-600 dark:text-slate-400",
						children: form.seedHelp
					}) : /* @__PURE__ */ jsx("p", {
						role: "alert",
						className: "m-0 font-semibold text-red-700 dark:text-red-400",
						children: wrong
					}, wrong)
				})
			] }),
			/* @__PURE__ */ jsxs("div", {
				className: "grid gap-2",
				children: [
					ready && /* @__PURE__ */ jsx(SubmitButton, {
						label: ready.label,
						first: true,
						busy,
						waiting: waiting("play"),
						cancel,
						onCancel: stop,
						onPress: () => submit("play")
					}),
					/* @__PURE__ */ jsx(SubmitButton, {
						label: form.generate,
						first: !ready,
						busy,
						waiting: waiting("generate"),
						cancel,
						onCancel: stop,
						onPress: () => submit("generate")
					}),
					ready && /* @__PURE__ */ jsx("p", {
						className: "m-0 text-xs leading-4.5 text-gray-600 dark:text-slate-400",
						children: ready.note
					}),
					/* @__PURE__ */ jsx("p", {
						role: "status",
						className: "sr-only",
						children: slow && form.generating
					})
				]
			})
		]
	});
}
/** A button that asks for a puzzle, and beside it the way out while that takes long. */
function SubmitButton({ label, first, busy, waiting, cancel, onCancel, onPress }) {
	const ref = useRef(null);
	return /* @__PURE__ */ jsxs("div", {
		className: "flex gap-2",
		children: [/* @__PURE__ */ jsx(PressButton, {
			ref,
			"aria-disabled": busy || void 0,
			"aria-busy": waiting !== false || void 0,
			className: "min-h-12 flex-1 cursor-pointer touch-manipulation rounded-md border px-4 text-base font-semibold select-none aria-disabled:cursor-progress aria-disabled:opacity-60 " + (first ? "border-transparent bg-blue-600 text-white not-aria-disabled:hover:bg-blue-700" : "border-gray-400 bg-white text-gray-900 not-aria-disabled:hover:bg-gray-200 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:not-aria-disabled:hover:bg-slate-700"),
			onPress,
			children: waiting ? waiting.label : label
		}), waiting && waiting.slow && /* @__PURE__ */ jsx(PressButton, {
			className: "min-h-11 cursor-pointer touch-manipulation rounded-md border px-4 text-sm font-medium select-none border-gray-400 bg-white text-gray-900 hover:bg-gray-200 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700",
			onPress: () => {
				onCancel();
				ref.current?.focus({ preventScroll: true });
			},
			children: cancel
		})]
	});
}
/**
* Stands in the place of the form, for example while the puzzle that a link names
* is in the making. An `alert` is something that went wrong.
*/
function Notice({ children, alert = false, button }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "my-12 grid justify-items-center gap-3 text-center text-gray-600 dark:text-slate-400",
		children: [/* @__PURE__ */ jsx("p", {
			role: alert ? "alert" : "status",
			className: "m-0",
			children
		}), /* @__PURE__ */ jsx("div", {
			className: "min-h-11",
			children: button && /* @__PURE__ */ jsx(PressButton, {
				className: "min-h-11 cursor-pointer touch-manipulation rounded-md border px-4 text-sm font-medium select-none border-gray-400 bg-white text-gray-900 hover:bg-gray-200 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700",
				onPress: button.onPress,
				children: button.label
			})
		})]
	});
}
// players/shared/use-generator.ts
/**
* How long a puzzle is in the making before there is a way out of it, in ms. Most
* come sooner, and a button that comes up for a moment would only be in the way.
*/
var SLOW_MS = 1e3;
/**
* Asks an engine for one puzzle at a time.
*
* A request ends with `onGenerated`, or with `failed`. An engine that throws
* fails like one that rejects. Once the request is given up, or the component is
* gone, the engine is told with the signal, and an answer that comes all the same
* is dropped.
*/
function useGenerator({ first, ...props }) {
	const [job, setJob] = useState(() => first == null ? null : { request: first });
	const [slow, setSlow] = useState(null);
	const [failed, setFailed] = useState(null);
	const latest = useRef(props);
	useEffect(() => {
		latest.current = props;
	});
	useEffect(() => {
		if (!job) return;
		const { request } = job;
		const controller = new AbortController();
		const { signal } = controller;
		let ended = false;
		const timer = setTimeout(() => {
			setSlow(job);
			latest.current.onSlow?.();
		}, SLOW_MS);
		const end = () => {
			ended = true;
			setJob(null);
		};
		const run = async () => {
			await null;
			if (signal.aborted) return;
			let result;
			try {
				result = await latest.current.generate(request, signal);
			} catch (error) {
				if (signal.aborted) return;
				end();
				setFailed({
					request,
					error
				});
				latest.current.onFailed?.();
				return;
			}
			if (signal.aborted) return;
			end();
			latest.current.onGenerated(result, request);
		};
		run();
		return () => {
			clearTimeout(timer);
			if (!ended) controller.abort();
		};
	}, [job]);
	return {
		request: job && job.request,
		slow: job !== null && slow === job,
		failed,
		start: (request) => {
			setFailed(null);
			setJob({ request });
		},
		stop: () => {
			setFailed(null);
			setJob(null);
		}
	};
}
// players/shared/use-view-focus.ts
/**
* Takes the focus along when an app puts a puzzle in the place of the form, and back:
* what had it goes away, and the keys of a player work only while it is in there. A
* dialog of the app keeps it until it is closed, and so does what is outside of the app.
*
* Returns what to call before the view changes. A ring shows where the focus went only
* after a key: to a finger or the mouse, or before anybody has pressed anything, it would
* mean nothing.
*/
function useViewFocus(appRef, view, hasDialog) {
	const dueRef = useRef(false);
	const usesKeysRef = useRef(false);
	useEffect(() => {
		const page = appRef.current?.ownerDocument;
		const note = ({ type }) => {
			usesKeysRef.current = type === "keydown";
		};
		page?.addEventListener("keydown", note, true);
		page?.addEventListener("pointerdown", note, true);
		return () => {
			page?.removeEventListener("keydown", note, true);
			page?.removeEventListener("pointerdown", note, true);
		};
	}, [appRef]);
	useEffect(() => {
		const app = appRef.current;
		if (!app || !dueRef.current || hasDialog) return;
		dueRef.current = false;
		const focused = focusedNear(app);
		if (focused && focused !== document.body && !app.contains(focused)) return;
		if (focusPlayer(app, !usesKeysRef.current)) return;
		((usesKeysRef.current ? app.querySelector("form input:checked") : null) ?? app).focus({ preventScroll: true });
	}, [
		appRef,
		view,
		hasDialog
	]);
	return useCallback(() => {
		dueRef.current = true;
	}, []);
}
// players/shared/difficulty.ts
/** How hard a puzzle can be, from the easiest on. They are the same for every genre. */
var DIFFICULTIES = [
	"easy",
	"medium",
	"hard",
	"expert",
	"master"
];
/**
* The difficulty that a text names, from a URL or a stored setting, in any case;
* `undefined` if it is missing or names none.
*/
function normalizeDifficultyParam(raw) {
	const lower = raw?.toLowerCase();
	return DIFFICULTIES.find((difficulty) => difficulty === lower);
}
export { tapHandlers as A, PressButton as C, show as D, focusedNear as E, CheckResult as M, Controls as O, MadeOf as S, HelpDialog as T, frameMessages as _, Choice as a, HintPanel as b, Notice as c, parseSeed as d, randomSeed as f, formMessages as g, difficultyNames as h, useGenerator as i, ignoreHeldKey as j, pressHandlers as k, PresetChoice as l, dialogMessages as m, normalizeDifficultyParam as n, DifficultyChoice as o, controlsMessages as p, useViewFocus as r, GenerateForm as s, DIFFICULTIES as t, SizeChoice as u, NextPuzzleButton as v, ConfirmDialog as w, Header as x, Solved as y };
