import { Fragment, createContext, memo, useContext, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// players/guchopa/app/options.ts
/** The size the form starts with where an engine offers it. */
var FAVOURITE_SIZE = 6;
/** The difficulties, easiest first. */
var TIERS = [
	"easy",
	"medium",
	"hard",
	"expert",
	"master"
];
/**
* The difficulty to settle on among those that a size and a style offer:
* the wanted one or else the hardest one below it, and the easiest one
* where none is below it or none is wanted. `null` wants any difficulty,
* and only then is the answer `null`.
*/
function settledDifficulty(offered, wanted) {
	if (wanted === null) return null;
	const tiers = TIERS.filter((tier) => offered.includes(tier));
	const level = wanted === void 0 ? 0 : TIERS.indexOf(wanted);
	return tiers.findLast((tier) => TIERS.indexOf(tier) <= level) ?? tiers[0] ?? null;
}
/**
* What an engine can be asked for: its games without the styles that list
* no difficulty, the sizes that are left without a style and the games that
* are left without a size.
*/
function offered(info) {
	return info.games.map((game) => ({
		rules: game.rules,
		sizes: game.sizes.map(({ size, styles }) => ({
			size,
			styles: styles.filter((style) => style.difficulties.length > 0)
		})).filter(({ styles }) => styles.length > 0)
	})).filter(({ sizes }) => sizes.length > 0);
}
/**
* The settings that an engine offers and that come closest to the wanted
* ones, with the choices next to them. A wanted game or style that is not
* offered gives way to the first one, a size to the nearest one, and a
* difficulty to the hardest one below it, or to the easiest one where the
* size and the style offer none below it.
*
* Where no difficulty is named, which is how the form starts, the easiest
* one is taken. Any difficulty is a wish of its own, `null`, and never takes
* the place of another one: a generator can choose a puzzle with more care
* when it knows that it is to be an easy one, and a puzzle of any difficulty
* that turns out to be easy has had no such care.
*
* Returns `null` when the engine offers nothing.
*/
function settle(info, wanted) {
	const games = offered(info);
	const game = games.find(({ rules }) => rules.hands === wanted.hands) ?? games[0];
	if (game === void 0) return null;
	const target = wanted.size ?? FAVOURITE_SIZE;
	const [size] = game.sizes.toSorted((a, b) => Math.abs(a.size - target) - Math.abs(b.size - target));
	if (size === void 0) return null;
	const style = size.styles.find((item) => item.style === (wanted.style ?? "mixed")) ?? size.styles[0];
	if (style === void 0) return null;
	const difficulty = settledDifficulty(style.difficulties, wanted.difficulty);
	return {
		settings: {
			hands: game.rules.hands,
			size: size.size,
			style: style.style,
			difficulty
		},
		options: {
			games: games.map(({ rules }) => rules.hands),
			sizes: game.sizes.map((item) => item.size),
			styles: size.styles.map((item) => item.style),
			difficulties: [...style.difficulties]
		}
	};
}
/** The settings that a request stands for: one without a difficulty asks for any. */
function settingsOf(request) {
	return {
		hands: request.rules.hands,
		size: request.size,
		style: request.style ?? "mixed",
		difficulty: request.difficulty ?? null
	};
}
/** The request for a puzzle with the given settings and seed. */
function requestFor(settings, seed) {
	return {
		rules: { hands: settings.hands },
		size: settings.size,
		seed,
		...settings.difficulty === null ? {} : { difficulty: settings.difficulty },
		style: settings.style
	};
}
/**
* The request that an engine offers and that comes closest to the given
* one. That is the request itself, the very object, when the engine offers
* its game, its size, its style and its difficulty. Otherwise it is the
* request for the settings that `settle` finds, with the same seed, so a
* request that names the seed of one puzzle leads to one puzzle again.
* Returns `null` when the engine offers nothing.
*/
function nearestRequest(info, request) {
	const wanted = settingsOf(request);
	const settled = settle(info, wanted);
	if (settled === null) return null;
	const { settings } = settled;
	return settings.hands === wanted.hands && settings.size === wanted.size && settings.style === wanted.style && settings.difficulty === wanted.difficulty ? request : requestFor(settings, request.seed);
}
// players/guchopa/engine/errors.ts
var CODES = [
	"invalid-request",
	"unsupported",
	"target-not-reached",
	"no-solution",
	"not-unique",
	"internal"
];
function isCode(value) {
	return typeof value === "string" && CODES.includes(value);
}
/** Builds the `Error` an `Engine` method rejects with. */
function createEngineError(code, message) {
	return Object.assign(new Error(message), { code });
}
/**
* Reads the error code from whatever an `Engine` method rejected with. A
* value without a known code counts as `"internal"`.
*/
function engineErrorCode(error) {
	if (typeof error === "object" && error !== null && "code" in error && isCode(error.code)) return error.code;
	return "internal";
}
/**
* Turns anything an engine may throw into the `Error` an `Engine` method
* rejects with: an `Error` with a known code is passed through, a plain
* `EngineError` object thrown by the WebAssembly functions is wrapped, and
* everything else becomes an `"internal"` failure.
*/
function toEngineError(thrown) {
	const code = engineErrorCode(thrown);
	if (thrown instanceof Error) return "code" in thrown && thrown.code === code ? thrown : createEngineError(code, thrown.message);
	if (typeof thrown === "object" && thrown !== null && "message" in thrown) {
		const { message } = thrown;
		if (typeof message === "string") return createEngineError(code, message);
	}
	return createEngineError(code, typeof thrown === "string" ? thrown : "unknown engine failure");
}
// players/guchopa/engine/seed.ts
/** The largest seed: 2^64 - 1. */
var MAX_SEED = "18446744073709551615";
/**
* Whether `value` is a seed in the form the engine expects: an unsigned
* 64-bit integer in decimal without sign, spaces or leading zeros.
*/
function isSeed(value) {
	if (!/^(0|[1-9][0-9]{0,19})$/.test(value)) return false;
	return value.length < 20 || value <= "18446744073709551615";
}
/**
* Reads a seed typed by a person: surrounding spaces and leading zeros are
* dropped. Returns the seed in the form the engine expects, or `null` when
* the text is not an unsigned 64-bit integer.
*/
function parseSeed(text) {
	const digits = text.trim();
	if (!/^[0-9]+$/.test(digits)) return null;
	const seed = digits.replace(/^0+(?=[0-9])/, "");
	return isSeed(seed) ? seed : null;
}
/**
* A fresh random seed from the platform's cryptographic random number
* generator. Engines can use this as their `randomSeed`.
*/
function randomSeed() {
	const [value = 0n] = crypto.getRandomValues(/* @__PURE__ */ new BigUint64Array(1));
	return value.toString();
}
// players/guchopa/messages.ts
var NEIGHBOURS = {
	left: "the cell on its left",
	right: "the cell on its right",
	above: "the cell above",
	below: "the cell below"
};
var RELATIONS = {
	same: "same as",
	differ: "different from",
	wins: "beats",
	loses: "loses to"
};
function counted(count, one, many) {
	return `${count} ${count === 1 ? one : many}`;
}
/** "a", "a and b" or "a, b and c". */
function listed(items) {
	if (items.length <= 1) return items.join("");
	return `${items.slice(0, -1).join(", ")} and ${String(items.at(-1))}`;
}
/**
* The same with a comma before the last item, for items that have an "and"
* in them already: "in rows 1 and 2, and in rows 4 and 5".
*/
function listedApart(items) {
	if (items.length <= 1) return items.join("");
	return `${items.slice(0, -1).join(", ")}, and ${String(items.at(-1))}`;
}
/** "a", "a or b" or "a, b or c". */
function alternatives(items) {
	if (items.length <= 1) return items.join("");
	return `${items.slice(0, -1).join(", ")} or ${String(items.at(-1))}`;
}
function capitalised(text) {
	return text.charAt(0).toUpperCase() + text.slice(1);
}
function lineNoun(line) {
	return "row" in line ? "row" : "column";
}
function lineName(line) {
	return "row" in line ? `row ${line.row + 1}` : `column ${line.col + 1}`;
}
function cellName(cell) {
	return `the cell in row ${cell.row + 1}, column ${cell.col + 1}`;
}
/** The numbers that tell the cells of a line apart, counted from one. */
function numbersIn(line, cells) {
	return cells.map((cell) => ("row" in line ? cell.col : cell.row) + 1);
}
/** Cells of a line by what tells them apart: "column 4", "columns 4 and 5" or "rows 1, 2 and 6". */
function placesIn(line, cells) {
	return `${"row" in line ? "column" : "row"}${cells.length === 1 ? "" : "s"} ${listed(numbersIn(line, cells))}`;
}
/** Neighbouring cells of a line from the first to the last: "columns 3 to 5". */
function spanIn(line, cells) {
	const numbers = numbersIn(line, cells);
	return `${"row" in line ? "columns" : "rows"} ${numbers[0] ?? 0} to ${numbers.at(-1) ?? 0}`;
}
/** "the cell in column 4" or "the cells in columns 4 and 5". */
function cellsIn(line, cells) {
	return `the cell${cells.length === 1 ? "" : "s"} in ${placesIn(line, cells)}`;
}
/** The board before the `steps` moves of a what-if that filled `cells`, as a move after them calls it. */
function boardBefore(cells, steps) {
	return `the same board as the ${steps === 1 ? "step" : "steps"} that filled ` + (cells.length === 1 ? "it" : "them");
}
/** A sign and the word after it stay on one line, hence the no-break spaces around here. */
var SIGNS = {
	same: "=",
	differ: "×"
};
/** A sign with the article that its name takes: "an equals sign", "a cross". */
var A_SIGN = {
	same: `an ${SIGNS.same}\u00a0sign`,
	differ: `a ${SIGNS.differ}\u00a0sign`
};
var SIGN_MEANINGS = {
	same: "they hold the same hand",
	differ: "they hold different hands"
};
/** "2 more cells". */
function moreCells(count) {
	return `${count} more ${count === 1 ? "cell" : "cells"}`;
}
/** Cells anywhere on the board: "row 1, column 2 and row 3, column 4". */
function cellsAnywhere(cells) {
	const places = listedApart(cells.map(place));
	return `the ${cells.length === 1 ? "cell" : "cells"} in ${places}`;
}
/** A cell by its row and column alone, for a sentence that names several. */
function place({ row, col }) {
	return `row ${row + 1}, column ${col + 1}`;
}
/** What a neighbour across a sign would have to be, without the end of the sentence. */
function across({ side, relation, hand }) {
	const neighbour = NEIGHBOURS[side];
	switch (relation) {
		case "same": return `${neighbour} would be ${hand} as well (=\u00a0sign)`;
		case "beats": return `${neighbour} would have to beat it and be ${hand}`;
		case "loses": return `${neighbour} would have to lose to it and be ${hand}`;
	}
}
/** The same as a clause in a list of them, which names the cell by its row and column. */
function followed({ cell, relation, before, hand }) {
	switch (relation) {
		case "same": return `${place(cell)} would be ${hand} as well (=\u00a0sign),`;
		case "beats": return `${place(cell)} would be ${hand}, to beat ${before},`;
		case "loses": return `${place(cell)} would be ${hand}, to lose to ${before},`;
	}
}
/**
* Why a cell cannot hold a hand, as a clause that begins in lower case. The
* cell is the one that the sentence is about, or, `along` the signs, the one
* that they have led to: then the names have to do without it. `it` tells
* whether the word can only mean the hand, and not a cell.
*/
function barred(bar, along, it = !along) {
	const beside = ({ cell, side }) => along ? place(cell) : NEIGHBOURS[side];
	switch (bar.kind) {
		case "noted": return `${it ? "it" : bar.hand} has been struck out there before`;
		case "quota": return `${lineName(bar.line)} already holds ${bar.hand} in ${counted(bar.count, "cell", "cells")}, as many as a ${lineNoun(bar.line)} may hold`;
		case "triple": return `with ${cellsIn(bar.line, bar.cells)} of ${lineName(bar.line)} that would be ${bar.hand} three times in a row`;
		case "differ": return `${beside(bar.neighbour)} holds ${bar.hand}, and the ${SIGNS.differ}\u00a0sign between them wants different hands`;
		case "pair-quota": return `${beside(bar.neighbour)} would be ${bar.hand} as well (=\u00a0sign), and ${lineName(bar.line)} has room for only one more ${bar.hand}`;
		case "pair-capped": return `${beside(bar.neighbour)} would be ${bar.hand} as well (=\u00a0sign), and with ${cellsIn(bar.line, [bar.cap])} of ${lineName(bar.line)} that would be three in a row`;
	}
}
/**
* What a frame rules out: "Not rock", "Not in column 3" or "The cell in
* column 3 cannot be rock". The last one names the cell and not the column,
* which can hold the hand all the same, and often does: that is why it is out.
*/
function ruledOutTitle({ about, cells, hand }) {
	switch (about.kind) {
		case "cell": return `Not ${hand}`;
		case "place": return `Not in ${placesIn(about.line, cells)}`;
		case "both": return `${capitalised(cellsIn(about.line, cells))} cannot be ${hand}`;
	}
}
/** Leads from what is ruled out to what would follow without that: the hand is tried in the cell. */
function supposed({ about, hand }) {
	return about.kind === "place" ? `if that cell were ${hand}` : "if it were";
}
/** Neighbouring cells of a line: "row 2", "rows 2 and 3" or "rows 2 to 5". */
function groupPlaces(line, cells) {
	return cells.length < 3 ? placesIn(line, cells) : spanIn(line, cells);
}
/**
* The hands of each way in the order of its cells: "rock-paper-scissors in
* rows 3 to 5" or "paper or scissors in row 2".
*/
function wayNames({ line, cells, ways }) {
	return `${alternatives(ways.map((hands) => hands.join("-")))} in ${groupPlaces(line, cells)}`;
}
function wayName({ hands, ...group }) {
	return wayNames({
		...group,
		ways: [hands]
	});
}
var hints = {
	panel: "Hint",
	back: "Back",
	next: "Next",
	apply: "Apply",
	close: "Close",
	progress: (current, total) => `Step ${current} of ${total}`,
	technique: {
		pair: {
			name: "Pair",
			description: "Two equal hands side by side cannot get a third one next to them."
		},
		sandwich: {
			name: "Sandwich",
			description: "An empty cell between two equal hands cannot hold a third one."
		},
		sign: {
			name: "Sign",
			description: "A sign next to a filled cell decides its neighbour."
		},
		"quota-full": {
			name: "Full count",
			description: "A line that holds all it may of one hand takes the other hand everywhere else."
		},
		"equal-pair-capped": {
			name: "Blocked =\xA0pair",
			description: "An empty =\xA0pair next to a hand cannot hold that hand twice."
		},
		"equal-pair-quota": {
			name: "No room for an =\xA0pair",
			description: "An empty =\xA0pair needs room for the same hand twice."
		},
		"cross-pair-count": {
			name: "Counting ×\xA0pairs",
			description: "An empty ×\xA0pair holds each hand exactly once."
		},
		"last-one": {
			name: "Last one",
			description: "When a line needs one more of a hand, try every empty cell for it."
		},
		"last-pair": {
			name: "Last two",
			description: "When a line needs two more of a hand, try both in an empty =\xA0pair."
		},
		"group-count": {
			name: "Counting groups",
			description: "Some groups of empty cells need a hand at least once each. When they use up all that the line may still take, its other cells get none."
		},
		"balanced-block": {
			name: "Balanced block",
			description: "An empty =\xA0pair with an empty cell on each side holds each hand exactly twice."
		},
		"line-enumeration": {
			name: "All completions",
			description: "When a line can be completed in a few ways only, look for what they share."
		},
		"last-hand": {
			name: "Last hand",
			description: "When two hands are ruled out in a cell, it takes the third one."
		},
		"last-place": {
			name: "Last places",
			description: "When a line has only as many cells left for a hand as it needs, they all take it."
		},
		"linked-last-hand": {
			name: "Last hand through a sign",
			description: "A hand can be ruled out in a cell because its neighbour behind a sign could not answer it."
		},
		"linked-last-place": {
			name: "Last places through a sign",
			description: "A cell is no place for a hand when its neighbour behind a sign could not answer it."
		},
		"chained-last-hand": {
			name: "Last hand along a chain of signs",
			description: "A hand can be ruled out in a cell by what it forces along several signs."
		},
		"chained-last-place": {
			name: "Last places along a chain of signs",
			description: "A cell is no place for a hand when that goes wrong further along the signs."
		},
		"line-count": {
			name: "Counting ways",
			description: "Signs join empty cells into groups. Count what every group brings of one hand, and see which ways to fill it do not add up."
		},
		"hand-fit": {
			name: "Fitting one hand",
			description: "When one hand fits into a line in a few ways only, look for what they share."
		},
		"line-fit": {
			name: "Fitting a whole line",
			description: "When a line can be completed in a few ways only, look for what they share."
		},
		"what-if-short": {
			name: "What if?",
			description: "Assume a hand in a cell and follow what it forces."
		},
		"what-if-long": {
			name: "What if? Long chain",
			description: "Assume a hand in a cell and follow what it forces, step by step."
		}
	},
	lookAtLine: (line) => `Look at ${lineName(line)}.`,
	lookAtCell: (cell) => `Look at ${cellName(cell)}.`,
	conclusion: ({ line, placements }) => {
		return `So ${placements.map(({ hand, cells }) => `${cellsIn(line, cells)} must be ${hand}`).join(", and ")}.`;
	},
	pair: ({ line, cells, hand }) => `In ${lineName(line)}, ${cellsIn(line, cells)} both hold ${hand}. A third ${hand} next to them would make three in a row.`,
	sandwich: ({ line, middle, hand }) => `In ${lineName(line)}, the empty cell in ${placesIn(line, [middle])} lies between two cells that hold ${hand}. A third ${hand} there would make three in a row.`,
	sign: ({ line, sign, cells, from, hand }) => `In ${lineName(line)}, ${A_SIGN[sign]} joins ${cellsIn(line, cells)}: ${SIGN_MEANINGS[sign]}. ${capitalised(cellsIn(line, [from]))} holds ${hand}.`,
	quotaFull: ({ line, hand, count }) => `${capitalised(lineName(line))} already holds ${hand} in ${count} cells, as many as a ${lineNoun(line)} may hold.`,
	equalPairCapped: ({ line, pair, cap, hand }) => `In ${lineName(line)}, an =\u00a0sign joins the empty cells in ${placesIn(line, pair)}: ${SIGN_MEANINGS.same}. Next to them, ${cellsIn(line, [cap])} holds ${hand}, so ${hand} in both would make three in a row.`,
	equalPairQuota: ({ line, pair, hand, count, quota }) => `In ${lineName(line)}, an =\u00a0sign joins the empty cells in ${placesIn(line, pair)}: ${SIGN_MEANINGS.same}. The ${lineNoun(line)} may hold ${hand} in ${quota} cells and already does in ${count}, so there is no room for two more.`,
	pairRest: ({ line, cell, hand }) => `${capitalised(cellsIn(line, [cell]))} takes ${hand} as well, but the chain does not need it.`,
	crossPairs: ({ line, pairs, hand }) => pairs.length === 1 ? `In ${lineName(line)}, a ×\u00a0sign joins the empty cells in ${placesIn(line, pairs[0] ?? [])}: exactly one of them is ${hand}.` : `In ${lineName(line)}, ×\u00a0signs join the empty cells ${listedApart(pairs.map((pair) => `in ${placesIn(line, pair)}`))}: each pair holds ${hand} exactly once.`,
	blocks: ({ line, blocks: groups, hand }) => {
		const spans = listed(groups.map((cells) => spanIn(line, cells)));
		return groups.length === 1 ? `In ${lineName(line)}, ${spans} are empty and an =\u00a0sign joins the middle two. Whatever those two hold, the cells beside them hold the other hand, so the four cells hold ${hand} exactly twice.` : `In ${lineName(line)}, ${spans} are empty and an =\u00a0sign joins the middle two of each group. Whatever those two hold, the cells beside them hold the other hand, so each group holds ${hand} exactly twice.`;
	},
	usedUp: ({ line, hand, count, quota }) => {
		return capitalised(`${count === 0 ? "" : count === 1 ? `With the cell that already holds ${hand}, ` : `With the ${count} cells that already hold ${hand}, `}that makes ${quota}, as many as the ${lineNoun(line)} may hold.`);
	},
	lastOne: ({ line, hand, other }) => `${capitalised(lineName(line))} needs exactly one more ${hand}; its other empty cells will be ${other}.`,
	blockedByTriple: ({ line, cell, cells, triple }) => `Not in ${placesIn(line, [cell])}: ${spanIn(line, cells)} would then be ${triple} three times in a row.`,
	blockedBySign: ({ line, cell, sign, pair }) => `Not in ${placesIn(line, [cell])}: that would break the ${SIGNS[sign]}\u00a0sign between ${placesIn(line, pair)}.`,
	lastOneNowhere: ({ line, hand }) => `That leaves no cell for the last ${hand}, so the ${lineNoun(line)} cannot be completed at all.`,
	lastPair: ({ line, pair, hand, count, quota }) => `${capitalised(lineName(line))} may hold ${hand} in ${quota} cells and ${count === 0 ? "holds none yet" : `holds it in ${count}`}, so it needs exactly two more. An =\u00a0sign joins the empty cells in ${placesIn(line, pair)}: ${SIGN_MEANINGS.same}.`,
	lastPairTrial: ({ line, hand, other, rest, flaw }) => {
		const broken = flaw.kind === "triple" ? `${spanIn(line, flaw.cells)} would hold ${flaw.hand} three times in a row` : `the ${SIGNS[flaw.sign]}\u00a0sign between ${placesIn(line, flaw.pair)} would join two ${flaw.sign === "same" ? "different" : "equal"} hands`;
		if (rest === 0) return `If both were ${hand}, ${broken}.`;
		const others = rest === 1 ? "the other empty cell" : "every other empty cell";
		return `If both were ${hand}, the ${lineNoun(line)} would have all its ${hand}: ${others} would be ${other}, and ${broken}.`;
	},
	lastPairRefuted: ({ hand }) => `The two cells hold the same hand, and it cannot be ${hand}.`,
	cappedPairs: ({ line, pairs, hand, other }) => {
		const [only] = pairs;
		if (pairs.length === 1 && only !== void 0) return `In ${lineName(line)}, the empty cells in ${placesIn(line, only.cells)} lie next to ${cellsIn(line, [only.cap])}, which holds ${other}. ${capitalised(other)} in both would make three in a row, so at least one of them is ${hand}.`;
		const places = pairs.map(({ cells, cap }) => `${placesIn(line, cells)} (next to ${placesIn(line, [cap])})`);
		return `In ${lineName(line)}, each of these pairs of empty cells lies next to a cell that holds ${other}: ${places.join(", ")}. ${capitalised(other)} in both cells of a pair would make three in a row, so each pair holds ${hand} at least once.`;
	},
	emptyTriples: ({ line, triples, hand, other }) => triples.length === 1 ? `In ${lineName(line)}, the cells in ${spanIn(line, triples[0] ?? [])} are empty. ${capitalised(other)} in all three would make three in a row, so at least one of them is ${hand}.` : `In ${lineName(line)}, ${listed(triples.map((cells) => spanIn(line, cells)))} are three empty cells in a row each. ${capitalised(other)} in all three cells of a group would make three in a row, so each group holds ${hand} at least once.`,
	groupCount: ({ line, hand, count, quota, groups }) => {
		const placed = count === 0 ? `holds no ${hand} yet` : `already holds ${hand} in ${counted(count, "cell", "cells")}`;
		const more = count === 0 ? "at least one" : "at least one more";
		const places = groups.map((cells) => cells.length === 2 ? placesIn(line, cells) : spanIn(line, cells));
		const [needed, exact] = groups.length === 1 ? [`the empty cells in ${places.join("")} hold ${more}`, "Those cells therefore hold"] : [`each of these groups holds ${more}: ${places.join(", ")}`, "Each group therefore holds"];
		return `${capitalised(lineName(line))} ${placed}, and ${needed}. That is ${quota} already, as many as a ${lineNoun(line)} may hold. ${exact} ${hand} exactly once, and no other cell of the ${lineNoun(line)} can be ${hand}.`;
	},
	lineEnumeration: ({ line, total, needs, signs, agreeing }) => {
		const missing = listed(needs.map(({ hand, count }) => `${count} more ${hand}`));
		const joined = signs.map(({ sign, pair }) => `the ${SIGNS[sign]}\u00a0sign between ${placesIn(line, pair)}`);
		const limits = joined.length === 0 ? "Without three equal hands in a row" : `With ${listedApart([...joined, "without three equal hands in a row"])}`;
		const ways = total === 1 ? "it can be completed in one way only." : `it can be completed in ${total} ways only. They agree in the marked ${agreeing === 1 ? "cell" : "cells"}.`;
		return `${capitalised(lineName(line))} needs ${missing}. ${limits}, ${ways}`;
	},
	completion: (hands) => hands.join(", "),
	assumptionTitle: "Suppose…",
	implicationTitle: (current, total) => `Then… (${current} of ${total})`,
	sameBoard: ({ line, cells, steps }) => `${capitalised(cellsIn(line, cells))} ${cells.length === 1 ? "is" : "are"} shown empty again: this step follows from ${boardBefore(cells, steps)}.`,
	sameCell: ({ line, cells, steps }) => `${capitalised(cellsIn(line, cells))} ${cells.length === 1 ? "is" : "are"} still empty for this step, which follows from ${boardBefore(cells, steps)}.`,
	contradictionTitle: "Contradiction",
	conclusionTitle: "Conclusion",
	assume: ({ cell, hand }) => `Suppose ${cellName(cell)} holds ${hand}, and follow what that forces.`,
	conflict: ({ cell, hands: [first, second] }) => `Now ${cellName(cell)} would have to be ${first} and ${second} at once.`,
	brokenTriple: ({ line, cells, hand }) => `Now ${lineName(line)} holds ${hand} three times in a row, in ${spanIn(line, cells)}.`,
	brokenQuota: ({ line, hand, count, quota }) => `Now ${lineName(line)} holds ${hand} in ${count} cells, but it may hold it in ${quota} only.`,
	brokenSign: ({ line, sign, pair }) => `Now the ${SIGNS[sign]}\u00a0sign in ${lineName(line)} joins two ${sign === "same" ? "different" : "equal"} hands, in ${placesIn(line, pair)}.`,
	refuted: ({ cell, assumed, hand }) => `${capitalised(cellName(cell))} cannot hold ${assumed}, so it must be ${hand}.`,
	threeHands: {
		lookForHands: (cell) => `Look at ${cellName(cell)}. Which hands can it still take?`,
		lookForPlaces: ({ line, hand, need }) => `${capitalised(lineName(line))} needs ${hand} in ${moreCells(need)}. Where can ${need === 1 ? "it" : "they"} go?`,
		lookAndCount: ({ line, hand }) => `Look at ${lineName(line)} and count its ${hand}.`,
		winSign: ({ line, cells, from, hand, other, wins }) => {
			const [first, second] = cells;
			const to = first.row === from.row && first.col === from.col ? second : first;
			const winner = placesIn(line, [wins ? from : to]);
			const beats = wins ? `${hand} beats ${other}` : `${other} beats ${hand}`;
			return `In ${lineName(line)}, the sign between ${placesIn(line, cells)} is open towards ${winner}: that cell wins. ${capitalised(cellsIn(line, [from]))} holds ${hand}, and ${beats}.`;
		},
		excluded: (parts) => {
			const { about, bar } = parts;
			const [link] = parts.links;
			const title = ruledOutTitle(parts);
			if (link !== void 0) return `${title}: ${supposed(parts)}, ${across(link)}. But ${barred(bar, true)}.`;
			return `${title}: ${bar.kind === "pair-quota" || bar.kind === "pair-capped" ? `${supposed(parts)}, ` : ""}${barred(bar, false, about.kind !== "both")}.`;
		},
		excludedAlong: (parts) => {
			const supposition = parts.about.kind === "both" ? "Suppose it were" : `Suppose it were ${parts.hand} there`;
			return [
				`${ruledOutTitle(parts)}. ${supposition}, and follow the signs:`,
				parts.links.map(followed),
				`but ${barred(parts.bar, true)}.`
			];
		},
		excludedToo: ({ line, items }) => {
			return `That also rules out ${listedApart(items.map(({ cell, hand }) => `${hand} for ${cellsIn(line, [cell])}`))}.`;
		},
		handsOf: (cell) => `What is left for ${cellName(cell)}?`,
		handLeft: ({ out }) => `${capitalised(listed(out))} are out, and one hand is left.`,
		mustBe: ({ cell, hand }) => `So ${cellName(cell)} must be ${hand}.`,
		cannotBe: ({ cell, hand }) => `So ${cellName(cell)} cannot be ${hand}.`,
		needs: ({ line, hand, count, need }) => count === 0 ? `${capitalised(lineName(line))} holds no ${hand} yet and needs it in ${counted(need, "cell", "cells")}.` : `${capitalised(lineName(line))} holds ${hand} in ${counted(count, "cell", "cells")} and needs it in ${need} more.`,
		placesLeft: ({ line, cells, hand }) => cells.length === 1 ? `Only ${cellsIn(line, cells)} is left for ${hand}.` : `Only ${cellsIn(line, cells)} are left for ${hand}, as many as the ${lineNoun(line)} needs.`,
		placesRest: ({ line, cells, hand }) => `${capitalised(cellsIn(line, cells))} ${cells.length === 1 ? "takes" : "take"} ${hand} as well, but the chain does not need ${cells.length === 1 ? "it" : "them"}.`,
		groups: ({ line, hand, groups, singles }) => {
			return [
				`Signs join the empty cells ${listedApart(groups.map((cells) => `in ${groupPlaces(line, cells)}`))}: there, one hand decides the others${groups.length === 1 ? "" : " of its group"}.`,
				...singles ? ["An empty cell without such a sign is a group of its own."] : [],
				"Every group can be filled in three ways, one for each hand of its first cell.",
				`The number behind a way counts its ${hand}.`
			].join(" ");
		},
		waysOut: "Some of these ways are out from the start:",
		wayOut: (way) => `So it is not ${wayName(way)}.`,
		handsOut: (line) => `Some hands are out in ${lineName(line)} already:`,
		countLead: ({ line, hand, need }) => `${capitalised(lineName(line))} needs ${hand} in exactly ${moreCells(need)}. The framed ways do not add up to that:`,
		miscounted: ({ count, rest, excess, alone, hand, ...group }) => {
			const brings = `${capitalised(wayNames(group))} brings ${count === 0 ? "no" : count} ${hand}`;
			if (excess && rest === 0) return `${brings}. That alone is too many.`;
			if (alone) return `${brings}, and no other cell is empty. That is too few.`;
			if (rest === 0) return `${brings}, and the other empty cells cannot bring any. That is too few.`;
			return `${brings}, and the other empty cells ${excess ? "at least" : "at most"} ${rest}. That makes ${count + rest}, ${excess ? "too many" : "too few"}.`;
		},
		fits: ({ line, hand, need, total, grouped, out }) => {
			const alone = out ? `Without the cells where ${hand} is out already and without three in a row` : "Without three in a row";
			const limits = grouped ? "Without three in a row, and with the ways that are left to its groups" : alone;
			return `${capitalised(lineName(line))} needs ${hand} in ${moreCells(need)}. ${limits}, ` + (total === 1 ? "there is only one way to place them:" : `there are only ${total} ways:`);
		},
		fit: ({ line, cells, hand }) => `${hand} in ${placesIn(line, cells)}`,
		neverThere: ({ line, cells, hand, total }) => {
			const places = alternatives(cells.map((cell) => placesIn(line, [cell])));
			return total === 1 ? `It has no ${hand} in ${places}.` : `None of them has ${hand} in ${places}.`;
		},
		alwaysThere: ({ line, cells, hand, total }) => `${total === 1 ? "It has" : "All of them have"} ${hand} in ${placesIn(line, cells)}.`,
		unfitting: ({ total, ...group }) => `${total === 1 ? "It does not go" : "None of them goes"} with ${wayNames(group)}.`,
		wayLeft: (way) => way.cells.length === 1 ? `Only ${way.hands.join("")} is left for ${cellsIn(way.line, way.cells)}.` : `Only one way is left in ${groupPlaces(way.line, way.cells)}: ${way.hands.join("-")}.`,
		groupName: ({ line, cells }) => {
			const [first = 0, last = first] = [numbersIn(line, cells)[0], numbersIn(line, cells).at(-1)];
			const noun = capitalised("row" in line ? "column" : "row");
			return first === last ? `${noun} ${first}` : `${noun}s ${first}–${last}`;
		},
		way: ({ hands, hand, count, status }) => {
			const state = {
				possible: "possible",
				out: "out from the start",
				refuted: "ruled out"
			}[status];
			return `${hands.join(", ")}: ${count} ${hand}, ${state}`;
		},
		lineFit: ({ line, total, needs, signs, out, agreeing, losing }) => {
			const missing = listed(needs.map(({ hand, count }) => `${count} more ${hand}`));
			const limits = [
				...signs ? ["with the marked signs"] : [],
				...out ? ["without the hands that are crossed out"] : [],
				"without three equal hands in a row"
			];
			const remarks = [...agreeing.length > 0 ? [`They agree on ${cellsIn(line, agreeing)}.`] : [], ...losing > 0 ? ["A hand that none of them has in a cell is out there."] : []];
			return [
				`${capitalised(lineName(line))} needs ${missing}.`,
				`${capitalised(listed(limits))}, it can be completed in ${total === 1 ? "one way" : `${total} ways`} only.`,
				...total === 1 ? [] : remarks
			].join(" ");
		},
		conclusion: ({ line, placements, eliminations }) => {
			return `So ${listedApart([...placements.map(({ hand, cells }) => `${cellsIn(line, cells)} must be ${hand}`), ...eliminations.map(({ hand, cells }) => `${cellsIn(line, cells)} cannot be ${hand}`)])}.`;
		},
		shownEmpty: ({ cells, steps }) => `${capitalised(cellsAnywhere(cells))} ${cells.length === 1 ? "is" : "are"} shown empty again: this step follows from ${boardBefore(cells, steps)}.`,
		stillEmpty: ({ cells, steps }) => `${capitalised(cellsAnywhere(cells))} ${cells.length === 1 ? "is" : "are"} still empty for this step, which follows from ${boardBefore(cells, steps)}.`,
		brokenWinSign: ({ line, pair, winner, hands: [first, second] }) => `Now the sign between ${placesIn(line, pair)} of ${lineName(line)} is broken: it is open towards ${placesIn(line, [winner])}, but ${first} does not beat ${second}.`,
		noHandLead: (cell) => `Now look at ${cellName(cell)}: no hand is left for it.`,
		noHand: () => "That rules out all three hands, so the cell cannot be filled at all.",
		noPlace: ({ line, hand, need, free }) => free === 0 ? `That leaves no cell for ${hand}, so the ${lineNoun(line)} cannot be completed at all.` : `That leaves only ${counted(free, "cell", "cells")} for ${hand}, but the ${lineNoun(line)} needs it in ${need}. It cannot be completed at all.`
	},
	searching: "Looking for a hint…",
	mistakes: (count) => count === 1 ? "1 entry is incorrect. Correct it to get a hint." : `${count} entries are incorrect. Correct them to get a hint.`,
	stuckTitle: "No hint available",
	stuck: "No technique finds the next step on this board. You can reveal the marked cell instead.",
	reveal: "Reveal the cell",
	revealed: ({ cell, hand }) => `Revealed: ${cellName(cell)} is ${hand}.`,
	failed: "The hint could not be worked out. You can keep playing and try again.",
	unsupported: "Hints are not available for this puzzle."
};
/** The letters that place the hands, in the order of the hands. */
var HAND_KEYS$1 = [
	"R",
	"P",
	"S"
];
var help = {
	title: "How to play",
	mark: "?",
	close: "Got it",
	goal: (hands) => `Fill every cell with ${alternatives(hands)}. Every puzzle has exactly one solution, and it can be found by logic alone.`,
	rulesTitle: "Rules",
	noThree: "No more than two equal hands lie next to each other in a row or in a column.",
	noThreeExample: ({ fine, broken, hand }) => `${capitalised(lineName(fine))} is fine. ${capitalised(lineName(broken))} holds ${hand} three times in a row.`,
	balance: (hands) => `Every row and every column holds ${listed(hands)} equally often.`,
	balanceExample: ({ fine, line, hand, count, quota }) => `${capitalised(lineName(fine))} is fine. ${capitalised(lineName(line))} holds ${hand} in ${count} cells, but it may hold it in ${quota} only.`,
	signs: "An =\xA0sign joins two equal hands, a ×\xA0sign joins two different hands.",
	winSigns: (wins) => `An =\u00a0sign joins two equal hands. Every other sign is open towards the hand that wins: ${listed(wins.map(({ winner, loser }) => `${winner} beats ${loser}`))}.`,
	winSignsExample: (signs) => `The open side is at the winner: ${listed(signs.map(({ line, winner }) => `${winner} in ${lineName(line)}`))}.`,
	signsExample: "Equal hands around every =\xA0sign, different hands around every ×\xA0sign.",
	playTitle: "Playing",
	tap: (hands) => `Tap or click a cell to change it: empty, ${hands.join(", ")}, and empty again.`,
	select: "Tap or click a cell to select it, then press a hand under the board to put it there. Press the same hand again to take it back.",
	notes: (hands) => {
		const places = [
			"on the left",
			"in the middle",
			"on the right"
		];
		return `Turn Notes on to write down which hands an empty cell can still take. They are drawn small, each in its own place: ${listed(hands.map((hand, index) => `${hand} ${places[index] ?? ""}`))}.`;
	},
	autoCandidates: "Turn Auto candidates on to see in every empty cell the hands that it can still take. A hand is left out when the row or the column cannot hold any more of it, or when it would be the third one in a row. What follows from a sign is for you to find: with Notes on, you can strike out more.",
	givens: "The hands that a puzzle starts with are fixed.",
	keyboard: (hands) => {
		return `With a keyboard, move between the cells with the arrow keys and press ${hands.map((hand, index) => `${index + 1} or ${HAND_KEYS$1[index] ?? ""} for ${hand}`).join(", ")}, and 0 or Backspace to empty the cell. Ctrl+Z takes a move back.`;
	},
	notesKeyboard: "N turns Notes on and off, and while they are on the same keys write notes.",
	assistTitle: "When you are stuck",
	liveFeedback: "Hands that break a rule are marked while you play.",
	check: "Check marks every entry that differs from the solution.",
	hint: "Hint explains the next step: first where to look, then why. You can apply the step, or close the hint and make the move yourself.",
	hintNotes: "A step can also rule a hand out of a cell. Applying it writes the hands that are left as a note into the cell."
};
var STYLES = {
	mixed: "Mixed",
	"sign-heavy": "Mostly signs",
	classic: "Hands only"
};
function sizeName(size) {
	return `${size}\u00a0×\u00a0${size}`;
}
/** What a puzzle was asked for. Only the three-hand game is named, as in a link to a puzzle. */
var settingNames = ({ hands, size, style, difficulty }) => [
	...hands === 3 ? ["Three hands"] : [],
	sizeName(size),
	STYLES[style],
	difficulty ?? "Any difficulty"
];
/** The English user interface. */
var defaultMessages = {
	boardLabel: (size) => `Puzzle board, ${size} by ${size} cells`,
	cellLabel: (cell) => {
		const parts = [
			`Row ${cell.row + 1}`,
			`column ${cell.col + 1}`,
			cell.hand ?? "empty"
		];
		if (cell.candidates.length > 0) {
			const noun = cell.candidates.length === 1 ? "candidate" : "candidates";
			parts.push(`${noun} ${listed(cell.candidates)}`);
		}
		if (cell.given) parts.push("given");
		if (cell.flagged) parts.push("incorrect");
		if (cell.conflict) parts.push("breaks a rule");
		const signs = cell.signs.map((sign) => `${RELATIONS[sign.relation]} ${NEIGHBOURS[sign.neighbour]}`);
		return signs.length === 0 ? parts.join(", ") : `${parts.join(", ")}; ${signs.join(", ")}`;
	},
	keyboardHelp: (hands) => {
		return `Use the arrow keys to move between cells. Press ${hands.map((hand, index) => `${index + 1} for ${hand}`).join(", ")}, or 0 to empty the cell.`;
	},
	sentenceGap: " ",
	difficulty: {
		easy: "Easy",
		medium: "Medium",
		hard: "Hard",
		expert: "Expert",
		master: "Master"
	},
	difficultyLabel: (name) => `Difficulty: ${name}`,
	newPuzzle: "New puzzle",
	controls: "Game controls",
	undo: "Undo",
	redo: "Redo",
	reset: "Reset",
	check: "Check",
	hint: "Hint",
	resetTitle: "Reset the puzzle?",
	resetMessage: "All your entries will be removed. This cannot be undone.",
	resetMessageWithNotes: "All your entries and notes will be removed. This cannot be undone.",
	resetConfirm: "Reset",
	leaveTitle: "Leave this puzzle?",
	leaveMessage: "Your entries will be lost.",
	leaveMessageWithNotes: "Your entries and notes will be lost.",
	leaveConfirm: "New puzzle",
	cancel: "Cancel",
	checkResult: (mistakes) => mistakes === 0 ? "No mistakes so far." : `${counted(mistakes, "entry is", "entries are")} incorrect.`,
	solvedTitle: "Solved!",
	solvedDetail: ({ checks, hints }) => {
		const used = [...checks > 0 ? [counted(checks, "check", "checks")] : [], ...hints > 0 ? [counted(hints, "hint", "hints")] : []];
		return used.length === 0 ? "Without any checks or hints." : `With ${used.join(" and ")}.`;
	},
	solvedAnnouncement: "Puzzle solved.",
	palette: {
		label: "Fill the selected cell",
		hand: (hand) => capitalised(hand),
		noteHand: (hand) => `Note ${hand}`,
		erase: "Erase",
		notes: "Notes",
		autoCandidates: "Auto candidates",
		notesSwitched: (on) => on ? "Notes are on: hands are written small." : "Notes are off: a hand fills the cell.",
		refused: ({ reason, hand }) => {
			switch (reason) {
				case "solved": return "The puzzle is solved.";
				case "nothing-selected": return "Select a cell first.";
				case "given": return "This hand is given and cannot be changed.";
				case "filled": return "Only an empty cell can have a note.";
				case "nothing-to-erase": return "There is nothing to erase in this cell.";
				case "ruled-out": return `The filled cells rule out ${hand ?? "this hand"} here.`;
				case "last-candidate": return `${capitalised(hand ?? "this hand")} is the only candidate left here.`;
			}
		},
		keyboardHelp: "Press N to turn notes on or off. While they are on, the same keys write notes."
	},
	hints,
	help,
	app: {
		label: "Puzzles",
		shownLabel: ({ seed, ...settings }) => `Puzzle: ${[...settingNames(settings), `seed ${seed}`].join(", ")}`,
		formTitle: "New puzzle",
		game: "Game",
		gameName: (hands) => capitalised(listed(hands)),
		size: "Size",
		sizeName,
		style: "Clues",
		styleName: STYLES,
		difficulty: "Difficulty",
		anyDifficulty: "Any",
		seed: "Seed",
		seedPlaceholder: "random",
		seedHelp: "Optional. The same seed and settings always give the same puzzle.",
		seedInvalid: "A seed is a whole number from 0 to 18446744073709551615.",
		generate: "Generate",
		generating: "Generating…",
		loading: "Loading…",
		preparing: "Preparing the puzzle…",
		infoFailed: "The puzzle generator could not be started.",
		slow: "This is taking longer than usual.",
		retry: "Try again",
		nothingOffered: "The puzzle generator offers no puzzles.",
		targetNotReached: ({ difficulty, seed, fixed }) => fixed ? `No ${difficulty.toLowerCase()} puzzle came up for seed ${seed}. Try another seed or another difficulty.` : `No ${difficulty.toLowerCase()} puzzle came up for this seed. Generate again for another seed, or choose another difficulty.`,
		unsupported: "The generator does not offer puzzles with these settings. Choose other settings.",
		invalidRequest: "The generator did not accept these settings.",
		failed: "The puzzle could not be generated. Try again.",
		summaryLabel: "This puzzle",
		summary: settingNames,
		summarySeed: (seed) => `Seed ${seed}`,
		summarySeparator: "·"
	}
};
// players/guchopa/symbols/hands.tsx
function glyph(shapes) {
	return /* @__PURE__ */ jsx("svg", {
		className: "guchopa-glyph",
		viewBox: "0 0 48 48",
		"aria-hidden": "true",
		children: shapes
	});
}
/**
* The default symbols: bold silhouettes of a fist, an open hand and a
* two-finger V. The three differ in shape, so they can be told apart without
* colour and at small sizes.
*/
var handSymbols = { hands: [
	{
		label: "rock",
		render: () => glyph(/* @__PURE__ */ jsx("path", {
			fill: "currentColor",
			d: "M4.7 13.9A4.6 4.6 0 0 1 12.35 10.6A4.6 4.6 0 0 1 20.85 9.4A4.6 4.6 0 0 1 29.35 9.8A4.6 4.6 0 0 1 36.68 8.08C39.95 11.03 43.5 14.6 43.5 21.5V30.6A11 11 0 0 1 32.5 41.6H14.35A4.15 4.15 0 0 1 14.35 33.3H34.3A4.4 4.4 0 0 0 38.7 28.9V23.2A1 1 0 0 0 36.7 23.2V29.1A2.2 2.2 0 0 1 34.5 31.3H32.4A2.2 2.2 0 0 1 30.2 29.1V23.2A1 1 0 0 0 28.2 23.2V29.1A2.2 2.2 0 0 1 26 31.3H23.9A2.2 2.2 0 0 1 21.7 29.1V23.2A1 1 0 0 0 19.7 23.2V29.1A2.2 2.2 0 0 1 17.5 31.3H15.4A2.2 2.2 0 0 1 13.2 29.1V23.2A1 1 0 0 0 11.2 23.2V29.1A2.2 2.2 0 0 1 9 31.3H9.2A4.5 4.5 0 0 1 4.7 26.8Z"
		}))
	},
	{
		label: "paper",
		render: () => glyph(/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("g", {
			fill: "none",
			stroke: "currentColor",
			strokeLinecap: "round",
			strokeWidth: "5.4",
			children: [
				/* @__PURE__ */ jsx("path", { d: "M18.1 27 15.9 9.5" }),
				/* @__PURE__ */ jsx("path", { d: "M24.5 26 23.9 6" }),
				/* @__PURE__ */ jsx("path", { d: "M30.9 26 32.1 7.5" }),
				/* @__PURE__ */ jsx("path", { d: "M37.1 28 39.9 12.5" }),
				/* @__PURE__ */ jsx("path", {
					d: "M16.5 36 8 26",
					strokeWidth: "5.8"
				})
			]
		}), /* @__PURE__ */ jsx("path", {
			fill: "currentColor",
			d: "M14.5 25H40v9.5a8.5 8.5 0 0 1-8.5 8.5H24a9.5 9.5 0 0 1-9.5-9.5Z"
		})] }))
	},
	{
		label: "scissors",
		render: () => glyph(/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("g", {
			fill: "none",
			stroke: "currentColor",
			strokeLinecap: "round",
			strokeWidth: "6.8",
			children: [/* @__PURE__ */ jsx("path", { d: "M19.5 29 12.6 8" }), /* @__PURE__ */ jsx("path", { d: "M28.5 29 35.4 8" })]
		}), /* @__PURE__ */ jsx("rect", {
			fill: "currentColor",
			x: "11",
			y: "25.5",
			width: "26",
			height: "17.5",
			rx: "8"
		})] }))
	}
] };
// players/guchopa/components/tap.ts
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
var touches = /* @__PURE__ */ new Map();
var suppressClicksUntil = 0;
/** The element of the last handled tap, until the next pointer goes down. */
var tapped = null;
var guarded = /* @__PURE__ */ new WeakSet();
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
* event did not hit anything that can be tapped; `onTap` receives that
* element.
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
			suppressClicksUntil = performance.now() + CLICK_SUPPRESSION_MS;
			tapped = touch.element;
			guard(touch.element.ownerDocument);
			onTap(touch.element);
		},
		onPointerCancel(event) {
			touches.delete(event.pointerId);
		},
		onClick(event) {
			if (performance.now() < suppressClicksUntil) return;
			const element = find(event);
			if (element !== null) onTap(element);
		}
	};
}
// players/guchopa/components/Button.tsx
/** A button of the player. */
function Button({ children, onPress, disabled = false, busy = false, description, onRefused, pressed, checked, variant, label, ref }) {
	const descriptionId = useId();
	const inert = disabled || busy;
	const taps = tapHandlers((event) => event.currentTarget, () => {
		if (!inert) onPress();
		else if (disabled) onRefused?.();
	});
	return /* @__PURE__ */ jsxs("button", {
		ref,
		type: "button",
		className: "guchopa-button",
		"data-variant": variant,
		"data-icon": label === void 0 ? void 0 : true,
		"aria-disabled": inert || void 0,
		"aria-busy": busy || void 0,
		"aria-label": label,
		"aria-describedby": description === void 0 ? void 0 : descriptionId,
		"aria-pressed": pressed,
		role: checked === void 0 ? void 0 : "switch",
		"aria-checked": checked,
		title: label,
		...taps,
		children: [children, description !== void 0 && /* @__PURE__ */ jsx("span", {
			id: descriptionId,
			hidden: true,
			children: description
		})]
	});
}
// players/guchopa/components/css.ts
/** Joins the class names that are set. */
function classNames(...names) {
	return names.filter(Boolean).join(" ");
}
/** An inline style that sets CSS custom properties. */
function customProperties(values) {
	return values;
}
// players/guchopa/state/geometry.ts
/** The hand in `cell`, or `null` when the cell is empty or outside the grid. */
function handAt(grid, cell) {
	return grid[cell.row]?.[cell.col] ?? null;
}
/** Whether two cells are the same cell. */
function sameCell(a, b) {
	return a.row === b.row && a.col === b.col;
}
/** A string that identifies a cell, for sets and maps. */
function cellKey(cell) {
	return `${cell.row},${cell.col}`;
}
/** A string that identifies an edge, for sets and maps. */
function edgeKey(edge) {
	return `${edge.row},${edge.col},${edge.dir}`;
}
/** The two cells an edge joins: its first end, then its right or lower neighbour. */
function edgeEnds(edge) {
	return [{
		row: edge.row,
		col: edge.col
	}, edge.dir === "right" ? {
		row: edge.row,
		col: edge.col + 1
	} : {
		row: edge.row + 1,
		col: edge.col
	}];
}
/** The lines of a board of the given size: its rows from top to bottom, then its columns from left to right. */
function allLines(size) {
	const lines = [];
	for (let row = 0; row < size; row++) lines.push({ row });
	for (let col = 0; col < size; col++) lines.push({ col });
	return lines;
}
/** The cell at position `pos` of a line, counted from the left or from the top. */
function lineCell(line, pos) {
	return "row" in line ? {
		row: line.row,
		col: pos
	} : {
		row: pos,
		col: line.col
	};
}
/** The cells of a line of a board of the given size, from left to right or from top to bottom. */
function lineCells(line, size) {
	return Array.from({ length: size }, (_, pos) => lineCell(line, pos));
}
/**
* The edges of a board of the given size: the edges that point right in
* row-major order, then the edges that point down in row-major order.
*/
function allEdges(size) {
	const edges = [];
	for (let row = 0; row < size; row++) for (let col = 0; col + 1 < size; col++) edges.push({
		row,
		col,
		dir: "right"
	});
	for (let row = 0; row + 1 < size; row++) for (let col = 0; col < size; col++) edges.push({
		row,
		col,
		dir: "down"
	});
	return edges;
}
// players/guchopa/state/rules.ts
var HANDS$2 = [
	0,
	1,
	2
];
/** The hands in play under the given rules, in ascending order. */
function handsInPlay(rules) {
	return HANDS$2.filter((hand) => hand < rules.hands);
}
/** How often every hand in play occurs in each row and column of a board of the given size. */
function quota(rules, size) {
	return size / rules.hands;
}
/** Whether `winner` beats `loser`: paper beats rock, scissors beat paper, rock beats scissors. */
function beats(winner, loser) {
	return (winner - loser + 3) % 3 === 1;
}
/**
* Whether a sign is satisfied when its first cell holds `first` and its
* second cell holds `second`. The win signs exist only in the three-hand
* game; with two hands in play nothing satisfies them.
*/
function signAllows(sign, first, second, rules) {
	switch (sign) {
		case "same": return first === second;
		case "differ": return first !== second;
		case "first-wins": return rules.hands === 3 && beats(first, second);
		case "second-wins": return rules.hands === 3 && beats(second, first);
	}
}
/** The sign on an edge of the puzzle, or `null` when the edge carries none. */
function signAt(puzzle, edge) {
	return (edge.dir === "right" ? puzzle.signs.right : puzzle.signs.down)[edge.row]?.[edge.col] ?? null;
}
/**
* Lists the definite rule breaks among the filled cells of a board. Empty
* cells never break a rule, so an empty list means that nothing is wrong so
* far; on a full board it means that every rule holds.
*
* The list has the same fixed order as the engine's rule checker:
*
* 1. every triple, by line (rows from the top, then columns from the left)
*    and then by start position; a run of four equal hands holds two triples;
* 2. every exceeded quota, by line in the same order and then by hand; a hand
*    that is not in play has a quota of zero;
* 3. every broken sign: edges that point right in row-major order, then edges
*    that point down in row-major order.
*/
function violations(puzzle, cells) {
	const { rules, size } = puzzle;
	const lines = allLines(size);
	const found = [];
	for (const line of lines) {
		const hands = lineCells(line, size).map((cell) => handAt(cells, cell));
		for (let start = 0; start + 2 < size; start++) {
			const hand = hands[start] ?? null;
			if (hand !== null && hands[start + 1] === hand && hands[start + 2] === hand) found.push({
				kind: "triple",
				line,
				start,
				hand
			});
		}
	}
	for (const line of lines) {
		const hands = lineCells(line, size).map((cell) => handAt(cells, cell));
		for (const hand of HANDS$2) {
			const count = hands.filter((other) => other === hand).length;
			if (count > (hand < rules.hands ? quota(rules, size) : 0)) found.push({
				kind: "quota",
				line,
				hand,
				count
			});
		}
	}
	for (const edge of allEdges(size)) {
		const sign = signAt(puzzle, edge);
		if (sign === null) continue;
		const [first, second] = edgeEnds(edge).map((cell) => handAt(cells, cell));
		if (first == null || second == null) continue;
		if (!signAllows(sign, first, second, rules)) found.push({
			kind: "sign",
			edge
		});
	}
	return found;
}
/**
* Maps violations to the cells and edges to mark: the three cells of a
* triple, every cell of a line that holds the hand exceeding its quota, and a
* broken sign together with its two cells. `cells` is the board the
* violations were found on.
*/
function violationMarks(found, cells) {
	const size = cells.length;
	const markedCells = /* @__PURE__ */ new Map();
	const markedEdges = /* @__PURE__ */ new Map();
	const mark = (cell) => markedCells.set(cellKey(cell), cell);
	for (const violation of found) switch (violation.kind) {
		case "triple":
			lineCells(violation.line, size).slice(violation.start, violation.start + 3).forEach(mark);
			break;
		case "quota":
			lineCells(violation.line, size).filter((cell) => handAt(cells, cell) === violation.hand).forEach(mark);
			break;
		case "sign":
			markedEdges.set(edgeKey(violation.edge), violation.edge);
			edgeEnds(violation.edge).forEach(mark);
	}
	return {
		cells: [...markedCells.values()].sort((a, b) => a.row - b.row || a.col - b.col),
		edges: allEdges(size).filter((edge) => markedEdges.has(edgeKey(edge)))
	};
}
// players/guchopa/components/GenerateForm.tsx
/** One choice among a few options, as a row of radio buttons that look like chips. */
function Choice({ legend, name, options, value, onChange, inline = false, dense = false }) {
	return /* @__PURE__ */ jsxs("fieldset", {
		className: "guchopa-choice",
		"data-inline": inline || void 0,
		"data-dense": dense || void 0,
		children: [/* @__PURE__ */ jsx("legend", {
			className: "guchopa-label",
			children: legend
		}), /* @__PURE__ */ jsx("div", {
			className: "guchopa-choice-options",
			children: options.map((option) => /* @__PURE__ */ jsxs("label", {
				className: "guchopa-chip",
				title: option.picture === void 0 ? void 0 : option.label,
				children: [/* @__PURE__ */ jsx("input", {
					type: "radio",
					name,
					checked: option.value === value,
					onChange: () => {
						onChange(option.value);
					}
				}), /* @__PURE__ */ jsx("span", { children: option.picture === void 0 ? option.label : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
					className: "guchopa-visually-hidden",
					children: option.label
				}), option.picture] }) })]
			}, option.value))
		})]
	});
}
/** The hands of a game side by side, in the colour of the text around them. */
function HandRow({ hands, symbols }) {
	return /* @__PURE__ */ jsx("span", {
		className: "guchopa-chip-hands",
		"aria-hidden": "true",
		children: hands.map((hand) => /* @__PURE__ */ jsx("span", {
			className: "guchopa-chip-hand",
			children: symbols.hands[hand].render()
		}, hand))
	});
}
/** So many sizes have room in one row of the form on a phone with chips of the usual width. */
var ROOMY_SIZES = 3;
/** Stands for "any difficulty" among the values of the difficulty choice. */
var ANY = "any";
/**
* The form that asks for a puzzle: the game when there is more than one, the
* size, the clue style, the difficulty and an optional seed. The games are
* told apart by pictures of their hands, which need less room than the names
* and are what the board will show. It shows the
* choices it is given and reports every change; `PuzzleApp` owns the state.
* The form stays usable while a puzzle is being generated: nothing in it is
* locked, and its height does not change with the Cancel button, which
* shares a row with the button that sends the form. What went wrong with a
* request takes the place of the help text under the seed field, so that
* the button stays where it is and in view on a small screen.
*/
function GenerateForm({ settings, options, onSettingsChange, seed, seedInvalid, onSeedChange, busy, status = null, error, onGenerate, onCancel, onHelp, symbols, messages, seedRef, generateRef }) {
	const id = useId();
	const { app } = messages;
	const note = seedInvalid ? "invalid" : error === null ? "help" : "failure";
	const games = options.games.map((game) => {
		const hands = handsInPlay({ hands: game });
		return {
			value: game,
			label: app.gameName(hands.map((hand) => symbols.hands[hand].label)),
			picture: /* @__PURE__ */ jsx(HandRow, {
				hands,
				symbols
			})
		};
	});
	return /* @__PURE__ */ jsxs("form", {
		className: "guchopa-form",
		"aria-labelledby": `${id}-title`,
		noValidate: true,
		onSubmit: (event) => {
			event.preventDefault();
		},
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "guchopa-form-head",
				children: [/* @__PURE__ */ jsx("h2", {
					id: `${id}-title`,
					className: "guchopa-form-title",
					children: app.formTitle
				}), /* @__PURE__ */ jsx(Button, {
					variant: "quiet",
					onPress: onHelp,
					children: messages.help.title
				})]
			}),
			options.games.length > 1 && /* @__PURE__ */ jsx(Choice, {
				legend: app.game,
				name: `${id}-game`,
				options: games,
				value: settings.hands,
				inline: true,
				onChange: (hands) => {
					onSettingsChange({ hands });
				}
			}),
			/* @__PURE__ */ jsx(Choice, {
				legend: app.size,
				name: `${id}-size`,
				options: options.sizes.map((size) => ({
					value: size,
					label: app.sizeName(size)
				})),
				value: settings.size,
				dense: options.sizes.length > ROOMY_SIZES,
				onChange: (size) => {
					onSettingsChange({ size });
				}
			}),
			/* @__PURE__ */ jsx(Choice, {
				legend: app.style,
				name: `${id}-style`,
				options: options.styles.map((style) => ({
					value: style,
					label: app.styleName[style]
				})),
				value: settings.style,
				onChange: (style) => {
					onSettingsChange({ style });
				}
			}),
			/* @__PURE__ */ jsx(Choice, {
				legend: app.difficulty,
				name: `${id}-difficulty`,
				options: [{
					value: ANY,
					label: app.anyDifficulty
				}, ...options.difficulties.map((difficulty) => ({
					value: difficulty,
					label: messages.difficulty[difficulty]
				}))],
				value: settings.difficulty ?? ANY,
				onChange: (difficulty) => {
					onSettingsChange({ difficulty: difficulty === ANY ? null : difficulty });
				}
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "guchopa-field",
				children: [
					/* @__PURE__ */ jsx("label", {
						className: "guchopa-label",
						htmlFor: `${id}-seed`,
						children: app.seed
					}),
					/* @__PURE__ */ jsx("input", {
						ref: seedRef,
						id: `${id}-seed`,
						className: "guchopa-input",
						type: "text",
						inputMode: "numeric",
						autoComplete: "off",
						spellCheck: false,
						placeholder: app.seedPlaceholder,
						value: seed,
						"aria-invalid": seedInvalid || void 0,
						"aria-describedby": `${id}-seed-${note}`,
						onChange: (event) => {
							onSeedChange(event.target.value);
						},
						onKeyDown: (event) => {
							if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
							event.preventDefault();
							if (!busy) onGenerate();
						}
					}),
					note === "help" ? /* @__PURE__ */ jsx("p", {
						id: `${id}-seed-help`,
						className: "guchopa-field-help",
						children: app.seedHelp
					}, "help") : /* @__PURE__ */ jsx("p", {
						id: `${id}-seed-${note}`,
						className: "guchopa-field-help",
						role: "alert",
						"data-invalid": true,
						children: note === "invalid" ? app.seedInvalid : error
					}, note)
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "guchopa-form-actions",
				children: [
					/* @__PURE__ */ jsx(Button, {
						ref: generateRef,
						variant: "primary",
						busy,
						onPress: onGenerate,
						children: busy ? app.generating : app.generate
					}),
					busy && /* @__PURE__ */ jsx(Button, {
						onPress: onCancel,
						children: messages.cancel
					}),
					/* @__PURE__ */ jsx("p", {
						className: "guchopa-visually-hidden",
						role: "status",
						children: status
					})
				]
			})
		]
	});
}
// players/guchopa/help/rules.ts
var HANDS$1 = {
	".": null,
	R: 0,
	P: 1,
	S: 2
};
/** A square board from rows of the letters `.`, `R`, `P` and `S`, with signs on some edges. */
function draw$1(rules, rows, signs = {}) {
	const size = rows.length;
	const cells = rows.map((row) => Array.from(row, (letter) => HANDS$1[letter] ?? null));
	const empty = (height, width) => Array.from({ length: height }, () => Array.from({ length: width }, () => null));
	const right = empty(size, size - 1);
	const down = empty(size - 1, size);
	for (const [row, col, sign] of signs.right ?? []) (right[row] ?? [])[col] = sign;
	for (const [row, col, sign] of signs.down ?? []) (down[row] ?? [])[col] = sign;
	const puzzle = {
		rules,
		size,
		givens: empty(size, size),
		signs: {
			right,
			down
		}
	};
	return {
		puzzle,
		cells,
		marks: violationMarks(violations(puzzle, cells), cells)
	};
}
/**
* The rules of the two-hand game. In the first two pictures the first row
* keeps the rule and the third one breaks it. On a board this small, three
* equal hands in a row are also one too many for the row.
*/
function twoHandRules(rules, symbols, messages) {
	const { help } = messages;
	const name = (hand) => symbols.hands[hand].label;
	const fine = { row: 0 };
	const broken = { row: 2 };
	const noThree = draw$1(rules, [
		"RRPP",
		"....",
		"PPPR",
		"...."
	]);
	const balance = draw$1(rules, [
		"RPRP",
		"....",
		"RPRR",
		"...."
	]);
	const signs = draw$1(rules, [
		"RR..",
		"..PR",
		"R.R.",
		"P.R."
	], {
		right: [[
			0,
			0,
			"same"
		], [
			1,
			2,
			"differ"
		]],
		down: [[
			2,
			0,
			"differ"
		], [
			2,
			2,
			"same"
		]]
	});
	return [
		{
			id: "no-three",
			text: help.noThree,
			picture: {
				...noThree,
				caption: help.noThreeExample({
					fine,
					broken,
					hand: name(1)
				})
			}
		},
		{
			id: "balance",
			text: help.balance([name(0), name(1)]),
			picture: {
				...balance,
				caption: help.balanceExample({
					fine,
					line: broken,
					hand: name(0),
					count: 3,
					quota: quota(rules, balance.puzzle.size)
				})
			}
		},
		{
			id: "signs",
			text: help.signs,
			picture: {
				...signs,
				caption: help.signsExample
			}
		}
	];
}
/**
* The rules of the three-hand game, with pictures as above on boards of six
* by six cells, on which every hand has two places in a line. The last
* picture shows every pair of different hands with its winner, and the sign
* between them in both directions.
*/
function threeHandRules(rules, symbols, messages) {
	const { help } = messages;
	const name = (hand) => symbols.hands[hand].label;
	const fine = { row: 0 };
	const broken = { row: 2 };
	const blank = "......";
	const noThree = draw$1(rules, [
		"RRPSSP",
		blank,
		"SPPPRR",
		blank,
		blank,
		blank
	]);
	const balance = draw$1(rules, [
		"RPSRPS",
		blank,
		"RPRSPR",
		blank,
		blank,
		blank
	]);
	const signs = draw$1(rules, [
		"PR....",
		blank,
		"SP.RR.",
		blank,
		"RS..P.",
		"....S."
	], {
		right: [
			[
				0,
				0,
				"first-wins"
			],
			[
				2,
				0,
				"first-wins"
			],
			[
				2,
				3,
				"same"
			],
			[
				4,
				0,
				"first-wins"
			]
		],
		down: [[
			4,
			4,
			"second-wins"
		]]
	});
	return [
		{
			id: "no-three",
			text: help.noThree,
			picture: {
				...noThree,
				caption: help.noThreeExample({
					fine,
					broken,
					hand: name(1)
				})
			}
		},
		{
			id: "balance",
			text: help.balance([
				name(0),
				name(1),
				name(2)
			]),
			picture: {
				...balance,
				caption: help.balanceExample({
					fine,
					line: broken,
					hand: name(0),
					count: 3,
					quota: quota(rules, balance.puzzle.size)
				})
			}
		},
		{
			id: "signs",
			text: help.winSigns([
				{
					winner: name(1),
					loser: name(0)
				},
				{
					winner: name(2),
					loser: name(1)
				},
				{
					winner: name(0),
					loser: name(2)
				}
			]),
			picture: {
				...signs,
				caption: help.winSignsExample([
					{
						line: { row: 0 },
						winner: name(1)
					},
					{
						line: { row: 2 },
						winner: name(2)
					},
					{
						line: { row: 4 },
						winner: name(0)
					}
				])
			}
		}
	];
}
/** The rules of a game as texts with pictures. */
function helpRules(rules, symbols, messages) {
	switch (rules.hands) {
		case 2: return twoHandRules(rules, symbols, messages);
		case 3: return threeHandRules(rules, symbols, messages);
	}
}
// players/guchopa/state/notes.ts
/** The mask that holds one hand. */
function maskOf(hand) {
	return 1 << hand;
}
/** The mask of all hands in play. */
function allHands(rules) {
	return (1 << rules.hands) - 1;
}
/** The hands of a mask, in ascending order. */
function handsOf(mask) {
	return handsInPlay({ hands: 3 }).filter((hand) => (mask & maskOf(hand)) !== 0);
}
/** Pairs of positions, relative to a cell, that are three in a row with it. */
var TRIPLES = [
	[-2, -1],
	[-1, 1],
	[1, 2]
];
/**
* The hands that the filled cells rule out in an empty cell by themselves: a
* hand that the row or the column of the cell holds as often as it may, a
* hand that would be the third equal one in a row, and the hand of a
* neighbour that a "differ" sign joins to the cell. Nothing else counts, and
* in particular no sign to an empty neighbour.
*/
function ruledOut(puzzle, cells, cell) {
	const { rules, size } = puzzle;
	let mask = 0;
	for (const line of [{ row: cell.row }, { col: cell.col }]) {
		const hands = lineCells(line, size).map((item) => handAt(cells, item));
		const position = "row" in line ? cell.col : cell.row;
		for (const hand of handsInPlay(rules)) {
			const full = hands.filter((item) => item === hand).length >= quota(rules, size);
			const third = TRIPLES.some(([one, other]) => hands[position + one] === hand && hands[position + other] === hand);
			if (full || third) mask |= maskOf(hand);
		}
	}
	const { row, col } = cell;
	for (const edge of [
		{
			row,
			col: col - 1,
			dir: "right"
		},
		{
			row,
			col,
			dir: "right"
		},
		{
			row: row - 1,
			col,
			dir: "down"
		},
		{
			row,
			col,
			dir: "down"
		}
	]) {
		if (signAt(puzzle, edge) !== "differ") continue;
		const neighbour = edgeEnds(edge).find((end) => !sameCell(end, cell));
		const hand = neighbour === void 0 ? null : handAt(cells, neighbour);
		if (hand !== null) mask |= maskOf(hand);
	}
	return mask;
}
/** The hands that are left of the stored note, or of all hands when there is none. */
function held(state, { row, col }) {
	const note = state.notes[row]?.[col] ?? 0;
	return note === 0 ? allHands(state.puzzle.rules) : note;
}
/**
* What a cell shows: the mask of the hands that it is seen to be able to
* take. 0 stands for a cell that shows none, which is a filled cell, an empty
* cell without a note, and, with automatic candidates, a cell that has no
* hand left. The cells of the two-hand game show none.
*/
function shownNote(state, cell) {
	if (state.puzzle.rules.hands === 2 || handAt(state.cells, cell) !== null) return 0;
	if (!state.autoCandidates) return state.notes[cell.row]?.[cell.col] ?? 0;
	return held(state, cell) & ~ruledOut(state.puzzle, state.cells, cell);
}
/** What every cell shows, as `shownNote` has it, in the shape of the board. */
function shownNotes(state) {
	return state.cells.map((hands, row) => hands.map((_, col) => shownNote(state, {
		row,
		col
	})));
}
/** Why `toggledNote` leaves the note of an empty cell as it is, or `null` when it does not. */
function noteRefusal(state, cell, hand) {
	if (!state.autoCandidates) return null;
	if (shownNote(state, cell) === maskOf(hand)) return "last-candidate";
	return (ruledOut(state.puzzle, state.cells, cell) & maskOf(hand)) !== 0 ? "ruled-out" : null;
}
/**
* The note to store when the player toggles a hand in an empty cell: a hand
* that the cell shows is taken out, and one that it does not show is put in.
* Where `noteRefusal` has a reason against it, the note stays.
*
* With automatic candidates, a note that holds every hand strikes out none
* and is stored as no note, so striking a hand out and taking that back
* leaves the cell as it was, also after the switch is turned off.
*/
function toggledNote(state, cell, hand) {
	const stored = state.notes[cell.row]?.[cell.col] ?? 0;
	if (noteRefusal(state, cell, hand) !== null) return stored;
	if (!state.autoCandidates) return stored ^ maskOf(hand);
	const next = held(state, cell) ^ maskOf(hand);
	return next === allHands(state.puzzle.rules) ? 0 : next;
}
/**
* The note to store when an accepted hint has shown that an empty cell does
* not hold a hand. What the cell shows loses the hand. If it showed nothing,
* or would show nothing without the hand, the note becomes the two other
* hands.
*
* Afterwards the cell shows a note without the hand, whether automatic
* candidates are on or off, which is how the engine knows that the player has
* this step. The one exception is a board whose entries rule out both other
* hands: some of them are wrong then, and such a board has no hints. Where
* the player has struck out the right hand by mistake, so that only the
* eliminated one was left, the note that hides it is replaced.
*/
function struckNote(state, cell, hand) {
	const rest = ~maskOf(hand);
	return (shownNote(state, cell) & rest) === 0 ? allHands(state.puzzle.rules) & rest : held(state, cell) & rest;
}
// players/guchopa/components/cell-element.ts
/** The cell that an element of the board belongs to, or `null` for any other element. */
function cellOfElement(element) {
	const cell = element?.closest(".guchopa-cell");
	if (cell == null) return null;
	return {
		row: Number(cell.dataset.row),
		col: Number(cell.dataset.col)
	};
}
/** The element of a cell of the board that lies in a container. */
function elementOfCell(container, { row, col }) {
	return container.querySelector(`.guchopa-cell[data-row="${row}"][data-col="${col}"]`);
}
// players/guchopa/components/NoteView.tsx
/**
* The hands that a cell can still take, drawn small. Every hand has a place
* of its own, from the left rock, paper and scissors, so that the place alone
* tells the hand where the drawing is too small to be sure of. A hand that is
* ruled out can be drawn as well, with a line through it. It is decoration for
* assistive technology: the label of the cell names the hands.
*/
var NoteView = memo(function NoteView({ note, struck = 0, symbols }) {
	return /* @__PURE__ */ jsx("span", {
		className: "guchopa-note",
		"aria-hidden": "true",
		children: handsOf(note | struck).map((hand) => /* @__PURE__ */ jsx("span", {
			className: "guchopa-hand",
			"data-hand": hand,
			"data-struck": (struck & maskOf(hand)) !== 0 || void 0,
			children: symbols.hands[hand].render()
		}, hand))
	});
});
// players/guchopa/components/CellView.tsx
/** One cell of the board. */
var CellView = memo(function CellView({ row, col, hand, ghost, note, struck = 0, given, selected, tabbable, flagged, conflict, highlight, assumed = false, ordinal = null, label, inert = false, symbols }) {
	const shown = hand ?? ghost;
	return /* @__PURE__ */ jsxs("div", {
		role: inert ? void 0 : "gridcell",
		className: "guchopa-cell",
		tabIndex: inert ? void 0 : tabbable ? 0 : -1,
		"aria-label": inert ? void 0 : label,
		"aria-readonly": !inert && given || void 0,
		"aria-invalid": !inert && (flagged || conflict && !given) || void 0,
		"data-row": row,
		"data-col": col,
		"data-given": given || void 0,
		"data-selected": selected || void 0,
		"data-flagged": flagged || void 0,
		"data-conflict": conflict || void 0,
		"data-highlight": highlight ?? void 0,
		"data-assumed": assumed || void 0,
		style: customProperties({ "--guchopa-wave": row + col }),
		children: [
			shown !== null && /* @__PURE__ */ jsx("span", {
				className: "guchopa-hand",
				"data-hand": shown,
				"data-ghost": hand === null || void 0,
				children: symbols.hands[shown].render()
			}, shown),
			shown === null && (note | struck) !== 0 && /* @__PURE__ */ jsx(NoteView, {
				note,
				struck,
				symbols
			}),
			ordinal !== null && /* @__PURE__ */ jsx("span", {
				className: "guchopa-cell-number",
				"aria-hidden": "true",
				children: ordinal
			}),
			assumed && /* @__PURE__ */ jsx("span", {
				className: "guchopa-cell-assumed",
				"aria-hidden": "true",
				children: /* @__PURE__ */ jsx("svg", {
					viewBox: "0 0 16 16",
					children: /* @__PURE__ */ jsx("path", {
						d: "M5.4 6.2a2.6 2.6 0 1 1 4 2.2c-.9.6-1.4 1-1.4 1.7M8 12.4v.1",
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "2",
						strokeLinecap: "round",
						strokeLinejoin: "round"
					})
				})
			}),
			flagged && /* @__PURE__ */ jsx("span", {
				className: "guchopa-cell-flag",
				"aria-hidden": "true",
				children: /* @__PURE__ */ jsx("svg", {
					viewBox: "0 0 16 16",
					children: /* @__PURE__ */ jsx("path", {
						d: "M8 3.6v5.2M8 11.9v.1",
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "2.2",
						strokeLinecap: "round"
					})
				})
			})
		]
	});
});
// players/guchopa/components/root.tsx
var InsideRoot = createContext(false);
/**
* The outer element of a component. It becomes the themed root of the player,
* the element that carries the class `guchopa-player` and the theme, unless
* it is rendered inside another root: then it inherits that theme and its
* own `theme` is ignored.
*/
function Root({ theme = "auto", className, children, ...rest }) {
	const nested = useContext(InsideRoot);
	return /* @__PURE__ */ jsx("div", {
		...rest,
		className: classNames(!nested && "guchopa-player", className),
		"data-theme": nested || theme === "auto" ? void 0 : theme,
		children: /* @__PURE__ */ jsx(InsideRoot, {
			value: true,
			children
		})
	});
}
// players/guchopa/components/view.ts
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
/** Moves the keyboard focus to an element and shows it as `show` does. */
function focusInView(element) {
	element?.focus({ preventScroll: true });
	show(element);
}
/** A `scroll-padding` in pixels. It can be a share of what scrolls, or `auto`. */
function pixels(padding, shown) {
	const value = Number.parseFloat(padding);
	if (Number.isNaN(value)) return 0;
	return padding.endsWith("%") ? shown * value / 100 : value;
}
/**
* The view of what shows so many pixels of its content from `top` to `bottom`
* in the window, with the `scroll-padding` of an element.
*/
function viewIn(shown, styled, { top, bottom }) {
	const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(styled);
	const covered = pixels(scrollPaddingTop, shown) + pixels(scrollPaddingBottom, shown);
	const height = Math.min(shown, window.innerHeight);
	return {
		height,
		free: covered < height / 2 ? height - covered : height,
		top: Math.max(0, top),
		bottom: Math.min(bottom, window.innerHeight)
	};
}
/** What an element lies in on the page. In a shadow tree that can be an element outside of it. */
function parentOf(element) {
	const root = element.getRootNode();
	const host = root instanceof ShadowRoot ? root.host : null;
	return element.assignedSlot ?? element.parentElement ?? host;
}
/** Whether an element lies in another one on the page, or is that one. */
function liesIn$1(element, other) {
	for (let around = element; around !== null; around = parentOf(around)) if (around === other) return true;
	return false;
}
/** The boxes around an element whose overflow is their own, from the inside to the outside. */
function boxesAround(element) {
	const { documentElement: page, body } = document;
	const boxes = [];
	for (let box = parentOf(element); box !== null && box !== page; box = parentOf(box)) {
		if (box === body && getComputedStyle(page).overflow === "visible") break;
		boxes.push(box);
	}
	return boxes;
}
/** Whether a box can be scrolled by hand, up or down. One that has grown with its content cannot. */
function scrolls(box) {
	const { overflowY } = getComputedStyle(box);
	return (overflowY === "auto" || overflowY === "scroll") && box.scrollHeight > box.clientHeight;
}
/**
* Whether a box has a fixed place in the window, so that nothing around it
* scrolls it. In an element that has a `transform`, for example, the position
* `fixed` means a place in that element, and the box scrolls with it. The
* browser names that element as the parent for offsets; of a box with a place
* in the window it names none, or the body.
*/
function isFixed(box) {
	if (getComputedStyle(box).position !== "fixed") return false;
	const { offsetParent } = box;
	return offsetParent === null || offsetParent === document.body;
}
/**
* The view that an element is in: that of the nearest box around it that
* scrolls, or else that of the window. To learn what is going to scroll once
* the content has grown, make it grow first.
*/
function viewOf(element) {
	for (const box of boxesAround(element)) {
		if (scrolls(box)) return viewIn(box.clientHeight, box, box.getBoundingClientRect());
		if (isFixed(box)) break;
	}
	const { innerHeight } = window;
	return viewIn(innerHeight, document.documentElement, {
		top: 0,
		bottom: innerHeight
	});
}
/**
* Whether the lower end of an element could be scrolled to if the element
* were so many pixels high. It could on every page that scrolls, however long
* that page is for other reasons, but not in a box that has a fixed place or
* cuts off what is too much.
*/
function inReach(element, height) {
	const lowest = element.getBoundingClientRect().top + height;
	for (const box of boxesAround(element)) {
		if (scrolls(box)) return true;
		if (isFixed(box)) return false;
		const { overflowY } = getComputedStyle(box);
		if (overflowY === "clip" && lowest > box.getBoundingClientRect().bottom) return false;
		if (overflowY === "hidden" && height > box.clientHeight) return false;
	}
	return true;
}
/**
* How many pixels of the window a pixel of the layout takes in an element. A
* host can draw the player larger or smaller than it is laid out, as with a
* scale in the `transform` of a dialog.
*/
function scaleOf(element) {
	const drawn = element.getBoundingClientRect().height;
	const laidOut = element.offsetHeight;
	if (drawn === 0 || laidOut === 0 || Math.abs(drawn - laidOut) < 1) return 1;
	return drawn / laidOut;
}
/** Remembers where a box is scrolled to or, without a box, the window. */
function placeIn(box) {
	const scroller = box ?? document.scrollingElement;
	const shown = box?.clientHeight ?? window.innerHeight;
	const scrolled = () => scroller?.scrollTop ?? window.scrollY;
	/** How far down the content the page can be scrolled. */
	const end = () => (scroller ?? document.documentElement).scrollHeight - shown;
	const top = scrolled();
	const [fromEnd, away] = top < 0 ? [true, 1] : [false, 0];
	const place = fromEnd ? end() + top : top;
	const goal = () => fromEnd ? place - end() : place;
	const beyond = () => place + away - end();
	const lost = () => fromEnd && scrolled() !== goal();
	const goBack = () => {
		(scroller ?? window).scrollTo({
			top: goal(),
			behavior: "instant"
		});
		return fromEnd ? beyond() : place - scrolled();
	};
	return {
		beyond,
		lost,
		goBack
	};
}
/**
* Remembers where the page around an element is scrolled to: every box that
* is scrolled at all, from the inside to the outside, and the window. The
* nearest one alone would not do: a box that hides what sticks out of it often
* has a few pixels to scroll, which only `show` ever does, and it is the page
* around it that has to stay.
*/
function placesAround(element) {
	return [...boxesAround(element).filter(({ scrollTop }) => scrollTop !== 0).map((box) => placeIn(box)), placeIn()];
}
/**
* Does something that makes the page around an element longer for a moment.
* A list that starts at its end can lose its place by that and is scrolled
* back. Everything else is left to the browser: it holds the place of a page
* that starts at its top, and it also remembers where that was before the
* window got too high for it, but only until a script scrolls the page.
*/
function keepPlace(element, change) {
	const places = placesAround(element);
	change();
	for (const place of places) if (place.lost()) place.goBack();
}
/**
* Shows an element that the page may end too early for. Where it does, room
* is left under the content, at most as much as is given and as little as it
* takes: `leave` gets all that is to be there, in pixels.
*
* Only the page itself can say how little that is. What scrolls need not get
* longer by the room, as when the player stands in a dialog with a fixed
* place over the page, or not by all of it, as on a page that is zoomed. So
* the page has to come back to its place without any room first, which is the
* end of it wherever room would change nothing. Of the boxes that are scrolled
* and the window, the room is for the first one that does not come back. Then
* comes a guess, since a content that is lower than what shows it does not
* tell how much lower it is, and the guess is put right a few times at most.
* When the place is still out of reach, no room is left.
*/
function showWithRoom(element, room, leave) {
	show(element);
	const first = placesAround(element);
	leave(room);
	for (const place of first) place.goBack();
	show(element);
	const places = placesAround(element);
	const guesses = places.map((place) => Math.max(0, Math.ceil(room + place.beyond())));
	/** Goes back with so much room, everywhere. Returns how much of the way is missing in each place. */
	const goBackWith = (tried) => {
		leave(tried);
		return places.map((place) => place.goBack());
	};
	const at = goBackWith(0).findIndex((short) => short >= 1);
	const place = places[at];
	if (place === void 0) return;
	let left = guesses[at] ?? 0;
	/** Tries so much room: how much more it takes or, below zero, how much of it is not needed. */
	const missing = (tried) => {
		const short = goBackWith(tried)[at] ?? 0;
		return short >= 1 ? Math.ceil(short) : Math.min(0, Math.ceil(place.beyond()));
	};
	let more = missing(left);
	for (let tries = 0; tries < 3 && more !== 0; tries += 1) {
		left += more;
		more = missing(left);
	}
	if (more > 0) goBackWith(0);
}
// players/guchopa/components/sideways.ts
/** What is shown of the board beside the columns that the frame scrolls to, in CSS pixels. */
var MARGIN = 8;
function columnsOf(cells) {
	if (cells.length === 0) return [];
	const columns = cells.map(({ col }) => col);
	return [{
		first: Math.min(...columns),
		last: Math.max(...columns)
	}];
}
/**
* The columns that a highlight is about, best choice first: those of
* everything that it marks, and those of the cells that are about to change.
* A row that it tints goes through all columns and asks for none of them.
*/
function markedColumns({ lines = [], cells = [], edges = [], groups = [], targets = [] }) {
	const tinted = lines.flatMap((line) => "col" in line ? [{
		row: 0,
		col: line.col
	}] : []);
	const joined = edges.flatMap(({ row, col, dir }) => dir === "right" ? [{
		row,
		col
	}, {
		row,
		col: col + 1
	}] : [{
		row,
		col
	}]);
	return [...columnsOf([
		...tinted,
		...cells,
		...joined,
		...groups.flat(),
		...targets
	]), ...columnsOf(targets)];
}
/**
* How far the frame has to scroll to show some columns as a whole: to the
* right, or to the left when the way is negative. `Infinity` when it is too
* narrow for them.
*/
function wayTo(frame, { first, last }) {
	const { left: edge } = frame.getBoundingClientRect();
	const cellIn = (col) => elementOfCell(frame, {
		row: 0,
		col
	});
	const [start, end] = [cellIn(first), cellIn(last)];
	if (start === null || end === null) return 0;
	const before = cellIn(first - 1) === null ? 0 : MARGIN;
	const behind = cellIn(last + 1) === null ? 0 : MARGIN;
	const from = start.getBoundingClientRect().left - edge - before;
	const to = end.getBoundingClientRect().right - edge + behind;
	const room = frame.clientWidth;
	if (to - from > room) return 1e400;
	if (from < 0) return from;
	return Math.max(to - room, 0);
}
/** Whether the board is wider than what its frame shows of it. */
function isWider(frame) {
	return frame.scrollWidth > frame.clientWidth;
}
/**
* Scrolls the frame of a board sideways, as little as it takes, to the first
* of the choices that it can show as a whole. It leaves the page around it
* where it is, and does nothing where the whole board is in view.
*/
function showColumns(frame, choices) {
	if (!isWider(frame)) return;
	const way = choices.map((columns) => wayTo(frame, columns)).find(Number.isFinite);
	if (way !== void 0 && way !== 0) frame.scrollLeft += way;
}
/**
* Scrolls the frame of a board sideways to some cells, as `showColumns` does:
* to all of them, or else to the one that is nearest to what is in view, so
* that the frame stays where it is when it shows one of them already.
*/
function showCells(frame, cells) {
	if (!isWider(frame)) return;
	const nearest = [...new Set(cells.map(({ col }) => col))].map((col) => ({
		first: col,
		last: col
	})).sort((a, b) => Math.abs(wayTo(frame, a)) - Math.abs(wayTo(frame, b)));
	showColumns(frame, [...columnsOf(cells), ...nearest]);
}
/**
* Scrolls the page to an element as `show` does. When it is a cell, the page
* scrolls to the height of the cell, and the frame of its board does not
* scroll sideways to it.
*/
function showAtHeight(element) {
	const frame = element.closest(".guchopa-board-frame");
	const place = frame?.scrollLeft ?? 0;
	show(element);
	if (frame !== null) frame.scrollLeft = place;
}
// players/guchopa/components/SignView.tsx
/**
* The strokes of every sign in a 16 by 16 box. The win signs open towards the
* winning cell, so they are drawn differently on the two kinds of edges.
*/
var STROKES = {
	right: {
		same: "M4.1 5.9h7.8M4.1 10.1h7.8",
		differ: "M4.7 4.7l6.6 6.6M11.3 4.7l-6.6 6.6",
		"first-wins": "M5.9 3.9 10.6 8l-4.7 4.1",
		"second-wins": "M10.1 3.9 5.4 8l4.7 4.1"
	},
	down: {
		same: "M4.1 5.9h7.8M4.1 10.1h7.8",
		differ: "M4.7 4.7l6.6 6.6M11.3 4.7l-6.6 6.6",
		"first-wins": "M3.9 5.9 8 10.6l4.1-4.7",
		"second-wins": "M3.9 10.1 8 5.4l4.1 4.7"
	}
};
/**
* A sign, drawn as a small badge that is centred on the border between the
* two cells it joins. It is decoration for assistive technology: the labels
* of the two cells describe it.
*/
var SignView = memo(function SignView({ row, col, dir, sign, broken, highlighted }) {
	const position = dir === "right" ? {
		"--guchopa-x": col + 1,
		"--guchopa-y": row + .5
	} : {
		"--guchopa-x": col + .5,
		"--guchopa-y": row + 1
	};
	return /* @__PURE__ */ jsx("span", {
		className: "guchopa-sign",
		"data-row": row,
		"data-col": col,
		"data-dir": dir,
		"data-sign": sign,
		"data-broken": broken || void 0,
		"data-highlight": highlighted || void 0,
		style: customProperties(position),
		children: /* @__PURE__ */ jsx("svg", {
			viewBox: "0 0 16 16",
			children: /* @__PURE__ */ jsx("path", {
				d: STROKES[dir][sign],
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "2.3",
				strokeLinecap: "round",
				strokeLinejoin: "round"
			})
		})
	});
});
// players/guchopa/components/Board.tsx
function relation(sign, isFirst) {
	if (sign === "same" || sign === "differ") return sign;
	return sign === "first-wins" === isFirst ? "wins" : "loses";
}
/** The signs around a cell, from its own point of view: left, right, above, below. */
function signsOf(puzzle, { row, col }) {
	return [
		[
			"left",
			{
				row,
				col: col - 1,
				dir: "right"
			},
			false
		],
		[
			"right",
			{
				row,
				col,
				dir: "right"
			},
			true
		],
		[
			"above",
			{
				row: row - 1,
				col,
				dir: "down"
			},
			false
		],
		[
			"below",
			{
				row,
				col,
				dir: "down"
			},
			true
		]
	].flatMap(([neighbour, edge, isFirst]) => {
		const sign = signAt(puzzle, edge);
		return sign === null ? [] : [{
			relation: relation(sign, isFirst),
			neighbour
		}];
	});
}
/** The mask that holds some hands. */
function masksOf(hands) {
	return hands.reduce((mask, hand) => mask | maskOf(hand), 0);
}
function keysOf(cells) {
	return new Set(cells?.map(cellKey));
}
/**
* The smallest rectangle of cells that holds each group. A group without a
* cell has none, and groups with the same rectangle share one.
*/
function outlinesOf(groups) {
	const outlines = /* @__PURE__ */ new Map();
	for (const cells of groups ?? []) {
		if (cells.length === 0) continue;
		const row = Math.min(...cells.map((cell) => cell.row));
		const col = Math.min(...cells.map((cell) => cell.col));
		const rows = Math.max(...cells.map((cell) => cell.row)) - row + 1;
		const cols = Math.max(...cells.map((cell) => cell.col)) - col + 1;
		const key = `${row} ${col} ${rows} ${cols}`;
		outlines.set(key, {
			key,
			row,
			col,
			rows,
			cols
		});
	}
	return [...outlines.values()];
}
/**
* The board of a puzzle: an accessible grid of cells with the signs drawn on
* the borders between them. The board only displays what it is given and
* reports taps and focus; `Player` adds the game around it. With
* `interactive={false}` it is a picture of a board and reports nothing.
*
* The cells grow with the width the board is given, up to
* `--guchopa-cell-max`. Where not even cells of `--guchopa-cell-min` fit, the
* board scrolls sideways in its frame.
*/
function Board({ puzzle, cells = puzzle.givens, notes, selected = null, flagged, marks, highlight, solved = false, celebrate = true, interactive = true, label, symbols = handSymbols, messages = defaultMessages, theme, className, describedBy, onCellTap, onCellFocus, ref }) {
	const { size } = puzzle;
	const frame = useRef(null);
	const grid = useRef(null);
	useImperativeHandle(ref, () => ({ focusCell(cell, options) {
		if (grid.current !== null) elementOfCell(grid.current, cell)?.focus(options);
	} }), []);
	useLayoutEffect(() => {
		if (highlight === void 0 || frame.current === null) return;
		showColumns(frame.current, markedColumns(highlight));
	}, [highlight]);
	const seen = useRef(null);
	useLayoutEffect(() => {
		const edited = seen.current !== null && seen.current !== cells;
		seen.current = cells;
		if (edited || flagged === void 0 || frame.current === null) return;
		showCells(frame.current, flagged);
	}, [cells, flagged]);
	const signs = useMemo(() => allEdges(size).flatMap((edge) => {
		const sign = signAt(puzzle, edge);
		return sign === null ? [] : [{
			edge,
			sign,
			key: edgeKey(edge)
		}];
	}), [puzzle, size]);
	const signsByCell = useMemo(() => Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, col) => signsOf(puzzle, {
		row,
		col
	}))), [puzzle, size]);
	const flaggedCells = keysOf(flagged);
	const conflictCells = keysOf(marks?.cells);
	const brokenEdges = new Set(marks?.edges.map(edgeKey));
	const lineCellKeys = keysOf(highlight?.lines?.flatMap((line) => lineCells(line, size)));
	const ordinals = /* @__PURE__ */ new Map();
	for (const line of highlight?.lines ?? []) lineCells(line, size).forEach((cell, position) => {
		const key = cellKey(cell);
		const counted = handAt(cells, cell) === null && !ordinals.has(key);
		ordinals.set(key, counted ? position + 1 : null);
	});
	const emphasised = keysOf(highlight?.cells);
	const targets = keysOf(highlight?.targets);
	const highlightedEdges = new Set(highlight?.edges?.map(edgeKey));
	const outlines = outlinesOf(highlight?.groups);
	const ghosts = /* @__PURE__ */ new Map();
	/** The hands to cross out in every cell, as masks. */
	const struck = /* @__PURE__ */ new Map();
	const strike = (cell, mask) => {
		struck.set(cellKey(cell), (struck.get(cellKey(cell)) ?? 0) | mask);
	};
	for (const { kind, cell, hand } of highlight?.ghosts ?? []) if (kind === "place") ghosts.set(cellKey(cell), hand);
	else strike(cell, maskOf(hand));
	const candidates = /* @__PURE__ */ new Map();
	for (const { cell, hands, struck: out = [] } of highlight?.candidates ?? []) {
		candidates.set(cellKey(cell), masksOf(hands));
		strike(cell, masksOf(out));
	}
	const assumedKey = highlight?.assumed && cellKey(highlight.assumed);
	/** What an empty cell with the given note draws small: the hands, those crossed out, and a ghost. */
	const contentOf = (key, note) => {
		const out = struck.get(key) ?? 0;
		const shown = candidates.get(key);
		if (shown !== void 0) return {
			note: shown,
			struck: out,
			ghost: null
		};
		return {
			note: note === 0 && out !== 0 ? allHands(puzzle.rules) : note,
			struck: out,
			ghost: ghosts.get(key) ?? null
		};
	};
	const highlightOf = (key) => {
		if (targets.has(key)) return "target";
		if (emphasised.has(key)) return "cell";
		return lineCellKeys.has(key) ? "line" : null;
	};
	const taps = tapHandlers((event) => event.target.closest(".guchopa-cell"), (element) => {
		const cell = cellOfElement(element);
		if (cell !== null) onCellTap?.(cell);
	});
	const handleFocus = (event) => {
		const cell = cellOfElement(event.target);
		if (cell !== null) onCellFocus?.(cell);
	};
	const tabStop = selected ?? {
		row: 0,
		col: 0
	};
	const indices = Array.from({ length: size }, (_, index) => index);
	const name = label ?? messages.boardLabel(size);
	return /* @__PURE__ */ jsx(Root, {
		ref: frame,
		theme,
		className: classNames("guchopa-board-frame", className),
		children: /* @__PURE__ */ jsxs("div", {
			className: "guchopa-board",
			role: interactive ? void 0 : "img",
			"aria-label": interactive ? void 0 : name,
			"aria-describedby": interactive ? void 0 : describedBy,
			"data-solved": solved || void 0,
			"data-celebrating": solved && celebrate || void 0,
			"data-static": !interactive || void 0,
			style: customProperties({ "--guchopa-n": size }),
			children: [
				/* @__PURE__ */ jsx("div", {
					ref: grid,
					className: "guchopa-grid",
					role: interactive ? "grid" : void 0,
					"aria-label": interactive ? name : void 0,
					"aria-describedby": interactive ? describedBy : void 0,
					"aria-hidden": !interactive || void 0,
					onFocus: interactive ? handleFocus : void 0,
					...interactive ? taps : {},
					children: indices.map((row) => /* @__PURE__ */ jsx("div", {
						className: "guchopa-row",
						role: interactive ? "row" : void 0,
						children: indices.map((col) => {
							const cell = {
								row,
								col
							};
							const key = cellKey(cell);
							const hand = handAt(cells, cell);
							const note = hand === null ? notes?.[row]?.[col] ?? 0 : 0;
							const content = contentOf(key, note);
							const given = handAt(puzzle.givens, cell) !== null;
							const description = {
								row,
								col,
								hand: hand === null ? null : symbols.hands[hand].label,
								candidates: handsOf(note).map((item) => symbols.hands[item].label),
								given,
								flagged: flaggedCells.has(key),
								conflict: conflictCells.has(key),
								signs: signsByCell[row]?.[col] ?? []
							};
							return /* @__PURE__ */ jsx(CellView, {
								row,
								col,
								hand,
								ghost: content.ghost,
								note: content.note,
								struck: content.struck,
								given,
								selected: selected?.row === row && selected.col === col,
								tabbable: tabStop.row === row && tabStop.col === col,
								flagged: description.flagged,
								conflict: description.conflict,
								highlight: highlightOf(key),
								assumed: key === assumedKey,
								ordinal: ordinals.get(key) ?? null,
								label: messages.cellLabel(description),
								inert: !interactive,
								symbols
							}, col);
						})
					}, row))
				}),
				outlines.length > 0 && /* @__PURE__ */ jsx("div", {
					className: "guchopa-groups",
					"aria-hidden": "true",
					children: outlines.map(({ key, row, col, rows, cols }) => /* @__PURE__ */ jsx("span", {
						className: "guchopa-group",
						style: customProperties({
							"--guchopa-x": col,
							"--guchopa-y": row,
							"--guchopa-w": cols,
							"--guchopa-h": rows
						})
					}, key))
				}),
				/* @__PURE__ */ jsx("div", {
					className: "guchopa-signs",
					"aria-hidden": "true",
					children: signs.map(({ edge, sign, key }) => /* @__PURE__ */ jsx(SignView, {
						row: edge.row,
						col: edge.col,
						dir: edge.dir,
						sign,
						broken: brokenEdges.has(key),
						highlighted: highlightedEdges.has(key)
					}, key))
				})
			]
		})
	});
}
// players/guchopa/components/Modal.tsx
/**
* Closes a dialog on Escape. The browser would do that as well, but it does
* not mark the key as used, and code of the host that closes something of its
* own on Escape could not tell that this one was for the dialog.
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
		return [...dialog.ownerDocument.querySelectorAll("dialog:modal")].some((other) => !liesIn$1(dialog, other) && !liesIn$1(other, dialog));
	} catch {
		return false;
	}
}
/**
* A modal dialog, built on the native `<dialog>`: the browser keeps the
* focus inside and gives it back afterwards. The Escape key closes it.
* Render it while the dialog is open and remove it in `onClose`.
*/
function Modal({ labelledBy, describedBy, initialFocus, onClose, className, children, ref }) {
	const dialog = useRef(null);
	const closedByCleanup = useRef(false);
	useImperativeHandle(ref, () => ({ close() {
		dialog.current?.close();
	} }), []);
	useEffect(() => {
		const element = dialog.current;
		if (element === null) return;
		element.showModal();
		initialFocus?.current?.focus();
		const { body } = element.ownerDocument;
		const handleBodyKey = (event) => {
			if (event.target === body && !isCovered(element)) closeOnEscape(element, event);
		};
		body.addEventListener("keydown", handleBodyKey);
		return () => {
			body.removeEventListener("keydown", handleBodyKey);
			if (!element.open) return;
			closedByCleanup.current = true;
			element.close();
		};
	}, [initialFocus]);
	const handleClose = () => {
		if (closedByCleanup.current) {
			closedByCleanup.current = false;
			return;
		}
		onClose();
	};
	const pressedBackdrop = useRef(false);
	const handlePointerDown = (event) => {
		pressedBackdrop.current = event.target === event.currentTarget;
	};
	const handleClick = (event) => {
		const began = pressedBackdrop.current;
		pressedBackdrop.current = false;
		if (began && event.target === event.currentTarget) dialog.current?.close();
	};
	return /* @__PURE__ */ jsx("dialog", {
		ref: dialog,
		className: classNames("guchopa-dialog", className),
		"aria-labelledby": labelledBy,
		"aria-describedby": describedBy,
		onClose: handleClose,
		onKeyDown: (event) => {
			closeOnEscape(event.currentTarget, event);
		},
		onPointerDown: handlePointerDown,
		onClick: handleClick,
		children
	});
}
// players/guchopa/components/HowToPlay.tsx
/**
* A modal dialog that explains a game: its rules, each with a small picture
* of a board, how hands are entered, with three hands also how notes are
* written, and what the buttons for help do. Render it while it is open and
* remove it in `onClose`.
*/
function HowToPlay({ rules, checks = true, hints = true, liveFeedback = true, symbols = handSymbols, messages = defaultMessages, theme, onClose }) {
	const modal = useRef(null);
	const body = useRef(null);
	const titleId = useId();
	const { help } = messages;
	const hands = handsInPlay(rules).map((hand) => symbols.hands[hand].label);
	const threeHands = rules.hands === 3;
	return /* @__PURE__ */ jsx(Root, {
		theme,
		className: "guchopa-help-root",
		children: /* @__PURE__ */ jsxs(Modal, {
			ref: modal,
			className: classNames("guchopa-help", threeHands && "guchopa-help-three"),
			labelledBy: titleId,
			initialFocus: body,
			onClose,
			children: [
				/* @__PURE__ */ jsx("h2", {
					id: titleId,
					className: "guchopa-dialog-title guchopa-help-title",
					children: help.title
				}),
				/* @__PURE__ */ jsxs("div", {
					ref: body,
					className: "guchopa-help-body",
					tabIndex: 0,
					children: [
						/* @__PURE__ */ jsx("p", { children: help.goal(hands) }),
						/* @__PURE__ */ jsx("h3", {
							className: "guchopa-help-heading",
							children: help.rulesTitle
						}),
						/* @__PURE__ */ jsx("ol", {
							className: "guchopa-help-rules",
							children: helpRules(rules, symbols, messages).map(({ id, text, picture }) => /* @__PURE__ */ jsxs("li", {
								className: "guchopa-help-rule",
								children: [/* @__PURE__ */ jsx("p", { children: text }), /* @__PURE__ */ jsxs("figure", {
									className: "guchopa-help-picture",
									children: [/* @__PURE__ */ jsx(Board, {
										className: "guchopa-help-board",
										puzzle: picture.puzzle,
										cells: picture.cells,
										marks: picture.marks,
										interactive: false,
										label: picture.caption,
										symbols,
										messages
									}), /* @__PURE__ */ jsx("figcaption", {
										"aria-hidden": "true",
										children: picture.caption
									})]
								})]
							}, id))
						}),
						/* @__PURE__ */ jsx("h3", {
							className: "guchopa-help-heading",
							children: help.playTitle
						}),
						/* @__PURE__ */ jsx("p", { children: threeHands ? help.select : help.tap(hands) }),
						/* @__PURE__ */ jsx("p", { children: help.givens }),
						threeHands && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("p", { children: help.notes(hands) }), /* @__PURE__ */ jsx("p", { children: help.autoCandidates })] }),
						/* @__PURE__ */ jsxs("p", { children: [help.keyboard(hands), threeHands && /* @__PURE__ */ jsxs(Fragment$1, { children: [messages.sentenceGap, help.notesKeyboard] })] }),
						(liveFeedback || checks || hints) && /* @__PURE__ */ jsx("h3", {
							className: "guchopa-help-heading",
							children: help.assistTitle
						}),
						liveFeedback && /* @__PURE__ */ jsx("p", { children: help.liveFeedback }),
						checks && /* @__PURE__ */ jsx("p", { children: help.check }),
						hints && /* @__PURE__ */ jsxs("p", { children: [help.hint, threeHands && /* @__PURE__ */ jsxs(Fragment$1, { children: [messages.sentenceGap, help.hintNotes] })] })
					]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "guchopa-dialog-actions guchopa-help-actions",
					children: /* @__PURE__ */ jsx(Button, {
						variant: "primary",
						onPress: () => {
							modal.current?.close();
						},
						children: help.close
					})
				})
			]
		})
	});
}
// players/guchopa/engine/equal.ts
/**
* Whether two JSON values are the same: equal numbers, strings and so on,
* lists with the same items in the same order, and objects with the same
* keys and values. The order of the keys of an object does not matter, as
* it is no part of the engine contract.
*/
function sameValue(a, b) {
	if (a === b) return true;
	if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
	if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, index) => sameValue(item, b[index]));
	const first = Object.entries(a);
	const second = new Map(Object.entries(b));
	return first.length === second.size && first.every(([key, value]) => second.has(key) && sameValue(value, second.get(key)));
}
// players/guchopa/hint/frame.ts
function unsupported(what) {
	throw new Error(`guchopa: hints do not cover ${what}`);
}
/** What the messages call a technique, and what they say about it. */
function described(technique, { hints }) {
	return Object.hasOwn(hints.technique, technique) ? hints.technique[technique] : unsupported(`the technique ${technique}`);
}
function lineOfEdge(edge) {
	return edge.dir === "right" ? { row: edge.row } : { col: edge.col };
}
/** Whether a cell belongs to a line. */
function liesIn(line, cell) {
	return "row" in line ? line.row === cell.row : line.col === cell.col;
}
/** The position of a cell in its line. */
function positionIn(line, cell) {
	return "row" in line ? cell.col : cell.row;
}
/**
* Cells or edges of a line in the order of the line. An engine gives them
* in this order already; the texts name cells from the left or from the
* top and do not rely on it.
*/
function inOrder(line, items) {
	return [...items].sort((a, b) => positionIn(line, a) - positionIn(line, b));
}
/** A list without the entries that repeat an earlier one. */
function distinct(items, key) {
	const seen = /* @__PURE__ */ new Set();
	return items.filter((item) => {
		const known = seen.has(key(item));
		seen.add(key(item));
		return !known;
	});
}
/**
* A highlight in which no list names a cell, a sign, a line, a group or a
* hand in a cell twice: two witnesses of a reason can share a sign, and
* each of them brings it along.
*/
function withoutRepeats(highlight) {
	const { lines, cells, edges, groups, targets, ghosts, ...rest } = highlight;
	return {
		...lines ? { lines: distinct(lines, (line) => JSON.stringify(line)) } : {},
		...cells ? { cells: distinct(cells, cellKey) } : {},
		...edges ? { edges: distinct(edges, edgeKey) } : {},
		...groups ? { groups: distinct(groups, (group) => group.map(cellKey).join(" ")) } : {},
		...targets ? { targets: distinct(targets, cellKey) } : {},
		...ghosts ? { ghosts: distinct(ghosts, (ghost) => JSON.stringify(ghost)) } : {},
		...rest
	};
}
/** A copy of a board with the hands of some placements on it. */
function withHands(board, actions) {
	const copy = board.map((row) => [...row]);
	for (const { cell, hand } of actions) {
		const row = copy[cell.row];
		if (row !== void 0 && cell.col in row) row[cell.col] = hand;
	}
	return copy;
}
// players/guchopa/engine/deductions.ts
/**
* Splits a what-if chain into its deductions: the runs of consecutive
* implications with the same round and the same reason. A deduction is one
* instance of a technique, which can give several cells; the number of the
* deductions is the length of the chain as the solver counts it, and a hint
* tells each of them once, for all of its cells.
*
* Two implications have the same reason when their reasons are the same
* value, whatever the order of the keys.
*/
function deductionsOf(chain) {
	const deductions = [];
	for (const implication of chain) {
		const run = deductions.at(-1);
		if (run?.[0].round === implication.round && sameValue(run[0].reason, implication.reason)) run.push(implication);
		else deductions.push([implication]);
	}
	return deductions;
}
// players/guchopa/hint/chain.ts
/**
* Goes through the moves of a what-if on the board that the hint was computed
* on and works out what the board of every frame shows.
*
* The moves of one round all start from the board at the end of the round
* before, and the reason of a move is true of that board: a cell that it
* calls empty may be filled by an earlier move of its round. So the frame of
* a move leaves out the hands that its own round has filled in so far, as far
* as the reason would read wrongly with them, which `disturbs` tells, and
* says so. They are back with the next frame that they do not disturb. A cell
* that the move fills itself after an earlier move of its round, which is a
* conflict in the making, shows the hand of this move, and the frame says that
* the cell is empty on the board that the move follows from.
*/
function tellMoves(cells, assumption, moves, disturbs) {
	const ghosts = [assumption];
	/** The hands of the round that is being told, each with the number of its move. */
	let found = [];
	/** The board that the moves of the round follow from: the assumption and the rounds before. */
	let before = withHands(cells, ghosts);
	return moves.map((move, index) => {
		const { round, reason, actions } = move;
		if (moves[index - 1]?.round !== round) {
			found = [];
			before = withHands(cells, ghosts);
		}
		const own = new Set(actions.map(({ cell }) => cellKey(cell)));
		const filled = (wanted) => {
			const fills = found.filter(({ action }) => wanted(action));
			return {
				cells: [...new Map(fills.map(({ action: { cell } }) => [cellKey(cell), cell])).values()].sort((a, b) => a.row - b.row || a.col - b.col),
				steps: new Set(fills.map((fill) => fill.move)).size
			};
		};
		const refilled = filled(({ cell }) => own.has(cellKey(cell)));
		const hidden = filled((action) => !own.has(cellKey(action.cell)) && disturbs(reason, action));
		const away = new Set([...hidden.cells, ...refilled.cells].map(cellKey));
		const told = {
			...move,
			hidden,
			refilled,
			shown: withHands(before, found.flatMap(({ action }) => away.has(cellKey(action.cell)) ? [] : [action])),
			ghosts: [...ghosts.filter(({ cell }) => !away.has(cellKey(cell))), ...actions]
		};
		ghosts.push(...actions);
		found.push(...actions.map((action) => ({
			action,
			move: index
		})));
		return told;
	});
}
// players/guchopa/hint/three-hands.ts
var HANDS = handsInPlay({ hands: 3 });
function chainReason(reason) {
	switch (reason.kind) {
		case "sign":
		case "last-hand":
		case "last-place": return reason;
		default: return unsupported(`a ${reason.kind} inside a what-if of the three-hand game`);
	}
}
function simpleReason(reason) {
	switch (reason.kind) {
		case "line-count":
		case "hand-fit":
		case "line-fit": return reason;
		default: return chainReason(reason);
	}
}
/** Whether an exclusion is told on the way of another one: a hand that the other one forces and rules out. */
function liesOnWay(item, other) {
	let { why } = other;
	while (why.kind === "linked") {
		if (sameCell(why.via, item.cell) && why.hand === item.hand && sameValue(why.why, item.why)) return true;
		({why} = why);
	}
	return false;
}
/** Whether a reason reads wrongly on a board that holds `action` although it was found without it. */
function disturbs$1(reason, { cell, hand }) {
	/** Whether an exclusion calls the cell empty or counts the hand in a line of the cell. */
	const touches = (item) => {
		const { why } = item;
		switch (why.kind) {
			case "noted":
			case "triple":
			case "differ": return false;
			case "quota": return hand === item.hand && liesIn(why.line, cell);
			case "pair-quota": return hand === item.hand && liesIn(why.line, cell) || edgeEnds(why.edge).some((end) => sameCell(end, cell));
			case "pair-capped": return edgeEnds(why.edge).some((end) => sameCell(end, cell));
			case "linked": return sameCell(why.via, cell) || touches({
				cell: why.via,
				hand: why.hand,
				why: why.why
			});
		}
	};
	switch (reason.kind) {
		case "sign": return false;
		case "last-hand": return reason.excluded.some(touches);
		case "last-place": return liesIn(reason.line, cell) || reason.blocked.some(touches);
	}
}
/**
* The hands to draw in cells: `base` as possible ones, and those of `out`
* crossed out, also in cells that are not in `base`.
*/
function draw(base, out) {
	const cells = new Map(base.map(({ cell, hands }) => [cellKey(cell), {
		cell,
		hands,
		struck: []
	}]));
	for (const { cell, hand } of out) {
		const known = cells.get(cellKey(cell)) ?? {
			cell,
			hands: [],
			struck: []
		};
		cells.set(cellKey(cell), {
			cell,
			hands: known.hands.filter((item) => item !== hand),
			struck: [...known.struck.filter((item) => item !== hand), hand].sort((a, b) => a - b)
		});
	}
	return [...cells.values()];
}
/** The builders of the frames of one hint. */
function frameBuilders$1({ puzzle, cells: boardCells, symbols, messages }) {
	const { hints } = messages;
	const { threeHands } = hints;
	const each = quota(puzzle.rules, puzzle.size);
	function name(hand) {
		return symbols.hands[hand].label;
	}
	const text = (item) => ({
		kind: "text",
		text: item
	});
	const concluded = (item) => ({
		kind: "conclusion",
		text: item
	});
	/** One text as a paragraph, several as a list, none as nothing. */
	const texts = (items) => {
		const [only] = items;
		if (only === void 0) return [];
		return items.length === 1 ? [text(only)] : [{
			kind: "list",
			items: [...items]
		}];
	};
	function handCount(line, hand, count) {
		return {
			line,
			hand: name(hand),
			count,
			quota: each
		};
	}
	function emptyCells(line, board) {
		return lineCells(line, puzzle.size).filter((cell) => handAt(board, cell) === null);
	}
	/** The other end of an edge and where it lies, seen from one of its ends. */
	function acrossFrom(edge, cell) {
		const [first, second] = edgeEnds(edge);
		const isFirst = sameCell(first, cell);
		if (edge.dir === "right") return isFirst ? {
			other: second,
			side: "right"
		} : {
			other: first,
			side: "left"
		};
		return isFirst ? {
			other: second,
			side: "below"
		} : {
			other: first,
			side: "above"
		};
	}
	/** What the cell behind a sign has to do with the hand of a cell. */
	function relationFrom(edge, cell) {
		const sign = signAt(puzzle, edge);
		switch (sign) {
			case "same": return "same";
			case "first-wins":
			case "second-wins": return sign === "first-wins" === sameCell(edgeEnds(edge)[0], cell) ? "loses" : "beats";
			default: return unsupported("a link without a sign that fixes a hand");
		}
	}
	function certificateOf(item) {
		const links = [];
		const out = [{
			cell: item.cell,
			hand: item.hand
		}];
		const cells = [];
		const edges = [];
		let { cell, hand, why } = item;
		while (why.kind === "linked") {
			links.push({
				cell: why.via,
				side: acrossFrom(why.edge, cell).side,
				relation: relationFrom(why.edge, cell),
				before: name(hand),
				hand: name(why.hand)
			});
			edges.push(why.edge);
			cells.push(why.via);
			out.push({
				cell: why.via,
				hand: why.hand
			});
			({via: cell, hand, why} = why);
		}
		const found = {
			item,
			links,
			out
		};
		switch (why.kind) {
			case "noted": return {
				...found,
				bar: {
					kind: "noted",
					hand: name(hand)
				},
				lines: [],
				cells: [...cells, cell],
				edges
			};
			case "quota": return {
				...found,
				bar: {
					kind: "quota",
					...handCount(why.line, hand, why.cells.length)
				},
				lines: [why.line],
				cells: [...cells, ...why.cells],
				edges
			};
			case "triple": {
				const [one, two] = why.cells;
				const line = one.row === two.row ? { row: one.row } : { col: one.col };
				const [first = one, second = two] = inOrder(line, why.cells);
				return {
					...found,
					bar: {
						kind: "triple",
						line,
						cells: [first, second],
						hand: name(hand)
					},
					lines: [line],
					cells: [
						...cells,
						first,
						second
					],
					edges
				};
			}
			case "differ": {
				const { other, side } = acrossFrom(why.edge, cell);
				return {
					...found,
					bar: {
						kind: "differ",
						neighbour: {
							cell: other,
							side
						},
						hand: name(hand)
					},
					lines: [],
					cells: [...cells, other],
					edges: [...edges, why.edge]
				};
			}
			case "pair-quota":
			case "pair-capped": {
				const { other, side } = acrossFrom(why.edge, cell);
				const line = lineOfEdge(why.edge);
				const placed = why.kind === "pair-quota" ? why.cells : [why.cap];
				const neighbour = {
					cell: other,
					side
				};
				return {
					...found,
					bar: why.kind === "pair-quota" ? {
						kind: "pair-quota",
						neighbour,
						...handCount(line, hand, why.cells.length)
					} : {
						kind: "pair-capped",
						neighbour,
						line,
						cap: why.cap,
						hand: name(hand)
					},
					out: [...out, {
						cell: other,
						hand
					}],
					lines: [line],
					cells: [
						...cells,
						other,
						...placed
					],
					edges: [...edges, why.edge]
				};
			}
		}
	}
	/** The text of an exclusion: one sentence or two, or for a longer way what goes into a list as well. */
	function toldAs({ item, links, bar }, about, cells = [item.cell]) {
		const parts = {
			cells,
			hand: name(item.hand),
			about,
			links,
			bar
		};
		if (links.length < 2) return [text(threeHands.excluded(parts))];
		return threeHands.excludedAlong(parts).map((item) => typeof item === "string" ? text(item) : {
			kind: "list",
			items: [...item]
		});
	}
	/** Whether an exclusion looks at the cell alone and through no sign. */
	function isNear({ links, bar }) {
		return links.length === 0 && bar.kind !== "pair-quota" && bar.kind !== "pair-capped";
	}
	/**
	* Sorts exclusions into frames: those that look at their cell alone
	* together, each of the others by itself. With `joined`, the first of
	* the others comes into the frame of the near ones, for a move of a what-if.
	*/
	function framed(certificates, joined) {
		const near = certificates.filter(isNear);
		const far = certificates.filter((item) => !isNear(item)).map((item) => [item]);
		if (near.length === 0) return far;
		const [first, ...others] = far;
		return joined && first !== void 0 ? [[...near, ...first], ...others] : [near, ...far];
	}
	/** Exclusions that say the same of several cells, together. */
	function alike(certificates) {
		const groups = [];
		for (const item of certificates) {
			const known = groups.find(([first]) => first !== void 0 && isNear(item) && sameValue(first.bar, item.bar));
			if (known === void 0) groups.push([item]);
			else known.push(item);
		}
		return groups;
	}
	/** The texts of the exclusions of one frame: the near ones as one list, then the far one. */
	function toldTogether(group, about) {
		const near = alike(group.filter(isNear)).flatMap((items) => {
			const [first] = items;
			return first === void 0 ? [] : toldAs(first, about, items.map(({ item }) => item.cell));
		});
		return [...texts(near.flatMap((piece) => piece.kind === "text" ? [piece.text] : [])), ...group.filter((item) => !isNear(item)).flatMap((item) => toldAs(item, about))];
	}
	/** What the frame of some exclusions marks besides the hands that it draws. */
	function marksOf(group) {
		const edges = group.flatMap((item) => item.edges);
		return {
			cells: group.flatMap(({ item, cells }) => [item.cell, ...cells]),
			...edges.length > 0 ? { edges } : {}
		};
	}
	/**
	* Goes through the hands of one cell that are out: a frame for each group
	* of exclusions, with the hands of the cell and more of them crossed out
	* from frame to frame.
	*/
	function handStages(cell, excluded, joined) {
		const sorted = [...excluded].sort((a, b) => a.hand - b.hand);
		const told = [];
		return framed(sorted.map(certificateOf), joined).map((group) => {
			told.push(...group.map(({ item }) => ({
				cell: item.cell,
				hand: item.hand
			})));
			return {
				pieces: toldTogether(group, { kind: "cell" }),
				highlight: {
					lines: group.flatMap((item) => item.lines),
					...marksOf(group),
					targets: [cell],
					candidates: draw([{
						cell,
						hands: HANDS
					}], [...told, ...group.flatMap((item) => item.out)])
				}
			};
		});
	}
	/**
	* Goes through the empty cells of a line that cannot take a hand, in the
	* same way: the hand is drawn in every empty cell of `board`. With
	* `joined` there is a stage also where no cell is blocked, for what else
	* the only frame of a move has to say.
	*/
	function placeStages({ line, hand, blocked }, board, joined) {
		const sorted = [...blocked].sort((a, b) => positionIn(line, a.cell) - positionIn(line, b.cell));
		const told = [];
		const groups = framed(sorted.map(certificateOf), joined);
		return (groups.length === 0 && joined ? [[]] : groups).map((group) => {
			told.push(...group.map(({ item }) => ({
				cell: item.cell,
				hand
			})));
			return {
				pieces: toldTogether(group, {
					kind: "place",
					line
				}),
				highlight: {
					lines: [line],
					...marksOf(group),
					candidates: draw(emptyCells(line, board).map((cell) => ({
						cell,
						hands: [hand]
					})), [...told, ...group.flatMap((item) => item.out)])
				}
			};
		});
	}
	/** The empty cells of a line that a list of blocked ones leaves. */
	function freeCells(line, blocked, board) {
		const out = new Set(blocked.map(({ cell }) => cellKey(cell)));
		return emptyCells(line, board).filter((cell) => !out.has(cellKey(cell)));
	}
	/** Puts texts before the pieces of the first stage and marks further cells with it. */
	function ledBy(stages, leads, cells) {
		return stages.map((stage, index) => index > 0 ? stage : {
			...stage,
			pieces: [...leads.map(text), ...stage.pieces],
			highlight: {
				...stage.highlight,
				cells: [...cells, ...stage.highlight.cells ?? []]
			}
		});
	}
	/** Actions of one kind grouped by hand, the cells of a group and the groups in the order of the line. */
	function byHand(line, actions, kind) {
		const sorted = actions.filter((action) => action.kind === kind).sort((a, b) => positionIn(line, a.cell) - positionIn(line, b.cell));
		return [...new Set(sorted.map(({ hand }) => hand))].map((hand) => ({
			hand: name(hand),
			cells: sorted.filter((action) => action.hand === hand).map(({ cell }) => cell)
		}));
	}
	function conclusionOf(line, actions) {
		return concluded(threeHands.conclusion({
			line,
			placements: byHand(line, actions, "place"),
			eliminations: byHand(line, actions, "eliminate")
		}));
	}
	/** The last stage of a step: the texts, and what the step does as a preview. */
	function ending(pieces, actions, highlight = {}) {
		return {
			pieces,
			highlight: {
				...highlight,
				targets: actions.map(({ cell }) => cell),
				ghosts: actions
			}
		};
	}
	/** The text of a sign with one filled end. */
	function signText({ edge, sign, from, hand }, to) {
		const line = lineOfEdge(edge);
		const cells = edgeEnds(edge);
		switch (sign) {
			case "same": return hints.sign({
				line,
				sign,
				cells,
				from,
				hand: name(hand)
			});
			case "first-wins":
			case "second-wins": return threeHands.winSign({
				line,
				cells,
				from,
				hand: name(hand),
				other: name(to),
				wins: sign === "first-wins" === sameCell(edgeEnds(edge)[0], from)
			});
			case "differ": return unsupported("a × sign that fixes a hand");
		}
	}
	function signStage(reason, actions) {
		const [action] = actions;
		if (action === void 0) return unsupported("a sign that fills no cell");
		const line = lineOfEdge(reason.edge);
		return ending([text(signText(reason, action.hand)), conclusionOf(line, actions)], actions, {
			lines: [line],
			cells: [reason.from],
			edges: [reason.edge]
		});
	}
	function lastHandStages(reason, actions) {
		const { cell, hand, excluded } = reason;
		const [first, second] = HANDS.filter((item) => item !== hand).map(name);
		if (first === void 0 || second === void 0) return unsupported("a cell of one hand");
		return [...ledBy(handStages(cell, excluded, false), [threeHands.handsOf(cell)], []), ending([text(threeHands.handLeft({ out: [first, second] })), concluded(threeHands.mustBe({
			cell,
			hand: name(hand)
		}))], actions)];
	}
	/** How many of a hand a line holds and needs. */
	function needsText(line, hand, count) {
		return threeHands.needs({
			...handCount(line, hand, count),
			need: each - count
		});
	}
	function lastPlaceStages(reason, actions) {
		const { line, hand, cells, blocked } = reason;
		const lead = needsText(line, hand, cells.length);
		const stages = placeStages(reason, boardCells, false);
		const free = freeCells(line, blocked, boardCells);
		return [...ledBy(stages, [lead], inOrder(line, cells)), ending([
			...stages.length === 0 ? [text(lead)] : [],
			text(threeHands.placesLeft({
				line,
				cells: free,
				hand: name(hand)
			})),
			conclusionOf(line, actions)
		], actions, {
			lines: [line],
			candidates: draw([], blocked.map(({ cell }) => ({
				cell,
				hand
			})))
		})];
	}
	/** The hands of a way by their names. */
	function named(state) {
		return state.hands.map(name);
	}
	/** A hand in every cell of a unit, as one of its states has it. */
	function entriesOf({ cells }, { hands }) {
		return cells.flatMap((cell, index) => {
			const hand = hands[index];
			return hand === void 0 ? [] : [{
				cell,
				hand
			}];
		});
	}
	/** The units of a line with their ways, as the panel lists them. */
	function unitsPiece({ line, hand }, units, rated) {
		return {
			kind: "units",
			hand,
			units: units.map(({ cells, states }) => ({
				name: threeHands.groupName({
					line,
					cells
				}),
				ways: states.map((state) => {
					const status = rated(state);
					const { hands, count } = state;
					return {
						hands,
						count,
						status,
						label: threeHands.way({
							line,
							cells,
							hands: named(state),
							hand: name(hand),
							count,
							status
						})
					};
				})
			}))
		};
	}
	/** Whether a state is possible after the step, was out before it, or is ruled out by it. */
	function statusOf({ status }) {
		return status === "kept" ? "possible" : status === "dead" ? "out" : "refuted";
	}
	/**
	* The refuted states of every unit, those together that say the same: the
	* key tells them apart.
	*/
	function refutedStates(units, keyOf) {
		return units.flatMap((unit) => {
			const groups = /* @__PURE__ */ new Map();
			for (const state of unit.states) {
				if (state.status !== "refuted") continue;
				const key = keyOf(state, unit);
				groups.set(key, [...groups.get(key) ?? [], state]);
			}
			return [...groups.values()].map((states) => ({
				unit,
				states
			}));
		});
	}
	/** The ways that a count rules out, each with its numbers. */
	function miscountedTexts({ line, hand, need, units }) {
		const counts = units.map(({ states }) => states.filter(({ status }) => status !== "dead").map(({ count }) => count));
		const others = (unit, pick) => counts.reduce((sum, items, at) => units[at] === unit ? sum : sum + pick(...items), 0);
		return refutedStates(units, ({ count }) => `${count}`).map(({ unit, states }) => {
			const count = states[0]?.count ?? 0;
			const least = others(unit, Math.min);
			const excess = count + least > need;
			return threeHands.miscounted({
				line,
				cells: unit.cells,
				ways: states.map(named),
				hand: name(hand),
				count,
				rest: excess ? least : others(unit, Math.max),
				need,
				excess,
				alone: units.length === 1
			});
		});
	}
	/** The ways that go with none of the fits. */
	function unfittingTexts({ line, hand, units, fits }) {
		const total = fits.length;
		const holds = ({ hands }) => hands.map((item) => item === hand).join();
		const refuted = refutedStates(units, holds);
		/** The cells that stand alone and always or never hold the hand. */
		const alone = (count) => refuted.flatMap(({ unit: { cells }, states }) => cells.length === 1 && states[0]?.count === count ? cells : []);
		const [always, never] = [alone(0), alone(1)];
		const parts = {
			line,
			hand: name(hand),
			total
		};
		return [
			...refuted.flatMap(({ unit: { cells }, states }) => cells.length > 1 ? [threeHands.unfitting({
				line,
				cells,
				ways: states.map(named),
				total
			})] : []),
			...always.length > 0 ? [threeHands.alwaysThere({
				...parts,
				cells: always
			})] : [],
			...never.length > 0 ? [threeHands.neverThere({
				...parts,
				cells: never
			})] : []
		];
	}
	function fitsPiece({ line, hand, fits }) {
		const along = lineCells(line, puzzle.size);
		const placed = along.map((cell) => handAt(boardCells, cell));
		return {
			kind: "fits",
			rows: fits.map((cells) => inOrder(line, cells)).sort((a, b) => {
				const at = a.findIndex((cell, index) => !sameValue(cell, b[index]));
				const [one, two] = [a[at], b[at]];
				return one === void 0 || two === void 0 ? 0 : positionIn(line, one) - positionIn(line, two);
			}).map((cells) => ({
				hands: along.map((cell, at) => placed[at] ?? (cells.some((item) => sameCell(item, cell)) ? hand : null)),
				label: threeHands.fit({
					line,
					cells,
					hand: name(hand)
				})
			})),
			placed: placed.flatMap((item, at) => item === null ? [] : [at])
		};
	}
	function unitStages(reason, actions) {
		const { line, hand, need } = reason;
		const units = [...reason.units].sort((a, b) => Math.min(...a.cells.map((cell) => positionIn(line, cell))) - Math.min(...b.cells.map((cell) => positionIn(line, cell))));
		const sorted = {
			...reason,
			units
		};
		const base = units.flatMap(({ cells }) => cells.map((cell) => ({
			cell,
			hands: HANDS
		})));
		const ties = units.flatMap(({ cells }) => cells.slice(1).map((cell, index) => {
			return {
				...cells[index] ?? cell,
				dir: "row" in line ? "right" : "down"
			};
		}));
		const shared = {
			lines: [line],
			groups: units.map(({ cells }) => cells)
		};
		const dead = units.flatMap((unit) => unit.states.flatMap((state) => state.status === "dead" ? [{
			unit,
			state
		}] : []));
		const out = [];
		const deadStages = framed(dead.map(({ state }) => certificateOf(state.dead)), false).map((group) => {
			const ways = group.flatMap(({ item }) => dead.filter(({ state }) => state.dead === item));
			out.push(...ways.flatMap(({ unit, state }) => entriesOf(unit, state)));
			const about = {
				kind: "both",
				line
			};
			const falls = ways.flatMap(({ unit, state }) => unit.cells.length > 1 ? [threeHands.wayOut({
				line,
				cells: unit.cells,
				hands: named(state)
			})] : []);
			return {
				pieces: [...toldTogether(group, about), ...falls.map(text)],
				highlight: {
					...shared,
					...marksOf(group),
					candidates: draw(base, [...out, ...group.flatMap((item) => item.out)])
				}
			};
		});
		const refuted = units.flatMap((unit) => unit.states.flatMap((state) => state.status === "refuted" ? entriesOf(unit, state) : []));
		const ruling = sorted.kind === "line-count" ? [
			text(threeHands.countLead({
				line,
				hand: name(hand),
				need
			})),
			unitsPiece(sorted, units, statusOf),
			...texts(miscountedTexts(sorted))
		] : [
			text(threeHands.fits({
				line,
				hand: name(hand),
				need,
				total: sorted.fits.length,
				grouped: units.some(({ cells }) => cells.length > 1),
				out: dead.some(({ state }) => state.count > 0)
			})),
			fitsPiece(sorted),
			...texts(unfittingTexts(sorted))
		];
		const filled = units.flatMap(({ cells, states }) => {
			const kept = states.filter(({ status }) => status === "kept");
			const [rest] = kept;
			return kept.length === 1 && rest !== void 0 && (cells.length > 1 || rest.count === 0) && states.some(({ status }) => status === "refuted") ? [threeHands.wayLeft({
				line,
				cells,
				hands: named(rest)
			})] : [];
		});
		const needed = needsText(line, hand, reason.cells.length);
		const counted = inOrder(line, reason.cells);
		const grouped = ties.length > 0;
		const joined = units.map(({ cells }) => cells).filter((cells) => cells.length > 1);
		const intro = {
			pieces: [
				text(needed),
				text(threeHands.groups({
					line,
					hand: name(hand),
					groups: joined,
					singles: joined.length < units.length
				})),
				unitsPiece(sorted, units, () => "possible")
			],
			highlight: {
				...shared,
				cells: counted,
				edges: ties,
				candidates: draw(base, [])
			}
		};
		return [
			...grouped ? [intro, ...ledBy(deadStages, [threeHands.waysOut], [])] : ledBy(deadStages, [needed, threeHands.handsOut(line)], counted),
			{
				pieces: ruling,
				highlight: {
					...shared,
					cells: counted,
					targets: refuted.map(({ cell }) => cell),
					candidates: draw(base, [...out, ...refuted])
				}
			},
			ending([...texts(filled), conclusionOf(line, actions)], actions, shared)
		];
	}
	function lineFitStages(reason, actions) {
		const { line, total, completions } = reason;
		const excluded = [...reason.excluded].sort((a, b) => positionIn(line, a.cell) - positionIn(line, b.cell) || a.hand - b.hand);
		const along = lineCells(line, puzzle.size);
		const base = emptyCells(line, boardCells).map((cell) => ({
			cell,
			hands: HANDS
		}));
		const main = excluded.filter((item) => !excluded.some((other) => liesOnWay(item, other)));
		const out = [];
		const stages = framed(main.map(certificateOf), false).map((group) => {
			const too = excluded.filter((item) => group.some((other) => other.item !== item && liesOnWay(item, other.item)));
			out.push(...group.map(({ item }) => item), ...too);
			return {
				pieces: [...toldTogether(group, {
					kind: "both",
					line
				}), ...too.length > 0 ? [text(threeHands.excludedToo({
					line,
					items: too.map(({ cell, hand }) => ({
						cell,
						hand: name(hand)
					}))
				}))] : []],
				highlight: {
					lines: [line],
					...marksOf(group),
					candidates: draw(base, [...out, ...group.flatMap((item) => item.out)])
				}
			};
		});
		const signs = along.slice(1).flatMap((cell, index) => {
			const before = along[index] ?? cell;
			const edge = {
				...before,
				dir: "row" in line ? "right" : "down"
			};
			return [before, cell].some((end) => handAt(boardCells, end) === null) && signAt(puzzle, edge) !== null ? [edge] : [];
		});
		const placed = new Set(actions.filter(({ kind }) => kind === "place").map(({ cell }) => cellKey(cell)));
		const losing = new Set(actions.filter(({ kind }) => kind === "eliminate").map(({ cell }) => cellKey(cell)));
		const positions = (wanted) => along.flatMap((cell, position) => wanted(cell) ? [position] : []);
		return [...ledBy(stages, [threeHands.handsOut(line)], []), ending([
			text(threeHands.lineFit({
				line,
				total,
				needs: HANDS.map((hand) => ({
					hand: name(hand),
					count: each - along.filter((cell) => handAt(boardCells, cell) === hand).length
				})).filter(({ count }) => count > 0),
				signs: signs.length > 0,
				out: excluded.length > 0,
				agreeing: along.filter((cell) => placed.has(cellKey(cell))),
				losing: losing.size
			})),
			{
				kind: "completions",
				rows: [...completions].sort((a, b) => a.join("").localeCompare(b.join(""))).map((hands) => ({
					hands,
					label: hints.completion(hands.map(name))
				})),
				placed: positions((cell) => handAt(boardCells, cell) !== null),
				agreeing: positions((cell) => placed.has(cellKey(cell)))
			},
			conclusionOf(line, actions)
		], actions, {
			lines: [line],
			...signs.length > 0 ? { edges: signs } : {},
			candidates: draw(base, excluded).filter(({ cell }) => !placed.has(cellKey(cell)))
		})];
	}
	function stagesOf(reason, actions) {
		switch (reason.kind) {
			case "sign": return [signStage(reason, actions)];
			case "last-hand": return lastHandStages(reason, actions);
			case "last-place": return lastPlaceStages(reason, actions);
			case "line-count":
			case "hand-fit": return unitStages(reason, actions);
			case "line-fit": return lineFitStages(reason, actions);
		}
	}
	/** Where to look for a simple step: the text, and what the board marks with it. */
	function nudgeOf(reason) {
		switch (reason.kind) {
			case "sign": {
				const line = lineOfEdge(reason.edge);
				return {
					text: hints.lookAtLine(line),
					highlight: { lines: [line] }
				};
			}
			case "last-hand": return {
				text: threeHands.lookForHands(reason.cell),
				highlight: { cells: [reason.cell] }
			};
			case "last-place": {
				const { line, hand, cells } = reason;
				return {
					text: threeHands.lookForPlaces({
						line,
						hand: name(hand),
						need: each - cells.length
					}),
					highlight: { lines: [line] }
				};
			}
			case "line-count":
			case "hand-fit": {
				const { line, hand } = reason;
				return {
					text: threeHands.lookAndCount({
						line,
						hand: name(hand)
					}),
					highlight: { lines: [line] }
				};
			}
			case "line-fit": return {
				text: hints.lookAtLine(reason.line),
				highlight: { lines: [reason.line] }
			};
		}
	}
	/** The nudge and the explanation of a step that is not a what-if. */
	function simple(step, reason) {
		const technique = described(step.technique, messages);
		const nudge = nudgeOf(reason);
		return [{
			kind: "nudge",
			title: technique.name,
			pieces: [text(technique.description), text(nudge.text)],
			highlight: nudge.highlight
		}, ...stagesOf(reason, step.actions).map((stage) => ({
			kind: "explanation",
			title: technique.name,
			...stage
		}))];
	}
	/**
	* The stages of one move of a what-if on the board that it follows from.
	* The hand that it places is not on the board of a stage before the last.
	*/
	function moveStages({ reason, actions }, board, chained) {
		switch (reason.kind) {
			case "sign": return [signStage(reason, actions)];
			case "last-hand": {
				const { cell, hand } = reason;
				return endedBy(ledBy(handStages(cell, reason.excluded, true), [threeHands.handsOf(cell)], []), [concluded(threeHands.mustBe({
					cell,
					hand: name(hand)
				}))], actions);
			}
			case "last-place": {
				const { line, hand, cells, blocked } = reason;
				const lead = needsText(line, hand, cells.length);
				const free = freeCells(line, blocked, board);
				const taken = new Set(actions.map(({ cell }) => cellKey(cell)));
				const rest = free.filter((cell) => !taken.has(cellKey(cell)) && !chained.has(cellKey(cell)));
				const led = ledBy(placeStages(reason, board, true), [lead], inOrder(line, cells));
				const pieces = [
					text(threeHands.placesLeft({
						line,
						cells: free,
						hand: name(hand)
					})),
					conclusionOf(line, actions),
					...rest.length > 0 ? [text(threeHands.placesRest({
						line,
						cells: rest,
						hand: name(hand)
					}))] : []
				];
				return endedBy(led.map((stage, index) => index < led.length - 1 ? stage : {
					...stage,
					highlight: {
						...stage.highlight,
						candidates: (stage.highlight.candidates ?? []).filter(({ cell }) => !taken.has(cellKey(cell)))
					}
				}), pieces, actions);
			}
		}
	}
	/** The stages with the conclusion in the last one, which fills in what the move places. */
	function endedBy(stages, pieces, actions) {
		return stages.map((stage, index) => index < stages.length - 1 ? stage : {
			pieces: [...stage.pieces, ...pieces],
			highlight: {
				...stage.highlight,
				targets: [...stage.highlight.targets ?? [], ...actions.map(({ cell }) => cell)],
				ghosts: actions
			}
		});
	}
	/** The stages of what goes wrong at the end of a what-if, on the board that its chain has led to. */
	function contradictionStages(contradiction, chain, board) {
		switch (contradiction.kind) {
			case "conflict": {
				const { cell } = contradiction;
				const [first, second] = chain.filter((action) => sameCell(action.cell, cell)).map((action) => action.hand);
				if (first === void 0 || second === void 0) return unsupported("a conflict without two implications");
				return [{
					pieces: [text(hints.conflict({
						cell,
						hands: [name(first), name(second)]
					}))],
					highlight: { candidates: [{
						cell,
						hands: [first, second]
					}] },
					marks: {
						cells: [cell],
						edges: []
					}
				}];
			}
			case "no-hand": {
				const { cell, excluded } = contradiction;
				return endedBy(ledBy(handStages(cell, excluded, true), [threeHands.noHandLead(cell)], []), [text(threeHands.noHand(cell))], []).map((stage) => ({
					...stage,
					marks: {
						cells: [cell],
						edges: []
					}
				}));
			}
			case "no-place": {
				const { line, hand, cells, blocked } = contradiction;
				const free = freeCells(line, blocked, board);
				const lead = needsText(line, hand, cells.length);
				const stages = ledBy(placeStages(contradiction, board, true), [lead], inOrder(line, cells));
				const last = threeHands.noPlace({
					line,
					hand: name(hand),
					need: each - cells.length,
					free: free.length
				});
				return endedBy(stages, [text(last)], []);
			}
			case "rule": return [brokenRule(contradiction.violation, board)];
		}
	}
	function brokenRule(violation, board) {
		const marks = violationMarks([violation], board);
		switch (violation.kind) {
			case "triple": {
				const { line, hand } = violation;
				return {
					pieces: [text(hints.brokenTriple({
						line,
						cells: marks.cells,
						hand: name(hand)
					}))],
					highlight: {},
					marks
				};
			}
			case "quota": {
				const { line, hand, count } = violation;
				return {
					pieces: [text(hints.brokenQuota(handCount(line, hand, count)))],
					highlight: { lines: [line] },
					marks
				};
			}
			case "sign": {
				const { edge } = violation;
				const line = lineOfEdge(edge);
				const pair = edgeEnds(edge);
				const sign = signAt(puzzle, edge);
				const broken = () => {
					if (sign === null) return unsupported("a broken sign that is not there");
					if (sign === "same" || sign === "differ") return hints.brokenSign({
						line,
						sign,
						pair
					});
					const [winner, loser] = sign === "first-wins" ? pair : [pair[1], pair[0]];
					const [first, second] = [handAt(board, winner), handAt(board, loser)];
					if (first === null || second === null) return unsupported("a broken sign with an open end");
					return threeHands.brokenWinSign({
						line,
						pair,
						winner,
						hands: [name(first), name(second)]
					});
				};
				return {
					pieces: [text(broken())],
					highlight: {},
					marks
				};
			}
		}
	}
	/** The frames of a what-if: the assumption, its chain, the contradiction and the conclusion. */
	function whatIf(step, reason) {
		const technique = described(step.technique, messages);
		const { cell, assumed, chain, contradiction } = reason;
		const assumption = {
			kind: "place",
			cell,
			hand: assumed
		};
		const moves = deductionsOf(chain).map((implications) => {
			const [{ round, reason: why }] = implications;
			return {
				round,
				reason: chainReason(why),
				actions: implications.map(({ action }) => action)
			};
		});
		const chained = new Set(chain.map(({ action }) => cellKey(action.cell)));
		const told = tellMoves(boardCells, assumption, moves, disturbs$1).flatMap(({ hidden, refilled, shown, ghosts, ...move }, index) => {
			const own = new Set(move.actions.map((action) => cellKey(action.cell)));
			const leadIns = [...hidden.steps > 0 ? [threeHands.shownEmpty(hidden)] : [], ...refilled.steps > 0 ? [threeHands.stillEmpty(refilled)] : []].map(text);
			const stages = moveStages(move, shown, chained);
			return stages.map((stage, at) => ({
				kind: "implication",
				title: hints.implicationTitle(index + 1, moves.length),
				pieces: [...at === 0 ? leadIns : [], ...stage.pieces],
				highlight: {
					...stage.highlight,
					ghosts: at === stages.length - 1 ? ghosts : ghosts.filter((ghost) => !own.has(cellKey(ghost.cell))),
					assumed: cell
				}
			}));
		});
		const settled = [assumption, ...chain.map(({ action }) => action)].filter((ghost) => contradiction.kind !== "conflict" || !sameCell(ghost.cell, contradiction.cell));
		return [
			{
				kind: "nudge",
				title: technique.name,
				pieces: [text(technique.description), text(hints.lookAtCell(cell))],
				highlight: {
					cells: [cell],
					assumed: cell
				}
			},
			{
				kind: "assumption",
				title: hints.assumptionTitle,
				pieces: [text(hints.assume({
					cell,
					hand: name(assumed)
				}))],
				highlight: {
					targets: [cell],
					ghosts: [assumption],
					assumed: cell
				}
			},
			...told,
			...contradictionStages(contradiction, chain.map(({ action }) => action), withHands(boardCells, settled)).map((stage) => ({
				kind: "contradiction",
				title: hints.contradictionTitle,
				...stage,
				highlight: {
					...stage.highlight,
					ghosts: settled,
					assumed: cell
				}
			})),
			{
				kind: "conclusion",
				title: hints.conclusionTitle,
				pieces: [concluded(threeHands.cannotBe({
					cell,
					hand: name(assumed)
				}))],
				highlight: {
					targets: [cell],
					ghosts: step.actions,
					assumed: cell
				}
			}
		];
	}
	return {
		simple,
		whatIf
	};
}
/** The frames of a step of the three-hand game; see `hintFrames`. */
function threeHandFrames(step, context) {
	const { simple, whatIf } = frameBuilders$1(context);
	const { reason } = step;
	return reason.kind === "what-if" ? whatIf(step, reason) : simple(step, simpleReason(reason));
}
// players/guchopa/hint/two-hands.ts
/**
* The reason as one of the two-hand game. A kind of the other game is refused,
* and so is one that this version does not know, which an engine of a later
* version can send: nothing below has a text for it.
*/
function covered(reason) {
	switch (reason.kind) {
		case "pair":
		case "sandwich":
		case "sign":
		case "quota-full":
		case "equal-pair-capped":
		case "equal-pair-quota":
		case "cross-pair-count":
		case "balanced-block":
		case "last-one":
		case "last-pair":
		case "group-count":
		case "line-enumeration": return reason;
		default: return unsupported(`the reason ${reason.kind}`);
	}
}
function other(hand) {
	return hand === 0 ? 1 : 0;
}
function pairOf(edge) {
	return edgeEnds(edge);
}
/** Where the first of some cells of a line lies in it. */
function startIn(line, cells) {
	return Math.min(...cells.map((cell) => positionIn(line, cell)));
}
/**
* The groups of a `group-count` by their kind, each as its two or three
* empty cells in the order of the line, and the groups of a kind in that
* order as well.
*/
function groupsOf(reason) {
	const { line } = reason;
	const sorted = (groups) => groups.map((cells) => inOrder(line, cells)).sort((a, b) => startIn(line, a) - startIn(line, b));
	return {
		pairs: sorted(reason.pairs.map(edgeEnds)),
		capped: sorted(reason.capped.map(({ cells }) => cells)),
		triples: sorted(reason.triples)
	};
}
/** All groups of a `group-count`, whatever their kind, in the order of the line. */
function allGroups(reason) {
	const { pairs, capped, triples } = groupsOf(reason);
	return [
		...pairs,
		...capped,
		...triples
	].sort((a, b) => startIn(reason.line, a) - startIn(reason.line, b));
}
/** The four cells of a block, in line order: an empty = pair with the cell on either side of it. */
function blockOf({ row, col, dir }) {
	return [
		-1,
		0,
		1,
		2
	].map((step) => dir === "right" ? {
		row,
		col: col + step
	} : {
		row: row + step,
		col
	});
}
/** What a frame marks of groups of cells: the outline of each, its cells and those that count besides. */
function withGroups(line, counted, groups) {
	const sorted = [...groups].sort((a, b) => startIn(line, a) - startIn(line, b));
	return {
		cells: [...counted, ...sorted.flat()],
		groups: sorted.map((cells) => [...cells])
	};
}
/** The line a reason is about. A sign lies in the row or column of its edge. */
function lineOf(reason) {
	return reason.kind === "sign" ? lineOfEdge(reason.edge) : reason.line;
}
/**
* The blocked cells of a `last-one` that the frame of `actions` lists with
* what stops the hand there. A step that places the hand itself rests on
* every blocked cell, and so does a line in which the hand fits nowhere;
* a step that only fills blocked cells rests on those cells alone.
*/
function shownBlocked(reason, actions) {
	const targets = new Set(actions.map((action) => cellKey(action.cell)));
	const all = reason.free.length === 0 || reason.free.some((cell) => targets.has(cellKey(cell)));
	return [...reason.blocked].sort((a, b) => positionIn(reason.line, a.cell) - positionIn(reason.line, b.cell)).filter(({ cell }) => all || targets.has(cellKey(cell)));
}
/**
* The placement in an = pair that follows from a reason but is not among
* `actions`, which fill the other cell of the pair. The argument is about
* both cells, while a move of a what-if fills only those that its chain
* needs. `null` where both are filled and for a reason that is not about an
* empty = pair.
*/
function leftOut(reason, actions) {
	switch (reason.kind) {
		case "equal-pair-capped":
		case "equal-pair-quota":
		case "last-pair": {
			const filled = new Set(actions.map((action) => cellKey(action.cell)));
			const cell = edgeEnds(reason.edge).find((end) => !filled.has(cellKey(end)));
			return cell === void 0 ? null : {
				kind: "place",
				cell,
				hand: other(reason.hand)
			};
		}
		default: return null;
	}
}
/**
* What the explanation of a reason speaks of, for the step that fills the
* cells of `actions`: the filled cells, the signs and the groups of empty
* cells. An = pair of which the step fills only one cell is such a group,
* so that the other cell is seen to belong to the argument.
*/
function premise(reason, actions) {
	const named = namedBy(reason, actions);
	if (leftOut(reason, actions) === null || !("edge" in reason)) return named;
	return {
		...named,
		groups: [[...edgeEnds(reason.edge)]]
	};
}
/** The part of `premise` that the fields of a reason name. */
function namedBy(reason, actions) {
	switch (reason.kind) {
		case "pair":
		case "sandwich":
		case "quota-full": return { cells: reason.cells };
		case "sign": return {
			cells: [reason.from],
			edges: [reason.edge]
		};
		case "equal-pair-capped": return {
			cells: [reason.cap],
			edges: [reason.edge]
		};
		case "equal-pair-quota": return {
			cells: reason.cells,
			edges: [reason.edge]
		};
		case "cross-pair-count": return {
			...withGroups(reason.line, reason.cells, reason.pairs.map(edgeEnds)),
			edges: reason.pairs
		};
		case "balanced-block": return {
			...withGroups(reason.line, reason.cells, [...reason.blocks.map(blockOf), ...reason.pairs.map(edgeEnds)]),
			edges: [...reason.blocks, ...reason.pairs]
		};
		case "last-one": return {
			cells: reason.cells,
			edges: shownBlocked(reason, actions).flatMap(({ witness }) => witness.kind === "sign" ? [witness.edge] : [])
		};
		case "last-pair": {
			const { witness } = reason;
			return {
				cells: distinct([...reason.cells, ...witness.kind === "triple" ? witness.cells : []], cellKey),
				edges: distinct([reason.edge, ...witness.kind === "sign" ? [witness.edge] : []], edgeKey)
			};
		}
		case "group-count": {
			const groups = allGroups(reason);
			return {
				cells: distinct([
					...reason.cells,
					...groups.flat(),
					...reason.capped.map(({ cap }) => cap)
				], cellKey),
				edges: distinct(reason.pairs, edgeKey),
				groups
			};
		}
		case "line-enumeration": return {};
	}
}
/**
* Whether a reason reads wrongly on a board that holds `action` in its
* line although the reason was found without it. That is so when the hand
* lies in a cell that the reason calls empty, or when it is one more of the
* hand that the reason counts. A reason about filled cells and the cells
* that it fills itself reads the same with any other hand in the line, and
* so does a `last-pair` with the other hand in a cell outside its pair:
* its trial puts that hand there as well.
*/
function disturbs(reason, action) {
	const key = cellKey(action.cell);
	const onEdge = (edge) => edgeEnds(edge).some((cell) => cellKey(cell) === key);
	switch (reason.kind) {
		case "pair":
		case "sandwich":
		case "sign": return false;
		case "quota-full": return action.hand === reason.hand;
		case "equal-pair-capped": return onEdge(reason.edge);
		case "equal-pair-quota":
		case "last-pair": return action.hand === reason.hand || onEdge(reason.edge);
		case "cross-pair-count": return action.hand === reason.hand || reason.pairs.some(onEdge);
		case "last-one":
		case "group-count":
		case "balanced-block":
		case "line-enumeration": return true;
	}
}
/** The builders of the frames of one hint. */
function frameBuilders({ puzzle, cells: boardCells, symbols, messages }) {
	const { hints } = messages;
	function name(hand) {
		return symbols.hands[hand].label;
	}
	/** The sign on an edge, which a two-hand hint can only meet as `same` or `differ`. */
	function signOn(edge) {
		const sign = (edge.dir === "right" ? puzzle.signs.right : puzzle.signs.down)[edge.row]?.[edge.col];
		return sign === "same" || sign === "differ" ? sign : unsupported("an edge without = or x");
	}
	/** The signs of a line that still say something about an empty cell of `board`, in line order. */
	function openSigns(line, board) {
		const dir = "row" in line ? "right" : "down";
		const signs = puzzle.signs[dir];
		return lineCells(line, puzzle.size).map((cell) => ({
			...cell,
			dir
		})).filter((edge) => signs[edge.row]?.[edge.col] != null && edgeEnds(edge).some((cell) => handAt(board, cell) === null));
	}
	function handCount(line, hand, count) {
		return {
			line,
			hand: name(hand),
			count,
			quota: quota(puzzle.rules, puzzle.size)
		};
	}
	/**
	* The placements among the actions, grouped by hand. The cells of a group
	* and the groups themselves come in the order of the line.
	*/
	function placements(line, actions) {
		const groups = /* @__PURE__ */ new Map();
		for (const action of actions) {
			if (action.kind !== "place") unsupported("eliminations");
			groups.set(action.hand, [...groups.get(action.hand) ?? [], action.cell]);
		}
		const first = ({ cells }) => Math.min(...cells.map((cell) => positionIn(line, cell)));
		return [...groups].map(([hand, cells]) => ({
			hand: name(hand),
			cells: inOrder(line, cells)
		})).sort((a, b) => first(a) - first(b));
	}
	/** What the completion that a `last-pair` tries out breaks, for the text and for the board. */
	function flawOf({ line, witness }) {
		if (witness.kind === "triple") {
			const cells = inOrder(line, witness.cells);
			return {
				flaw: {
					kind: "triple",
					cells,
					hand: name(witness.hand)
				},
				marks: {
					cells,
					edges: []
				}
			};
		}
		const pair = pairOf(witness.edge);
		return {
			flaw: {
				kind: "sign",
				sign: signOn(witness.edge),
				pair
			},
			marks: {
				cells: [...pair],
				edges: [witness.edge]
			}
		};
	}
	/**
	* The filling that a `last-pair` tries out on `board`: the hand in both
	* cells of its = pair and the other hand in every other empty cell of the
	* line. `rest` counts those other cells.
	*/
	function trialOf(reason, board) {
		const pair = new Set(edgeEnds(reason.edge).map(cellKey));
		const fill = lineCells(reason.line, puzzle.size).filter((cell) => handAt(board, cell) === null).map((cell) => ({
			kind: "place",
			cell,
			hand: pair.has(cellKey(cell)) ? reason.hand : other(reason.hand)
		}));
		return {
			fill,
			rest: fill.filter(({ cell }) => !pair.has(cellKey(cell))).length
		};
	}
	/** The three sentences of a `last-pair` on `board`: what the line needs, the trial and what it leaves. */
	function lastPairTexts(reason, board) {
		const { line } = reason;
		const hand = name(reason.hand);
		const pair = pairOf(reason.edge);
		return {
			need: hints.lastPair({
				...handCount(line, reason.hand, reason.cells.length),
				pair
			}),
			trial: hints.lastPairTrial({
				line,
				hand,
				other: name(other(reason.hand)),
				rest: trialOf(reason, board).rest,
				flaw: flawOf(reason).flaw
			}),
			refuted: hints.lastPairRefuted({
				line,
				pair,
				hand
			})
		};
	}
	/**
	* The sentences of a `group-count`: one for every kind of group that the
	* line has, the x pairs first, then the pairs next to a cell with the
	* other hand, then the triples; and the count.
	*/
	function groupCountTexts(reason) {
		const { line } = reason;
		const parts = {
			line,
			hand: name(reason.hand),
			other: name(other(reason.hand))
		};
		const capped = reason.capped.map(({ cells, cap }) => {
			const [first, second] = inOrder(line, cells);
			if (first === void 0 || second === void 0) return unsupported("a pair of one cell");
			return {
				cells: [first, second],
				cap
			};
		}).sort((a, b) => startIn(line, a.cells) - startIn(line, b.cells));
		const { triples } = groupsOf(reason);
		return {
			pairs: reason.pairs.length > 0 ? hints.crossPairs({
				...parts,
				pairs: inOrder(line, reason.pairs).map(pairOf)
			}) : null,
			capped: capped.length > 0 ? hints.cappedPairs({
				...parts,
				pairs: capped
			}) : null,
			triples: triples.length > 0 ? hints.emptyTriples({
				...parts,
				triples
			}) : null,
			count: hints.groupCount({
				...handCount(line, reason.hand, reason.cells.length),
				groups: allGroups(reason)
			})
		};
	}
	/**
	* The text of a reason, as far as it explains the given actions. `board`
	* is the board that the reason is read on.
	*/
	function explain(reason, actions, board) {
		const line = lineOf(reason);
		const conclusion = {
			kind: "conclusion",
			text: hints.conclusion({
				line,
				placements: placements(line, actions)
			})
		};
		const text = (...texts) => [...texts.map((item) => ({
			kind: "text",
			text: item
		})), conclusion];
		switch (reason.kind) {
			case "pair": {
				const [first, second] = inOrder(line, reason.cells);
				if (first === void 0 || second === void 0) return unsupported("a pair of one cell");
				return text(hints.pair({
					line,
					cells: [first, second],
					hand: name(reason.hand)
				}));
			}
			case "sandwich": {
				const [first, second] = reason.cells;
				const middle = {
					row: (first.row + second.row) / 2,
					col: (first.col + second.col) / 2
				};
				return text(hints.sandwich({
					line,
					middle,
					hand: name(reason.hand)
				}));
			}
			case "sign":
				if (reason.sign !== "same" && reason.sign !== "differ") unsupported("win signs");
				return text(hints.sign({
					line,
					sign: reason.sign,
					cells: pairOf(reason.edge),
					from: reason.from,
					hand: name(reason.hand)
				}));
			case "quota-full": return text(hints.quotaFull(handCount(line, reason.hand, reason.cells.length)));
			case "equal-pair-capped": return text(hints.equalPairCapped({
				line,
				pair: pairOf(reason.edge),
				cap: reason.cap,
				hand: name(reason.hand)
			}));
			case "equal-pair-quota": return text(hints.equalPairQuota({
				...handCount(line, reason.hand, reason.cells.length),
				pair: pairOf(reason.edge)
			}));
			case "cross-pair-count": return text(hints.crossPairs({
				line,
				pairs: inOrder(line, reason.pairs).map(pairOf),
				hand: name(reason.hand)
			}), hints.usedUp(handCount(line, reason.hand, reason.cells.length)));
			case "balanced-block": {
				const hand = name(reason.hand);
				const blocks = inOrder(line, reason.blocks).map(blockOf);
				return text(hints.blocks({
					line,
					blocks,
					hand
				}), ...reason.pairs.length > 0 ? [hints.crossPairs({
					line,
					pairs: inOrder(line, reason.pairs).map(pairOf),
					hand
				})] : [], hints.usedUp(handCount(line, reason.hand, reason.cells.length)));
			}
			case "last-one": return explainLastOne(reason, actions, conclusion);
			case "last-pair": {
				const { need, trial } = lastPairTexts(reason, board);
				return text(need, trial);
			}
			case "group-count": {
				const { pairs, capped, triples, count } = groupCountTexts(reason);
				return text(...[
					pairs,
					capped,
					triples
				].flatMap((item) => item === null ? [] : [item]), count);
			}
			case "line-enumeration": {
				const targets = new Set(actions.map((action) => cellKey(action.cell)));
				const at = lineCells(line, puzzle.size);
				const positions = (wanted) => at.flatMap((cell, position) => wanted(cell) ? [position] : []);
				const needs = [0, 1].map((hand) => ({
					hand: name(hand),
					count: quota(puzzle.rules, puzzle.size) - at.filter((cell) => handAt(board, cell) === hand).length
				})).filter(({ count }) => count > 0);
				const signs = openSigns(line, board).map((edge) => ({
					sign: signOn(edge),
					pair: pairOf(edge)
				}));
				return [
					{
						kind: "text",
						text: hints.lineEnumeration({
							line,
							total: reason.total,
							needs,
							signs,
							agreeing: targets.size
						})
					},
					{
						kind: "completions",
						rows: [...reason.completions].sort((a, b) => a.join("").localeCompare(b.join(""))).map((hands) => ({
							hands,
							label: hints.completion(hands.map((hand) => name(hand)))
						})),
						placed: positions((cell) => handAt(board, cell) !== null),
						agreeing: positions((cell) => targets.has(cellKey(cell)))
					},
					conclusion
				];
			}
		}
	}
	/**
	* The last missing hand of a line: every blocked cell with what would
	* break there. Actions that only fill blocked cells need only the
	* witnesses of those cells; placing the hand itself needs all of them.
	*
	* Inside a what-if the hand can be blocked in every empty cell. Each
	* blocked cell still takes the other hand for its own witness alone, so
	* the conclusion stands; but a reader who looks for the cell that is left
	* for the hand finds none, and the text says that the line is beyond
	* help instead of leaving that open. That is a claim about every empty
	* cell of the line, so the frame then lists all of them with what stops
	* the hand there, as it does when the hand is placed.
	*/
	function explainLastOne(reason, actions, conclusion) {
		const { line } = reason;
		const beyondHelp = reason.free.length === 0;
		const items = shownBlocked(reason, actions).map(({ cell, witness }) => witness.kind === "triple" ? hints.blockedByTriple({
			line,
			cell,
			cells: inOrder(line, witness.cells),
			triple: name(witness.hand)
		}) : hints.blockedBySign({
			line,
			cell,
			sign: signOn(witness.edge),
			pair: pairOf(witness.edge)
		}));
		const pieces = [
			{
				kind: "text",
				text: hints.lastOne({
					line,
					hand: name(reason.hand),
					other: name(other(reason.hand))
				})
			},
			{
				kind: "list",
				items
			},
			conclusion
		];
		if (beyondHelp) pieces.push({
			kind: "text",
			text: hints.lastOneNowhere({
				line,
				hand: name(reason.hand)
			})
		});
		return pieces;
	}
	/**
	* The stages of a `last-pair` as a step of its own: what the line needs
	* and its = pair; the trial, with the tried filling on the board and what
	* it breaks marked; and what is left for the pair.
	*/
	function lastPairStages(step, reason) {
		const { line, edge } = reason;
		const { need, trial, refuted } = lastPairTexts(reason, boardCells);
		const pair = [...pairOf(edge)];
		const conclusion = {
			kind: "conclusion",
			text: hints.conclusion({
				line,
				placements: placements(line, step.actions)
			})
		};
		return [
			{
				pieces: [{
					kind: "text",
					text: need
				}],
				highlight: {
					cells: reason.cells,
					edges: [edge],
					targets: pair
				}
			},
			{
				pieces: [{
					kind: "text",
					text: trial
				}],
				highlight: {
					cells: reason.cells,
					edges: [edge],
					targets: pair,
					ghosts: trialOf(reason, boardCells).fill
				},
				marks: flawOf(reason).marks
			},
			{
				pieces: [{
					kind: "text",
					text: refuted
				}, conclusion],
				highlight: {
					edges: [edge],
					targets: step.actions.map((action) => action.cell),
					ghosts: step.actions
				}
			}
		];
	}
	/**
	* The stages of a `group-count`: every kind of group that the line has
	* on its own, with its cells and what makes them a group marked, and then
	* the count with all of them and the cells that hold the hand. Every
	* group is listed as a group of the highlight in all of these stages, so
	* that the board outlines it: two groups without a sign between them can
	* lie side by side.
	*/
	function groupCountStages(step, reason) {
		const { line } = reason;
		const { pairs, capped, triples, count } = groupCountTexts(reason);
		const groups = groupsOf(reason);
		const withCaps = [...reason.capped].sort((a, b) => startIn(line, a.cells) - startIn(line, b.cells)).flatMap(({ cells, cap }) => [...inOrder(line, cells), cap]);
		return [...[
			[pairs, {
				cells: groups.pairs.flat(),
				edges: reason.pairs,
				groups: groups.pairs
			}],
			[capped, {
				cells: withCaps,
				groups: groups.capped
			}],
			[triples, {
				cells: groups.triples.flat(),
				groups: groups.triples
			}]
		].flatMap(([text, highlight]) => text === null ? [] : [{
			pieces: [{
				kind: "text",
				text
			}],
			highlight
		}]), {
			pieces: [{
				kind: "text",
				text: count
			}, {
				kind: "conclusion",
				text: hints.conclusion({
					line,
					placements: placements(line, step.actions)
				})
			}],
			highlight: {
				cells: [
					...reason.cells,
					...groups.pairs.flat(),
					...groups.capped.flat(),
					...groups.triples.flat()
				],
				...reason.pairs.length > 0 ? { edges: reason.pairs } : {},
				groups: allGroups(reason),
				targets: step.actions.map((action) => action.cell),
				ghosts: step.actions
			}
		}];
	}
	/**
	* The nudge and the explanation of a step that is not a what-if. A
	* `last-pair` and a `group-count` are explained in stages, each a frame
	* of its own; every other reason has one frame.
	*/
	function simple(step, reason) {
		const technique = described(step.technique, messages);
		const line = lineOf(reason);
		const stages = reason.kind === "last-pair" ? lastPairStages(step, reason) : reason.kind === "group-count" ? groupCountStages(step, reason) : [{
			pieces: explain(reason, step.actions, boardCells),
			highlight: {
				...premise(reason, step.actions),
				...reason.kind === "line-enumeration" ? { edges: openSigns(line, boardCells) } : {},
				targets: step.actions.map((action) => action.cell),
				ghosts: step.actions
			}
		}];
		return [{
			kind: "nudge",
			title: technique.name,
			pieces: [{
				kind: "text",
				text: technique.description
			}, {
				kind: "text",
				text: hints.lookAtLine(line)
			}],
			highlight: { lines: [line] }
		}, ...stages.map(({ pieces, highlight, marks }) => ({
			kind: "explanation",
			title: technique.name,
			pieces,
			highlight: {
				lines: [line],
				...highlight
			},
			...marks ? { marks } : {}
		}))];
	}
	/** What breaks at the end of a what-if chain, and the cells and signs that show it. */
	function describeContradiction(contradiction, chain, board) {
		if (contradiction.kind === "conflict") {
			const { cell } = contradiction;
			const [first, second] = chain.filter((action) => cellKey(action.cell) === cellKey(cell)).map((action) => name(action.hand));
			if (first === void 0 || second === void 0) return unsupported("a conflict without two implications");
			return {
				text: hints.conflict({
					cell,
					hands: [first, second]
				}),
				marks: {
					cells: [cell],
					edges: []
				}
			};
		}
		if (contradiction.kind !== "rule") return unsupported(`the contradiction ${contradiction.kind}`);
		const { violation } = contradiction;
		const marks = violationMarks([violation], board);
		switch (violation.kind) {
			case "triple": return {
				text: hints.brokenTriple({
					line: violation.line,
					cells: marks.cells,
					hand: name(violation.hand)
				}),
				marks
			};
			case "quota": return {
				text: hints.brokenQuota(handCount(violation.line, violation.hand, violation.count)),
				marks,
				lines: [violation.line]
			};
			case "sign": return {
				text: hints.brokenSign({
					line: lineOfEdge(violation.edge),
					sign: signOn(violation.edge),
					pair: pairOf(violation.edge)
				}),
				marks
			};
		}
	}
	/** The frames of a what-if: the assumption, its chain, the contradiction and the conclusion. */
	function whatIf(step, reason) {
		const technique = described(step.technique, messages);
		const { cell, assumed, chain } = reason;
		const assumption = {
			kind: "place",
			cell,
			hand: assumed
		};
		const frames = [{
			kind: "nudge",
			title: technique.name,
			pieces: [{
				kind: "text",
				text: technique.description
			}, {
				kind: "text",
				text: hints.lookAtCell(cell)
			}],
			highlight: {
				cells: [cell],
				assumed: cell
			}
		}, {
			kind: "assumption",
			title: hints.assumptionTitle,
			pieces: [{
				kind: "text",
				text: hints.assume({
					cell,
					hand: name(assumed)
				})
			}],
			highlight: {
				targets: [cell],
				ghosts: [assumption],
				assumed: cell
			}
		}];
		const moves = deductionsOf(chain).map((implications) => {
			const [{ round, reason: why }] = implications;
			if (why.kind === "what-if") unsupported("a what-if inside a what-if");
			return {
				round,
				reason: covered(why),
				actions: implications.map(({ action }) => action)
			};
		});
		/** The cells that the chain fills. */
		const chained = new Set(chain.map(({ action }) => cellKey(action.cell)));
		tellMoves(boardCells, assumption, moves, (why, action) => liesIn(lineOf(why), action.cell) && disturbs(why, action)).forEach(({ reason: why, actions, hidden, refilled, shown, ghosts }, index) => {
			const line = lineOf(why);
			const leadIns = [...hidden.steps > 0 ? [hints.sameBoard({
				line,
				...hidden
			})] : [], ...refilled.steps > 0 ? [hints.sameCell({
				line,
				...refilled
			})] : []];
			const rest = leftOut(why, actions);
			const remarks = rest === null || chained.has(cellKey(rest.cell)) ? [] : [{
				kind: "text",
				text: hints.pairRest({
					line,
					cell: rest.cell,
					hand: name(rest.hand)
				})
			}];
			frames.push({
				kind: "implication",
				title: hints.implicationTitle(index + 1, moves.length),
				pieces: [
					...leadIns.map((text) => ({
						kind: "text",
						text
					})),
					...explain(why, actions, shown),
					...remarks
				],
				highlight: {
					lines: [line],
					...premise(why, actions),
					targets: actions.map((action) => action.cell),
					ghosts,
					assumed: cell
				}
			});
		});
		const conflict = reason.contradiction.kind === "conflict" ? reason.contradiction.cell : null;
		const settled = [assumption, ...chain.map((implication) => implication.action)].filter((ghost) => conflict === null || cellKey(ghost.cell) !== cellKey(conflict));
		const board = withHands(boardCells, settled);
		const broken = describeContradiction(reason.contradiction, chain.map((implication) => implication.action), board);
		frames.push({
			kind: "contradiction",
			title: hints.contradictionTitle,
			pieces: [{
				kind: "text",
				text: broken.text
			}],
			highlight: {
				...broken.lines ? { lines: broken.lines } : {},
				ghosts: settled,
				assumed: cell
			},
			marks: broken.marks
		});
		frames.push({
			kind: "conclusion",
			title: hints.conclusionTitle,
			pieces: [{
				kind: "conclusion",
				text: hints.refuted({
					cell,
					assumed: name(assumed),
					hand: name(other(assumed))
				})
			}],
			highlight: {
				targets: [cell],
				ghosts: step.actions,
				assumed: cell
			}
		});
		return frames;
	}
	return {
		simple,
		whatIf
	};
}
/** The frames of a step of the two-hand game; see `hintFrames`. */
function twoHandFrames(step, context) {
	const { simple, whatIf } = frameBuilders(context);
	const { reason } = step;
	return reason.kind === "what-if" ? whatIf(step, reason) : simple(step, covered(reason));
}
// players/guchopa/hint/frames.ts
/**
* Turns a hint step into the frames that the hint panel walks through, so
* that the answer is disclosed in stages:
*
* - every hint starts with a nudge, the name of the technique and where to
*   look, without the answer;
* - a simple step goes on with its explanation, in one frame or in several
*   where the argument has stages. The premise is highlighted, and the last
*   frame has the conclusion, with what the step does as a preview on the
*   board: ghost hands for placements, crossed out hands for eliminations;
* - a what-if shows its assumption, the forced moves in the order of the
*   chain, the contradiction and the conclusion. Moves of one round that
*   have the same reason are told together. The ghost hands accumulate along
*   the chain, with one exception: the moves of a round all follow from
*   the board before that round, so the frame of a move leaves out a hand
*   that an earlier move of its round put where its reason sees an empty
*   cell or counts the hands, and says so. What a frame says is then true of
*   the board that is shown with it. Where a move fills a cell that an
*   earlier move of its round has filled, the frame shows the hand of this
*   move and says that the cell is empty on the board that the move follows
*   from; the contradiction comes next. The assumed cell wears a mark of its
*   own in every one of these frames.
*
* In the three-hand game most reasons are about the hands that a cell can
* still take. A frame that speaks of them draws them in the cell, those that
* are out crossed out, so that a hint can be read without a note on the
* board. A hand that is out because of what it would force behind a sign has
* a frame of its own, which follows the signs from the cell to where that
* goes wrong.
*
* The modules of the two games describe how each kind of reason is told. The
* texts name cells in the order of their line, whatever the order of the lists
* in the step.
*
* The last frame is the one to offer the step for applying. The function is
* pure. It throws for a step that it does not understand, such as a reason of
* the other game, and never explains one halfway.
*/
function hintFrames(step, context) {
	return (context.puzzle.rules.hands === 3 ? threeHandFrames(step, context) : twoHandFrames(step, context)).map((frame) => ({
		...frame,
		highlight: withoutRepeats(frame.highlight)
	}));
}
/**
* The single frame for a board on which no technique finds a step: it
* offers to reveal `target`, the cell that `revealTarget` chooses.
*/
function stuckFrame(target, messages) {
	return {
		kind: "stuck",
		title: messages.hints.stuckTitle,
		pieces: [{
			kind: "text",
			text: messages.hints.stuck
		}],
		highlight: { targets: [target] }
	};
}
// players/guchopa/state/reducer.ts
/** How many undo steps a game remembers; older steps are dropped. */
var MAX_HISTORY = 200;
/**
* Cycles of one cell that follow each other within this many milliseconds
* count as a single edit: tapping a cell twice to reach the second hand is
* one undo step.
*/
var CYCLE_MERGE_MS = 1200;
/** Whether the puzzle gives the hand of a cell, so that it can never change. */
function isGiven(puzzle, cell) {
	return handAt(puzzle.givens, cell) !== null;
}
function isInside(puzzle, cell) {
	const inRange = (index) => Number.isInteger(index) && index >= 0 && index < puzzle.size;
	return inRange(cell.row) && inRange(cell.col);
}
function isSolution(cells, solution) {
	return solution.every((row, r) => row.every((hand, c) => cells[r]?.[c] === hand));
}
/** The entries that differ from the solution, in row-major order. Givens and empty cells never count. */
function findMistakes(state) {
	const mistakes = [];
	state.cells.forEach((row, r) => {
		row.forEach((hand, c) => {
			const cell = {
				row: r,
				col: c
			};
			if (hand !== null && !isGiven(state.puzzle, cell) && hand !== handAt(state.solution, cell)) mistakes.push(cell);
		});
	});
	return mistakes;
}
/** Whether the player has put a hand on the board. Notes are no entries; see `hasNotes`. */
function hasEntries(state) {
	return state.cells.some((row, r) => row.some((hand, c) => hand !== state.puzzle.givens[r]?.[c]));
}
/** Whether a cell has a note, written by the player or by an accepted hint. */
function hasNotes(state) {
	return state.notes.some((row) => row.some((note) => note !== 0));
}
/**
* Whether two states of one game show the same board: the same hands and the
* same candidates. A hint belongs to the board that it was asked for, so it
* is out of date as soon as this is false.
*/
function sameBoard(a, b) {
	return a.cells === b.cells && a.notes === b.notes && a.autoCandidates === b.autoCandidates;
}
/**
* Why a hand does nothing to the selected cell, or `null` when it can be
* entered: with `noting` as a part of the note of the cell (`toggleNote`),
* otherwise as its content (`toggleHand`). `null` in place of the hand asks
* the same about erasing (`clear`).
*/
function entryRefusal(state, hand, noting) {
	const cell = state.selected;
	if (state.status === "solved") return "solved";
	if (cell === null) return "nothing-selected";
	if (isGiven(state.puzzle, cell)) return "given";
	const isEmpty = handAt(state.cells, cell) === null;
	if (hand === null) return isEmpty && state.notes[cell.row]?.[cell.col] === 0 ? "nothing-to-erase" : null;
	if (!noting) return null;
	return isEmpty ? noteRefusal(state, cell, hand) : "filled";
}
/**
* The cell that a reveal fills when no technique finds a step: the selected
* cell when it is empty, otherwise the first empty cell in row-major order.
* `null` on a full board.
*/
function revealTarget(state) {
	if (state.selected !== null && handAt(state.cells, state.selected) === null) return state.selected;
	for (const [row, hands] of state.cells.entries()) {
		const col = hands.indexOf(null);
		if (col !== -1) return {
			row,
			col
		};
	}
	return null;
}
/**
* The board in the form the engine expects, for `Engine.hint`. With three
* hands the notes are what the cells show (`shownNotes`), with and without
* automatic candidates: the engine has to know what the player sees, because
* it does not repeat an elimination that the notes show. The two-hand game
* has no notes.
*/
function toBoard(state) {
	const cells = state.cells.map((row) => [...row]);
	if (state.puzzle.rules.hands === 2) return { cells };
	return {
		cells,
		notes: shownNotes(state).map((row) => row.map(handsOf))
	};
}
function checkShape(puzzle, solution) {
	const { size } = puzzle;
	const fits = (grid, rows, cols) => grid.length === rows && grid.every((row) => row.length === cols);
	if (!Number.isInteger(size) || size < 2 || !fits(puzzle.givens, size, size) || !fits(puzzle.signs.right, size, size - 1) || !fits(puzzle.signs.down, size - 1, size) || !fits(solution, size, size)) throw new Error("guchopa: the puzzle and its solution do not form a square board");
	const inPlay = (hand) => hand === null || handsInPlay(puzzle.rules).includes(hand);
	if (!puzzle.givens.every((row) => row.every(inPlay))) throw new Error("guchopa: a given holds a hand that is not in play");
	if (!puzzle.givens.every((row, r) => row.every((hand, c) => hand === null || hand === solution[r]?.[c]))) throw new Error("guchopa: a given differs from the solution");
	if (!solution.every((row) => row.every((hand) => hand !== null && inPlay(hand)))) throw new Error("guchopa: the solution has an empty cell or a hand that is not in play");
	if (violations(puzzle, solution).length > 0) throw new Error("guchopa: the solution breaks a rule of the puzzle");
}
/**
* Starts a game: the board shows the givens of the puzzle and nothing else,
* unless automatic candidates are asked for.
*
* Throws when the puzzle and the solution do not belong together: wrong
* dimensions, a given that differs from the solution, or a solution that
* breaks a rule. The engine never produces such a pair; the check protects
* hosts that build puzzles by hand.
*/
function createGame(puzzle, solution, { autoCandidates = false } = {}) {
	checkShape(puzzle, solution);
	const cells = puzzle.givens.map((row) => [...row]);
	return {
		puzzle,
		solution,
		cells,
		notes: puzzle.givens.map((row) => row.map(() => 0)),
		autoCandidates: autoCandidates && puzzle.rules.hands === 3,
		selected: null,
		flagged: [],
		status: isSolution(cells, solution) ? "solved" : "playing",
		past: [],
		future: [],
		assists: {
			checks: 0,
			hints: 0
		},
		lastCycle: null
	};
}
function withSelection(state, cell) {
	if ((cell === null ? state.selected === null : state.selected !== null && sameCell(state.selected, cell)) || cell !== null && !isInside(state.puzzle, cell)) return state;
	return {
		...state,
		selected: cell
	};
}
function moved(state, direction) {
	if (state.selected === null) return {
		row: 0,
		col: 0
	};
	const last = state.puzzle.size - 1;
	const { row, col } = state.selected;
	switch (direction) {
		case "up": return {
			row: Math.max(row - 1, 0),
			col
		};
		case "down": return {
			row: Math.min(row + 1, last),
			col
		};
		case "left": return {
			row,
			col: Math.max(col - 1, 0)
		};
		case "right": return {
			row,
			col: Math.min(col + 1, last)
		};
	}
}
/** Whether a cell can be filled: it lies on the board and is not a given. */
function isEntry(puzzle, cell) {
	return isInside(puzzle, cell) && !isGiven(puzzle, cell);
}
/** The grid with one cell replaced; rows that do not change are shared. */
function replaced(grid, cell, value) {
	return grid.map((row, r) => r === cell.row ? row.map((old, c) => c === cell.col ? value : old) : row);
}
/**
* The state after a move to another board: the flags of cells whose content
* changed are dropped, and the status follows the new board.
*/
function onBoard$1(state, cells, notes) {
	return {
		...state,
		cells,
		notes,
		flagged: state.flagged.filter((cell) => handAt(cells, cell) === handAt(state.cells, cell)),
		status: isSolution(cells, state.solution) ? "solved" : "playing",
		lastCycle: null
	};
}
/**
* The board with another content in one cell. A hand clears the note of its
* cell. The cells and the notes are those of the given board when nothing
* changes: the cell is no entry cell, the hand is not in play, or the cell
* has that content already.
*/
function withContent(puzzle, { cells, notes }, cell, hand) {
	if (!(isEntry(puzzle, cell) && (hand === null || handsInPlay(puzzle.rules).includes(hand))) || handAt(cells, cell) === hand) return {
		cells,
		notes
	};
	return {
		cells: replaced(cells, cell, hand),
		notes: (notes[cell.row]?.[cell.col] ?? 0) === 0 ? notes : replaced(notes, cell, 0)
	};
}
/** The board with another note in one cell. The notes are the given ones when the cell has that note already. */
function withNote({ cells, notes }, cell, note) {
	return {
		cells,
		notes: notes[cell.row]?.[cell.col] === note ? notes : replaced(notes, cell, note)
	};
}
/**
* The state after an edit that leads to another board. With `record`, the
* board before the edit becomes an undo step and the redo stack is dropped;
* without it, the edit joins the latest undo step.
*/
function edited(state, { cells, notes }, record = true) {
	if (state.status === "solved" || cells === state.cells && notes === state.notes) return state;
	const next = onBoard$1(state, cells, notes);
	if (!record) return next;
	const snapshot = {
		cells: state.cells,
		notes: state.notes
	};
	return {
		...next,
		past: [...state.past, snapshot].slice(-200),
		future: []
	};
}
/** The state after a new content of one cell. */
function filled(state, cell, hand, record = true) {
	return edited(state, withContent(state.puzzle, state, cell, hand), record);
}
/** The state after the player has toggled a hand in the note of a cell, which has to be empty. */
function noted(state, cell, hand) {
	return state.puzzle.rules.hands === 3 && isEntry(state.puzzle, cell) && handAt(state.cells, cell) === null ? edited(state, withNote(state, cell, toggledNote(state, cell, hand))) : state;
}
/** The state after `clear`: a filled cell loses its hand and an empty one its note. */
function cleared(state, cell) {
	if (!isEntry(state.puzzle, cell)) return state;
	return handAt(state.cells, cell) === null ? edited(state, withNote(state, cell, 0)) : filled(state, cell, null);
}
/**
* The state after an accepted hint. The placements come first: an
* elimination is to be seen in the note of its cell afterwards, and what the
* cell shows depends on the hands on the board.
*/
function withHintApplied(state, actions) {
	const { puzzle } = state;
	let board = state;
	for (const { kind, cell, hand } of actions) if (kind === "place") board = withContent(puzzle, board, cell, hand);
	if (puzzle.rules.hands === 3) for (const { kind, cell, hand } of actions) {
		if (kind !== "eliminate" || !isEntry(puzzle, cell) || handAt(board.cells, cell) !== null) continue;
		board = withNote(board, cell, struckNote({
			...state,
			...board
		}, cell, hand));
	}
	return edited(state, board);
}
function withHint(state) {
	return {
		...state,
		assists: {
			...state.assists,
			hints: state.assists.hints + 1
		}
	};
}
/** The content a cell cycles to: empty, then every hand in play in ascending order, then empty again. */
function nextContent(state, cell) {
	const order = [null, ...handsInPlay(state.puzzle.rules)];
	return order[(order.indexOf(handAt(state.cells, cell)) + 1) % order.length] ?? null;
}
function cycled(state, cell, at) {
	const hand = nextContent(state, cell);
	const run = state.lastCycle;
	const before = state.past.at(-1);
	const joins = run !== null && before !== void 0 && sameCell(run.cell, cell) && at >= run.at && at - run.at <= 1200;
	const next = filled(state, cell, hand, !joins);
	if (next === state) return state;
	if (joins && handAt(before.cells, cell) === hand) return {
		...next,
		notes: before.notes,
		past: state.past.slice(0, -1)
	};
	return {
		...next,
		lastCycle: {
			cell,
			at
		}
	};
}
function restored(state, from) {
	const snapshot = state[from].at(-1);
	if (snapshot === void 0) return state;
	const current = {
		cells: state.cells,
		notes: state.notes
	};
	const next = onBoard$1(state, snapshot.cells, snapshot.notes);
	return from === "past" ? {
		...next,
		past: state.past.slice(0, -1),
		future: [...state.future, current]
	} : {
		...next,
		past: [...state.past, current],
		future: state.future.slice(0, -1)
	};
}
function withCellChanged(before, action) {
	const state = action.cell === void 0 ? before : withSelection(before, action.cell);
	const cell = action.cell ?? before.selected;
	if (cell === null) return before;
	switch (action.type) {
		case "cycle": return cycled(state, cell, action.at);
		case "place": return filled(state, cell, action.hand);
		case "toggleHand": return filled(state, cell, handAt(state.cells, cell) === action.hand ? null : action.hand);
		case "toggleNote": return noted(state, cell, action.hand);
		case "clear": return cleared(state, cell);
	}
}
/**
* The pure state transition of a game. An action that changes nothing
* returns the state it was given, so callers can compare by identity.
*
* - Givens never change, whatever the action.
* - A solved board ignores edits, checks, hints and reveals until it is
*   undone or reset.
* - Every edit of a hand or of a note is one undo step, except that quick
*   consecutive cycles of the same cell share a step (see `CYCLE_MERGE_MS`).
* - Editing a cell removes the flag a check gave it.
* - A hand that is put into a cell clears its note, and undo brings it back.
*   Notes play no part in a check or in whether the board is solved.
*/
function gameReducer(state, action) {
	switch (action.type) {
		case "select": return withSelection(state, action.cell);
		case "move": return withSelection(state, moved(state, action.direction));
		case "cycle":
		case "place":
		case "toggleHand":
		case "toggleNote":
		case "clear": return withCellChanged(state, action);
		case "setAutoCandidates": return state.puzzle.rules.hands === 2 || state.autoCandidates === action.on ? state : {
			...state,
			autoCandidates: action.on
		};
		case "undo": return restored(state, "past");
		case "redo": return restored(state, "future");
		case "reset": {
			if (!hasEntries(state) && !hasNotes(state) && state.past.length === 0 && state.future.length === 0) return state;
			const { autoCandidates, selected, assists } = state;
			return {
				...createGame(state.puzzle, state.solution, { autoCandidates }),
				selected,
				assists
			};
		}
		case "check": {
			if (state.status === "solved") return state;
			const assists = {
				...state.assists,
				checks: state.assists.checks + 1
			};
			return {
				...state,
				flagged: findMistakes(state),
				assists
			};
		}
		case "countHint": return state.status === "solved" ? state : withHint(state);
		case "applyHint": return withHintApplied(state, action.actions);
		case "reveal": {
			const hand = handAt(state.solution, action.cell);
			const selected = withSelection(state, action.cell);
			const next = filled(selected, action.cell, hand);
			return next === selected ? state : withHint(next);
		}
	}
}
// players/guchopa/components/CompletionBanner.tsx
/**
* What the player sees once the board is solved: the title and the help
* that was used, with the button for another puzzle beside them where the
* banner is wide enough for both.
*/
function CompletionBanner({ messages, assists, onNewPuzzle }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "guchopa-banner",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "guchopa-banner-text",
			children: [/* @__PURE__ */ jsx("p", {
				className: "guchopa-banner-title",
				children: messages.solvedTitle
			}), assists !== void 0 && /* @__PURE__ */ jsx("p", {
				className: "guchopa-banner-detail",
				children: messages.solvedDetail(assists)
			})]
		}), onNewPuzzle !== void 0 && /* @__PURE__ */ jsx(Button, {
			variant: "primary",
			onPress: onNewPuzzle,
			children: messages.newPuzzle
		})]
	});
}
// players/guchopa/components/ConfirmDialog.tsx
/**
* A modal question with two answers. Render it while the question is open
* and remove it in `onConfirm` and `onCancel`.
*/
function ConfirmDialog({ title, message, confirmLabel, cancelLabel, destructive = false, onConfirm, onCancel }) {
	const modal = useRef(null);
	const answer = useRef("cancel");
	const cancelButton = useRef(null);
	const confirmButton = useRef(null);
	const titleId = useId();
	const messageId = useId();
	const handleClose = () => {
		const given = answer.current;
		answer.current = "cancel";
		if (given === "confirm") onConfirm();
		else onCancel();
	};
	const close = (given) => {
		answer.current = given;
		modal.current?.close();
	};
	return /* @__PURE__ */ jsx(Modal, {
		ref: modal,
		labelledBy: titleId,
		describedBy: messageId,
		initialFocus: destructive ? cancelButton : confirmButton,
		onClose: handleClose,
		children: /* @__PURE__ */ jsxs("div", {
			className: "guchopa-dialog-body",
			children: [
				/* @__PURE__ */ jsx("h2", {
					id: titleId,
					className: "guchopa-dialog-title",
					children: title
				}),
				/* @__PURE__ */ jsx("p", {
					id: messageId,
					className: "guchopa-dialog-message",
					children: message
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "guchopa-dialog-actions",
					children: [/* @__PURE__ */ jsx(Button, {
						ref: cancelButton,
						onPress: () => {
							close("cancel");
						},
						children: cancelLabel
					}), /* @__PURE__ */ jsx(Button, {
						ref: confirmButton,
						variant: destructive ? "danger" : "primary",
						onPress: () => {
							close("confirm");
						},
						children: confirmLabel
					})]
				})
			]
		})
	});
}
// players/guchopa/components/Controls.tsx
function Arrow({ mirrored = false }) {
	return /* @__PURE__ */ jsx("svg", {
		className: "guchopa-icon",
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx("path", {
			d: "M8.5 4.5 3.5 9.5l5 5M3.5 9.5H14a5.25 5.25 0 0 1 0 10.5h-3.5",
			transform: mirrored ? "matrix(-1 0 0 1 24 0)" : void 0,
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2.2",
			strokeLinecap: "round",
			strokeLinejoin: "round"
		})
	});
}
/** The buttons under the board: undo, redo, reset and, if wanted, check and hint. */
function Controls({ messages, canUndo, canRedo, canReset, canCheck, onUndo, onRedo, onReset, onCheck, onHint, canHint = true, hintBusy = false }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "guchopa-controls",
		role: "group",
		"aria-label": messages.controls,
		children: [
			/* @__PURE__ */ jsx(Button, {
				label: messages.undo,
				disabled: !canUndo,
				onPress: onUndo,
				children: /* @__PURE__ */ jsx(Arrow, {})
			}),
			/* @__PURE__ */ jsx(Button, {
				label: messages.redo,
				disabled: !canRedo,
				onPress: onRedo,
				children: /* @__PURE__ */ jsx(Arrow, { mirrored: true })
			}),
			/* @__PURE__ */ jsx(Button, {
				disabled: !canReset,
				onPress: onReset,
				children: messages.reset
			}),
			onCheck !== void 0 && /* @__PURE__ */ jsx(Button, {
				disabled: !canCheck,
				onPress: onCheck,
				children: messages.check
			}),
			onHint !== void 0 && /* @__PURE__ */ jsx(Button, {
				disabled: !canHint,
				busy: hintBusy,
				onPress: onHint,
				children: messages.hint
			})
		]
	});
}
// players/guchopa/components/HintPanel.tsx
/**
* The height of an element in pixels, as it is laid out, whatever a transition
* draws meanwhile. `NaN` where nothing is laid out, as in a test.
*/
function heightOf(element) {
	return Number.parseFloat(getComputedStyle(element).height);
}
/** One hand in a list of the panel, or the place of a cell that holds none. */
function Slot({ hand, symbols, placed = false, agreeing = false }) {
	return /* @__PURE__ */ jsx("span", {
		className: "guchopa-hint-slot",
		"data-placed": placed || void 0,
		"data-agreeing": agreeing || void 0,
		children: hand !== null && /* @__PURE__ */ jsx("span", {
			className: "guchopa-hand",
			"data-hand": hand,
			children: symbols.hands[hand].render()
		})
	});
}
/** Ways to fill a line, one row of hands for each. */
function Rows({ rows, symbols, isPlaced, isAgreeing = () => false }) {
	const size = Math.max(0, ...rows.map((row) => row.hands.length));
	return /* @__PURE__ */ jsx("div", {
		className: "guchopa-hint-completions",
		style: customProperties({ "--guchopa-n": size }),
		children: rows.map((row, index) => /* @__PURE__ */ jsx("div", {
			className: "guchopa-hint-completion",
			role: "img",
			"aria-label": row.label,
			children: row.hands.map((hand, position) => /* @__PURE__ */ jsx(Slot, {
				hand,
				symbols,
				placed: isPlaced(position),
				agreeing: isAgreeing(position)
			}, position))
		}, index))
	});
}
function Piece({ piece, symbols }) {
	switch (piece.kind) {
		case "text": return /* @__PURE__ */ jsx("p", {
			className: "guchopa-hint-paragraph",
			children: piece.text
		});
		case "conclusion": return /* @__PURE__ */ jsx("p", {
			className: "guchopa-hint-conclusion",
			children: piece.text
		});
		case "list": return /* @__PURE__ */ jsx("ul", {
			className: "guchopa-hint-list",
			children: piece.items.map((item, index) => /* @__PURE__ */ jsx("li", { children: item }, index))
		});
		case "completions": return /* @__PURE__ */ jsx(Rows, {
			rows: piece.rows,
			symbols,
			isPlaced: (position) => piece.placed.includes(position),
			isAgreeing: (position) => piece.agreeing.includes(position)
		});
		case "fits": return /* @__PURE__ */ jsx(Rows, {
			rows: piece.rows,
			symbols,
			isPlaced: (position) => piece.placed.includes(position)
		});
		case "units": return /* @__PURE__ */ jsx("div", {
			className: "guchopa-hint-units",
			children: piece.units.map((unit, index) => /* @__PURE__ */ jsxs("div", {
				className: "guchopa-hint-unit",
				role: "group",
				"aria-label": unit.name,
				children: [/* @__PURE__ */ jsx("span", {
					className: "guchopa-hint-unit-name",
					"aria-hidden": "true",
					children: unit.name
				}), unit.ways.map((way, at) => /* @__PURE__ */ jsxs("div", {
					className: "guchopa-hint-way",
					role: "img",
					"aria-label": way.label,
					"data-status": way.status,
					children: [way.hands.map((hand, position) => /* @__PURE__ */ jsx(Slot, {
						hand,
						symbols,
						placed: hand !== piece.hand
					}, position)), /* @__PURE__ */ jsx("span", {
						className: "guchopa-hint-count",
						children: way.count
					})]
				}, at))]
			}, index))
		});
	}
}
/** A frame of a hint: its title, its place among the others, and its pieces. */
function Frame({ frame, position, total, symbols, messages }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "guchopa-hint-frame",
		"data-kind": frame.kind,
		children: [/* @__PURE__ */ jsxs("p", {
			className: "guchopa-hint-head",
			children: [/* @__PURE__ */ jsx("span", {
				className: "guchopa-hint-title",
				children: frame.title
			}), total > 1 && /* @__PURE__ */ jsx("span", {
				className: "guchopa-hint-progress",
				children: messages.hints.progress(position + 1, total)
			})]
		}), frame.pieces.map((piece, at) => /* @__PURE__ */ jsx(Piece, {
			piece,
			symbols
		}, at))]
	});
}
/**
* Shows a hint one frame at a time, with buttons to step back and forth, to
* apply the hint from its last frame and to close it. The panel is part of
* the page, not a dialog: it belongs under the board or beside it, so the
* board stays usable while the hint is read. When a frame does not fit into
* the window, the page scrolls just far enough to show the panel. When the
* panel is given less height than a frame needs, the text of the frame
* scrolls inside it and the buttons stay in view.
*
* The buttons lie under the text, and texts differ in length. So that the
* buttons do not wander while a hint is read, the panel never gets shorter as
* long as the hint is open: it keeps the largest height that one of its
* frames has had so far.
*
* Assistive technology hears every frame, because the text sits in a live
* region that exists before the first frame arrives. Render the panel for
* as long as hints can be asked for, and pass `frames` while one is open.
*/
function HintPanel({ frames, index, onIndexChange, onApply, onClose, applyLabel, symbols = handSymbols, messages = defaultMessages, theme, className, ref }) {
	const { hints } = messages;
	const root = useRef(null);
	const text = useRef(null);
	const leading = useRef(null);
	const copies = useRef(null);
	/** The largest height that the panel has had for the hint on show, in pixels. */
	const kept = useRef(0);
	/** The height of the longest frame of the hint on show, in pixels. */
	const longest = useRef(NaN);
	/** The hint whose frames have been measured. */
	const [measured, setMeasured] = useState(null);
	const [scrolls, setScrolls] = useState(false);
	useImperativeHandle(ref, () => ({
		focus() {
			leading.current?.focus();
		},
		hasFocus() {
			return root.current?.contains(document.activeElement) ?? false;
		},
		fullHeight() {
			const [panel, region] = [root.current, text.current];
			if (panel === null || region === null) return NaN;
			return heightOf(panel) - heightOf(region) + longest.current;
		}
	}), []);
	const total = frames?.length ?? 0;
	const position = Math.min(Math.max(index, 0), total - 1);
	const frame = frames?.[position];
	const last = position === total - 1;
	const open = frame !== void 0;
	useLayoutEffect(() => {
		const panel = root.current;
		if (panel === null || !open) return;
		return () => {
			kept.current = 0;
			longest.current = NaN;
			setMeasured(null);
			panel.style.removeProperty("--guchopa-hint-kept");
		};
	}, [open, frames]);
	useLayoutEffect(() => {
		if (copies.current === null) return;
		longest.current = Math.max(...Array.from(copies.current.children, heightOf));
		setMeasured(frames);
	}, [frames]);
	useLayoutEffect(() => {
		const panel = root.current;
		const region = text.current;
		if (panel === null || region === null || !open) return;
		region.scrollTop = 0;
		const measure = () => {
			const height = heightOf(panel);
			if (height > kept.current) {
				kept.current = height;
				panel.style.setProperty("--guchopa-hint-kept", `${height}px`);
			}
			setScrolls(region.scrollHeight > region.clientHeight + 1);
		};
		measure();
		if (typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver(measure);
		observer.observe(region);
		return () => {
			observer.disconnect();
		};
	}, [
		open,
		frames,
		position
	]);
	useEffect(() => {
		if (open) show(root.current);
	}, [open, position]);
	return /* @__PURE__ */ jsxs(Root, {
		ref: root,
		theme,
		className: classNames("guchopa-hint", className),
		role: frame === void 0 ? void 0 : "region",
		"aria-label": frame === void 0 ? void 0 : hints.panel,
		"data-open": frame !== void 0 || void 0,
		children: [
			/* @__PURE__ */ jsx("div", {
				ref: text,
				className: "guchopa-hint-text",
				"aria-live": "polite",
				"aria-atomic": "true",
				tabIndex: open && scrolls ? 0 : void 0,
				"data-scrolls": open && scrolls || void 0,
				children: frame !== void 0 && /* @__PURE__ */ jsx(Frame, {
					frame,
					position,
					total,
					symbols,
					messages
				}, position)
			}),
			open && frames !== measured && /* @__PURE__ */ jsx("div", {
				ref: copies,
				className: "guchopa-hint-copies",
				"aria-hidden": "true",
				children: frames?.map((copy, at) => /* @__PURE__ */ jsx(Frame, {
					frame: copy,
					position: at,
					total,
					symbols,
					messages
				}, at))
			}),
			frame !== void 0 && /* @__PURE__ */ jsxs("div", {
				className: "guchopa-hint-actions",
				children: [
					total > 1 && /* @__PURE__ */ jsx(Button, {
						disabled: position === 0,
						onPress: () => {
							onIndexChange(position - 1);
						},
						children: hints.back
					}),
					/* @__PURE__ */ jsx(Button, {
						ref: leading,
						variant: "primary",
						onPress: () => {
							if (last) onApply();
							else onIndexChange(position + 1);
						},
						children: last ? applyLabel ?? hints.apply : hints.next
					}),
					/* @__PURE__ */ jsx("span", { className: "guchopa-hint-spacer" }),
					/* @__PURE__ */ jsx(Button, {
						variant: "quiet",
						onPress: onClose,
						children: hints.close
					})
				]
			})
		]
	});
}
// players/guchopa/components/host.ts
/**
* Calls a function that the host passed, if it passed one. An error that it
* throws is reported like one that nobody caught and ends there, so that a
* mistake of the host does not leave the input that led to the call half done.
*/
function callHost(handler, ...args) {
	try {
		handler?.(...args);
	} catch (error) {
		if (typeof reportError === "function") reportError(error);
		else console.error(error);
	}
}
// players/guchopa/components/keyboard.ts
var HAND_KEYS = {
	1: 0,
	r: 0,
	2: 1,
	p: 1,
	3: 2,
	s: 2
};
function onBoard(action) {
	return {
		action,
		onBoard: true
	};
}
/**
* The keyboard of the player:
*
* - the arrow keys move the selection;
* - `1` or `R` places rock, `2` or `P` paper and, with three hands in play,
*   `3` or `S` scissors. With three hands these keys do what the buttons of
*   the palette do: a hand that the cell holds already is taken out again,
*   and with `noting` they write the note of the cell;
* - `N` turns the notes on or off, with three hands only;
* - `0`, Backspace and Delete empty the cell, or clear the note of an empty
*   one;
* - Space and Enter cycle the cell: empty, every hand, and empty again;
* - Ctrl+Z or Cmd+Z undoes; with Shift, and as Ctrl+Y, it redoes;
* - `H` asks for a hint;
* - Escape removes the selection.
*
* Returns `null` for every other key, which the player then leaves alone.
* `at` is the time of the key press in milliseconds, for cycling.
*/
function keyCommand(stroke, rules, at, noting = false) {
	if (stroke.altKey) return null;
	const key = stroke.key.length === 1 ? stroke.key.toLowerCase() : stroke.key;
	if (stroke.ctrlKey || stroke.metaKey) {
		if (key === "z") return {
			action: { type: stroke.shiftKey ? "redo" : "undo" },
			onBoard: false
		};
		if (key === "y" && !stroke.metaKey && !stroke.shiftKey) return {
			action: { type: "redo" },
			onBoard: false
		};
		return null;
	}
	switch (key) {
		case "ArrowUp": return onBoard({
			type: "move",
			direction: "up"
		});
		case "ArrowDown": return onBoard({
			type: "move",
			direction: "down"
		});
		case "ArrowLeft": return onBoard({
			type: "move",
			direction: "left"
		});
		case "ArrowRight": return onBoard({
			type: "move",
			direction: "right"
		});
		case " ":
		case "Enter": return onBoard({
			type: "cycle",
			at
		});
		case "0":
		case "Backspace":
		case "Delete": return onBoard({ type: "clear" });
		case "h": return {
			action: { type: "hint" },
			onBoard: false
		};
		case "n": return rules.hands === 3 ? {
			action: { type: "notes" },
			onBoard: false
		} : null;
		case "Escape": return {
			action: {
				type: "select",
				cell: null
			},
			onBoard: false
		};
	}
	const hand = HAND_KEYS[key];
	if (hand === void 0 || hand >= rules.hands) return null;
	if (rules.hands === 2) return onBoard({
		type: "place",
		hand
	});
	return onBoard({
		type: noting ? "toggleNote" : "toggleHand",
		hand
	});
}
// players/guchopa/components/Palette.tsx
function Eraser() {
	return /* @__PURE__ */ jsx("svg", {
		className: "guchopa-icon",
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx("path", {
			d: "M8.5 5.5H20a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H8.5L2.5 12ZM11 9.2l5.6 5.6M16.6 9.2 11 14.8",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2.2",
			strokeLinecap: "round",
			strokeLinejoin: "round"
		})
	});
}
/** What a switch looks like: a track with a knob, which lies at its end while the switch is on. */
function Switch({ children }) {
	return /* @__PURE__ */ jsxs("span", {
		className: "guchopa-switch",
		children: [/* @__PURE__ */ jsx("span", {
			className: "guchopa-switch-track",
			"aria-hidden": "true"
		}), children]
	});
}
/**
* The buttons with which the three-hand game is entered: one for every hand
* and one to erase, for the selected cell, and under them two switches. One
* turns the hands into parts of the note of an empty cell, the other one
* turns automatic candidates on.
*
* A button of a hand is pressed in while the cell holds the hand or, for
* notes, while the cell shows it. A button that would do nothing is disabled
* and says why, to assistive technology in its description and to everybody
* when it is pressed.
*/
function Palette({ state, noting, symbols, messages, onHand, onErase, onRefused, onNotingChange, onAutoCandidatesChange }) {
	const { palette } = messages;
	const { selected } = state;
	const content = selected === null ? null : handAt(state.cells, selected);
	const shown = selected === null ? 0 : shownNote(state, selected);
	/** What is common to the buttons of the first row: whether they work, and what they say if not. */
	const access = (hand) => {
		const reason = entryRefusal(state, hand, noting);
		if (reason === null) return {};
		return {
			disabled: true,
			description: palette.refused({
				reason,
				hand: hand === null ? null : symbols.hands[hand].label
			}),
			onRefused: () => {
				onRefused(reason, hand);
			}
		};
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "guchopa-palette",
		role: "group",
		"aria-label": palette.label,
		children: [/* @__PURE__ */ jsxs("div", {
			className: "guchopa-palette-hands",
			children: [handsInPlay(state.puzzle.rules).map((hand) => {
				const { label, render } = symbols.hands[hand];
				return /* @__PURE__ */ jsx(Button, {
					label: noting ? palette.noteHand(label) : palette.hand(label),
					pressed: noting ? (shown & maskOf(hand)) !== 0 : content === hand,
					...access(hand),
					onPress: () => {
						onHand(hand);
					},
					children: /* @__PURE__ */ jsx("span", {
						className: "guchopa-palette-cell",
						children: noting ? /* @__PURE__ */ jsx(NoteView, {
							note: maskOf(hand),
							symbols
						}) : /* @__PURE__ */ jsx("span", {
							className: "guchopa-hand",
							"data-hand": hand,
							children: render()
						})
					})
				}, hand);
			}), /* @__PURE__ */ jsx(Button, {
				label: palette.erase,
				...access(null),
				onPress: onErase,
				children: /* @__PURE__ */ jsx(Eraser, {})
			})]
		}), /* @__PURE__ */ jsxs("div", {
			className: "guchopa-palette-switches",
			children: [/* @__PURE__ */ jsx(Button, {
				checked: noting,
				onPress: () => {
					onNotingChange(!noting);
				},
				children: /* @__PURE__ */ jsx(Switch, { children: palette.notes })
			}), /* @__PURE__ */ jsx(Button, {
				checked: state.autoCandidates,
				onPress: () => {
					onAutoCandidatesChange(!state.autoCandidates);
				},
				children: /* @__PURE__ */ jsx(Switch, { children: palette.autoCandidates })
			})]
		})]
	});
}
// players/guchopa/components/Player.tsx
/** A hint request that takes longer than this says that it is still running. */
var SEARCH_NOTICE_MS = 600;
var tellSearching = ({ hints }) => hints.searching;
/**
* What was told at an earlier render, for as long as what is told now says the
* same. A host may write its messages or its symbols in place, anew at each of
* its renders; what goes by the object, as the panel and the board go by the
* frames of a hint, would take every one of them for a new hint.
*/
function useSame(told) {
	const [kept, setKept] = useState(told);
	if (kept === told || sameValue(kept, told)) return kept;
	setKept(told);
	return told;
}
/** The room that stays free above the board and under an open hint, in CSS pixels. */
var STAGE_MARGIN = 8;
/** The least height that an open hint is held to, in CSS pixels: a few lines above the buttons. */
var HINT_MIN_ROOM = 160;
/**
* How much of a button the panel of a hint gives way for where the window cuts
* off the rest, in CSS pixels.
*/
var BUTTON_STRIP = 12;
/**
* How little of a button is still worth a lower panel, in CSS pixels: a finger
* reaches a strip of that height.
*/
var BUTTON_LEAST = 4;
function start({ puzzle, solution, autoCandidates }) {
	return createGame(puzzle, solution, { autoCandidates });
}
/**
* A playable puzzle: the board with pointer and keyboard input, undo and
* redo, reset, a check against the solution, hints from an engine and a
* banner on completion.
*
* With two hands, a tap or click on a cell selects it and advances it to its
* next hand: empty, rock, paper and empty again. With three hands it only
* selects the cell. A palette under the board then has a button for every
* hand and one to erase, and two switches: one makes the buttons write the
* note of an empty cell, the other one shows automatic candidates.
*
* The keyboard works while the focus is anywhere inside the player, so
* several players can share a page: the arrow keys move the selection; `1`
* or `R` places rock, `2` or `P` paper and, with three hands, `3` or `S`
* scissors; `0`, Backspace and Delete empty the cell; Space and Enter cycle
* it; Ctrl+Z or Cmd+Z undoes and, with Shift or as Ctrl+Y, redoes; `H` asks
* for a hint; Escape closes an open hint and otherwise removes the selection.
* With three hands, `N` turns the notes on and off, and the keys of the hands
* and of erasing do what the buttons of the palette do.
*
* The button with the question mark opens the rules of the game.
*
* A hint opens in a panel under the board and explains the next step in
* stages: first where to look, then why, and at the end it offers to apply
* the step. Every hint that is shown counts in the `assists`, once per board.
* When entries are wrong, the player marks them instead, as a check does;
* when the engine finds no step, the player offers to reveal one cell. Any
* change of the board closes the hint.
*
* Throws while rendering when the puzzle and the solution do not belong
* together, as `createGame` does.
*/
function Player(props) {
	const [loaded, setLoaded] = useState({
		puzzle: props.puzzle,
		solution: props.solution,
		game: 0
	});
	let current = loaded;
	if (loaded.puzzle !== props.puzzle || loaded.solution !== props.solution) {
		current = {
			puzzle: props.puzzle,
			solution: props.solution,
			game: loaded.game + 1
		};
		setLoaded(current);
	}
	return /* @__PURE__ */ jsx(Game, { ...props }, current.game);
}
function Game({ puzzle, solution, difficulty, engine: hintEngine, assist = "hint", hintPlacement = "below", howToPlay = true, onNewPuzzle, autoCandidates, onAutoCandidatesChange, onSolved, celebrate, completionBanner = "scroll", onAction, onHintRequest, symbols = handSymbols, messages = defaultMessages, ruleFeedback = "live", theme, className }) {
	const [state, dispatch] = useReducer(gameReducer, {
		puzzle,
		solution,
		autoCandidates
	}, start);
	/** Whether the palette and the keys of the hands write notes; always `false` with two hands. */
	const [noting, setNoting] = useState(false);
	const [notice, setNotice] = useState(null);
	const [hint, setHint] = useState(null);
	const [searching, setSearching] = useState(false);
	const [resetting, setResetting] = useState(false);
	const [leaving, setLeaving] = useState(false);
	const [helping, setHelping] = useState(false);
	const root = useRef(null);
	const stage = useRef(null);
	const board = useRef(null);
	const panel = useRef(null);
	const outcome = useRef(null);
	const helpId = useId();
	const solved = state.status === "solved";
	/** The board is solved, and its host wants the page to stay where it is. */
	const keepsPlace = solved && completionBanner !== "scroll";
	const showsBanner = solved && completionBanner !== "none";
	const offersCheck = assist !== "none";
	const engine = assist === "hint" ? hintEngine : void 0;
	const offersHint = engine !== void 0;
	if (!offersHint && hint !== null) setHint(null);
	/** Numbers the notices. A new one never has the number of one that is gone. */
	const lastNotice = useRef(0);
	/** Numbers the hint requests; an answer counts only while its number is the latest. */
	const request = useRef(0);
	/** The hint that is already counted in the assists: its step, and the hands of its board. */
	const hinted = useRef(null);
	/** What had the focus before the hint took it, and whether to give it back. */
	const focusBeforeHint = useRef(null);
	const returnFocus = useRef(false);
	const solvedHandler = useRef(onSolved);
	const actionHandler = useRef(onAction);
	useEffect(() => {
		solvedHandler.current = onSolved;
		actionHandler.current = onAction;
	});
	const marks = useMemo(() => {
		const found = violations(state.puzzle, state.cells);
		if (ruleFeedback === "live") return violationMarks(found, state.cells);
		const flagged = new Set(state.flagged.map(cellKey));
		return violationMarks(found.filter((violation) => violationMarks([violation], state.cells).cells.some((cell) => flagged.has(cellKey(cell)))), state.cells);
	}, [
		state.puzzle,
		state.cells,
		state.flagged,
		ruleFeedback
	]);
	const notes = useMemo(() => shownNotes({
		puzzle: state.puzzle,
		cells: state.cells,
		notes: state.notes,
		autoCandidates: state.autoCandidates
	}), [
		state.puzzle,
		state.cells,
		state.notes,
		state.autoCandidates
	]);
	const selected = useRef(state.selected);
	useEffect(() => {
		selected.current = state.selected;
	});
	const hintOpen = hint !== null;
	const tellHint = hint?.tell;
	/** The open hint in the words of the host: the same list for as long as it says the same. */
	const frames = useSame(useMemo(() => tellHint?.(messages, symbols) ?? null, [
		tellHint,
		messages,
		symbols
	]));
	useEffect(() => {
		if (hintOpen) {
			const active = document.activeElement;
			const inPlayer = root.current?.contains(active) ?? false;
			if (inPlayer || active === null || active === document.body) {
				focusBeforeHint.current = inPlayer && active instanceof HTMLElement ? active : null;
				panel.current?.focus();
			}
		} else if (returnFocus.current) {
			returnFocus.current = false;
			const before = focusBeforeHint.current;
			focusBeforeHint.current = null;
			const place = before?.isConnected === true ? before : stage.current && elementOfCell(stage.current, selected.current ?? {
				row: 0,
				col: 0
			});
			if (keepsPlace) place?.focus({ preventScroll: true });
			else focusInView(place);
		}
	}, [hintOpen, keepsPlace]);
	const viewHeight = useRef(NaN);
	/** Makes room for the open hint once more, when its words are others; `null` while none is open. */
	const makeRoomAnew = useRef(null);
	/** How high the open panel was before the words of the host changed. */
	const panelHeight = useRef(0);
	useLayoutEffect(() => {
		const element = stage.current;
		const end = outcome.current;
		const below = element?.querySelector(":scope > .guchopa-hint");
		if (!hintOpen || element == null || below == null || end === null) return;
		/** Leaves so many pixels free under the controls. */
		const leave = (room) => {
			end.style.setProperty("margin-block-end", room > 0 ? `${room}px` : "");
		};
		const placeInStage = () => below.offsetParent === element ? below.offsetTop : 0;
		/**
		* Gives the panel its room in the view of the long page, and returns how
		* far down the stage it can reach.
		*/
		const measure = (view) => {
			const above = placeInStage();
			const least = above + HINT_MIN_ROOM;
			const height = [
				view.free,
				view.height,
				window.innerHeight
			].find((all) => all >= least);
			viewHeight.current = Math.min(height ?? view.free, view.height);
			const most = viewHeight.current - 16;
			element.style.setProperty("--guchopa-hint-view", `${most}px`);
			const longest = panel.current?.fullHeight() ?? NaN;
			if (height === void 0 && inReach(below, longest)) {
				element.style.removeProperty("--guchopa-hint-room");
				return 0;
			}
			const under = Math.floor((height ?? least) - above - 16);
			const room = Math.max(Math.min(under, most), HINT_MIN_ROOM);
			element.style.setProperty("--guchopa-hint-room", `${room}px`);
			return above + Math.min(room, longest);
		};
		/**
		* Measures on the page with much more room under the controls than a hint
		* can take, two heights of the window. What scrolls then is what will
		* scroll when the panel has grown. In some hosts the room changes nothing
		* about what scrolls, or moves the player instead, so nothing may be
		* concluded from where the page lies meanwhile. Nothing of this is drawn.
		*/
		const measureLong = () => {
			const before = end.style.getPropertyValue("margin-block-end");
			leave(2 * window.innerHeight);
			const reached = measure(viewOf(element));
			end.style.setProperty("margin-block-end", before);
			return reached;
		};
		/**
		* Nobody scrolls a box with a fixed place that does not scroll by itself,
		* such as a dialog that hangs from the top. Where the longest frame, which
		* reaches so far down the stage, would push the buttons out of the window
		* there, the panel gets lower, but not lower than the least of a hint.
		* Where even that leaves the buttons out, the panel stays as it was: the
		* reader would lose a part of the text and gain nothing. All of this is
		* measured in the pixels of the layout.
		*/
		const keepInWindow = (reached) => {
			if (inReach(below, 0) || end.style.marginBlockEnd !== "") return;
			show(element);
			const scale = scaleOf(element);
			const above = placeInStage();
			const heightNow = () => element.getBoundingClientRect().height / scale;
			/** How far down the stage would end below the window if it were so high. */
			const outWith = (height) => {
				leave(height - heightNow());
				const { top } = element.getBoundingClientRect();
				leave(0);
				return height - (window.innerHeight - top) / scale;
			};
			const longest = Math.max(heightNow(), reached);
			let out = outWith(longest);
			const edge = Number.parseFloat(getComputedStyle(below).paddingBottom) || 0;
			if (!(out > edge)) return;
			const button = below.querySelector(".guchopa-hint-actions > :last-child") ?? below;
			const rise = (below.getBoundingClientRect().bottom - button.getBoundingClientRect().top) / scale;
			const most = rise - BUTTON_STRIP;
			const before = element.style.getPropertyValue("--guchopa-hint-room");
			let room = longest - above;
			do {
				room = Math.max(Math.floor(room - out - STAGE_MARGIN), HINT_MIN_ROOM);
				element.style.setProperty("--guchopa-hint-room", `${room}px`);
				out = outWith(above + room);
			} while (out > most && room > HINT_MIN_ROOM);
			if (!(out > rise - BUTTON_LEAST)) return;
			element.style.setProperty("--guchopa-hint-room", before);
			show(element);
		};
		/** Makes room for the longest frame, and shows a part of the stage together with it. */
		const makeRoom = (shown) => {
			const parts = [
				element,
				below,
				end
			];
			for (const { style } of parts) style.setProperty("transition-property", "opacity, transform", "important");
			const reached = measureLong();
			const growth = reached - element.getBoundingClientRect().height;
			if (growth > 0) {
				shown.style.setProperty("scroll-margin-block-end", `${growth + STAGE_MARGIN}px`);
				showWithRoom(shown, growth, leave);
				shown.style.removeProperty("scroll-margin-block-end");
			}
			keepInWindow(reached);
			for (const { style } of parts) style.removeProperty("transition-property");
		};
		makeRoom(element);
		const measureAgain = () => {
			keepPlace(element, () => {
				keepInWindow(measureLong());
			});
		};
		window.addEventListener("resize", measureAgain);
		makeRoomAnew.current = () => {
			const view = viewOf(element);
			const { top, bottom } = below.getBoundingClientRect();
			if (Math.min(bottom, top + panelHeight.current) <= view.top || top >= view.bottom) {
				measureAgain();
				return;
			}
			const whole = element.getBoundingClientRect().top >= view.top;
			makeRoom(whole ? element : below);
			show(below);
			if (whole && element.getBoundingClientRect().height <= viewHeight.current) show(element);
		};
		return () => {
			makeRoomAnew.current = null;
			window.removeEventListener("resize", measureAgain);
			element.style.removeProperty("--guchopa-hint-view");
			element.style.removeProperty("--guchopa-hint-room");
			end.style.removeProperty("margin-block-end");
		};
	}, [hintOpen]);
	const roomIsFor = useRef(frames);
	useLayoutEffect(() => {
		const before = roomIsFor.current;
		roomIsFor.current = frames;
		if (before !== null && frames !== null && before !== frames) makeRoomAnew.current?.();
	}, [frames]);
	const hintIndex = hint?.index;
	useLayoutEffect(() => {
		const open = stage.current?.querySelector(":scope > .guchopa-hint");
		if (frames !== null) panelHeight.current = open?.getBoundingClientRect().height ?? 0;
	}, [frames, hintIndex]);
	useEffect(() => {
		const element = stage.current;
		if (!hintOpen || element === null) return;
		if (element.getBoundingClientRect().height <= viewHeight.current) show(element);
	}, [hintOpen, hintIndex]);
	const reported = useRef(solved);
	useEffect(() => {
		if (solved && !reported.current) {
			if (!keepsPlace) show(outcome.current);
			callHost(solvedHandler.current, { assists: state.assists });
		}
		reported.current = solved;
	}, [
		solved,
		keepsPlace,
		state.assists
	]);
	const noticeId = notice?.id;
	/** The notice that the page has scrolled to: one that is shown again does not scroll it again. */
	const answered = useRef(0);
	useEffect(() => {
		if (noticeId === void 0 || noticeId === answered.current) return;
		answered.current = noticeId;
		if (keepsPlace) return;
		show(outcome.current);
		const active = document.activeElement;
		if (active !== null && root.current?.contains(active) === true) showAtHeight(active);
	}, [noticeId, keepsPlace]);
	useEffect(() => {
		if (!searching) return;
		const timer = setTimeout(() => {
			setNotice({
				id: lastNotice.current += 1,
				tell: tellSearching,
				refusal: false
			});
		}, SEARCH_NOTICE_MS);
		return () => {
			clearTimeout(timer);
			setNotice((shown) => shown?.tell === tellSearching ? null : shown);
		};
	}, [searching]);
	useLayoutEffect(() => () => {
		request.current += 1;
		setSearching(false);
	}, [offersHint]);
	const announce = (tell, refusal = false) => {
		setNotice({
			id: lastNotice.current += 1,
			tell,
			refusal
		});
	};
	/** Says why `hand` was not entered, or for `null` why nothing was erased. */
	const refuse = (reason, hand) => {
		announce(({ palette }, { hands }) => palette.refused({
			reason,
			hand: hand === null ? null : hands[hand].label
		}), true);
	};
	/** Takes back why a hand was refused, once that may no longer be so. */
	const withdrawRefusal = () => {
		setNotice((shown) => shown?.refusal === true ? null : shown);
	};
	const closeHint = () => {
		if (panel.current?.hasFocus() === true) returnFocus.current = true;
		setHint(null);
	};
	/**
	* Sends an action to the game and tells the host. Every action goes
	* through here: a host replays the game from what it was told.
	*/
	const send = (action) => {
		dispatch(action);
		callHost(actionHandler.current, action);
	};
	/**
	* Sends actions to the game and returns the state they lead to from the
	* state of this render.
	*/
	const run = (...actions) => {
		let next = state;
		for (const action of actions) {
			next = gameReducer(next, action);
			send(action);
		}
		if (!sameBoard(next, state)) {
			setNotice(null);
			if (hint !== null) closeHint();
			request.current += 1;
			setSearching(false);
		} else if (!sameValue(next.selected, state.selected)) withdrawRefusal();
		return next;
	};
	/** Acts on the answer of the engine for the board `asked`, which is still the current one. */
	const receive = (answer, asked) => {
		switch (answer.kind) {
			case "mistakes": {
				const mistakes = findMistakes(asked).length;
				if (mistakes === 0) {
					announce(({ hints }) => hints.failed);
					return;
				}
				send({ type: "check" });
				announce(({ hints }) => hints.mistakes(mistakes));
				return;
			}
			case "step": {
				const { step } = answer;
				const tell = (words, drawings) => hintFrames(step, {
					puzzle: asked.puzzle,
					cells: asked.cells,
					symbols: drawings,
					messages: words
				});
				try {
					tell(messages, symbols);
				} catch {
					announce(({ hints }) => hints.unsupported);
					return;
				}
				const known = hinted.current;
				if (known?.cells !== asked.cells || !sameValue(known.step, step)) {
					hinted.current = {
						cells: asked.cells,
						step
					};
					send({ type: "countHint" });
				}
				setNotice(null);
				setHint({
					tell,
					index: 0,
					ending: {
						kind: "apply",
						actions: step.actions
					}
				});
				return;
			}
			case "stuck": {
				const cell = revealTarget({
					cells: asked.cells,
					selected: selected.current
				});
				if (cell === null) return;
				setNotice(null);
				setHint({
					tell: (words) => [stuckFrame(cell, words)],
					index: 0,
					ending: {
						kind: "reveal",
						cell
					}
				});
				return;
			}
			case "solved": return;
		}
	};
	const canHint = offersHint && !solved && !searching && hint === null;
	const requestHint = () => {
		if (engine === void 0 || !canHint) return;
		callHost(onHintRequest);
		const asked = state;
		const id = request.current += 1;
		setSearching(true);
		setNotice(null);
		new Promise((resolve) => {
			resolve(engine.hint(asked.puzzle, toBoard(asked)));
		}).then((answer) => {
			if (request.current !== id) return;
			setSearching(false);
			receive(answer, asked);
		}, (error) => {
			if (request.current !== id) return;
			setSearching(false);
			const unsupported = engineErrorCode(error) === "unsupported";
			announce(({ hints }) => unsupported ? hints.unsupported : hints.failed);
		});
	};
	const finishHint = () => {
		if (hint === null) return;
		if (hint.ending.kind === "apply") {
			if (sameBoard(run({
				type: "applyHint",
				actions: hint.ending.actions
			}), state)) closeHint();
			return;
		}
		const { cell } = hint.ending;
		const next = run({
			type: "reveal",
			cell
		});
		if (sameBoard(next, state)) {
			closeHint();
			return;
		}
		const hand = handAt(next.cells, cell);
		if (hand !== null) announce(({ hints }, { hands }) => hints.revealed({
			cell,
			hand: hands[hand].label
		}));
	};
	const handleKeyDown = (event) => {
		if (event.defaultPrevented || event.nativeEvent.isComposing) return;
		const target = event.target;
		if (target.closest("input, select, textarea, [contenteditable]") !== null) return;
		const dialog = target.closest("dialog");
		if (dialog !== null && root.current?.contains(dialog) === true) return;
		const { rules } = state.puzzle;
		const command = keyCommand(event, rules, performance.now(), noting);
		if (command === null) return;
		if (command.onBoard && target.closest(".guchopa-hint-text") !== null) return;
		if ((event.key === " " || event.key === "Enter") && target.closest("button, a[href], summary") !== null) return;
		if (command.action.type === "hint") {
			if (!offersHint) return;
			event.preventDefault();
			requestHint();
			return;
		}
		if (command.action.type === "notes") {
			event.preventDefault();
			if (event.repeat) return;
			setNoting(!noting);
			announce(({ palette }) => palette.notesSwitched(!noting));
			return;
		}
		if (event.key === "Escape" && hint !== null) {
			event.preventDefault();
			closeHint();
			return;
		}
		if (event.key === "Escape" && state.selected === null) return;
		event.preventDefault();
		const { action } = command;
		const toggles = action.type === "toggleHand" || action.type === "toggleNote";
		if (toggles && event.repeat) return;
		const focused = cellOfElement(target);
		const next = command.onBoard && state.selected === null && focused !== null ? run({
			type: "select",
			cell: focused
		}, action) : run(action);
		if (command.onBoard && next.selected !== null) {
			const preventScroll = next.status === "solved" && !solved && completionBanner !== "scroll";
			board.current?.focusCell(next.selected, { preventScroll });
		}
		if (toggles && sameBoard(next, state)) {
			const reason = entryRefusal(next, action.hand, noting);
			if (reason !== null) refuse(reason, action.hand);
		}
	};
	const threeHands = state.puzzle.rules.hands === 3;
	const handleTap = (cell) => {
		run(threeHands ? {
			type: "select",
			cell
		} : {
			type: "cycle",
			cell,
			at: performance.now()
		});
	};
	const handleCheck = () => {
		const mistakes = run({ type: "check" }).flagged.length;
		announce((words) => words.checkResult(mistakes));
	};
	const hands = handsInPlay(state.puzzle.rules).map((hand) => symbols.hands[hand].label);
	const frame = frames?.[hint?.index ?? 0];
	return /* @__PURE__ */ jsxs(Root, {
		ref: root,
		theme,
		className: classNames("guchopa-game", className),
		"data-hands": state.puzzle.rules.hands,
		"data-size": state.puzzle.size,
		onKeyDown: handleKeyDown,
		children: [
			(difficulty !== void 0 || onNewPuzzle !== void 0 || howToPlay) && /* @__PURE__ */ jsxs("div", {
				className: "guchopa-header",
				children: [difficulty === void 0 ? /* @__PURE__ */ jsx("span", {}) : /* @__PURE__ */ jsxs("span", {
					className: "guchopa-badge",
					"data-difficulty": difficulty,
					children: [/* @__PURE__ */ jsx("span", {
						"aria-hidden": "true",
						children: messages.difficulty[difficulty]
					}), /* @__PURE__ */ jsx("span", {
						className: "guchopa-visually-hidden",
						children: messages.difficultyLabel(messages.difficulty[difficulty])
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "guchopa-header-actions",
					children: [onNewPuzzle !== void 0 && /* @__PURE__ */ jsx(Button, {
						variant: "quiet",
						onPress: () => {
							if ((hasEntries(state) || hasNotes(state)) && !solved) setLeaving(true);
							else onNewPuzzle();
						},
						children: messages.newPuzzle
					}), howToPlay && /* @__PURE__ */ jsx(Button, {
						variant: "quiet",
						label: messages.help.title,
						onPress: () => {
							setHelping(true);
						},
						children: /* @__PURE__ */ jsx("span", {
							className: "guchopa-help-mark",
							"aria-hidden": "true",
							children: messages.help.mark
						})
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				ref: stage,
				className: "guchopa-stage",
				"data-hint": hintPlacement,
				children: [
					/* @__PURE__ */ jsx(Board, {
						ref: board,
						puzzle: state.puzzle,
						cells: state.cells,
						notes,
						selected: state.selected,
						flagged: state.flagged,
						marks: frame?.marks ?? marks,
						highlight: frame?.highlight,
						solved,
						celebrate,
						symbols,
						messages,
						describedBy: helpId,
						onCellTap: handleTap,
						onCellFocus: (cell) => {
							run({
								type: "select",
								cell
							});
						}
					}),
					/* @__PURE__ */ jsxs("p", {
						id: helpId,
						className: "guchopa-visually-hidden",
						children: [messages.keyboardHelp(hands), threeHands && /* @__PURE__ */ jsxs(Fragment$1, { children: [messages.sentenceGap, messages.palette.keyboardHelp] })]
					}),
					offersHint && /* @__PURE__ */ jsx(HintPanel, {
						ref: panel,
						frames,
						index: hint?.index ?? 0,
						applyLabel: hint?.ending.kind === "reveal" ? messages.hints.reveal : void 0,
						symbols,
						messages,
						onIndexChange: (index) => {
							setHint((open) => open && {
								...open,
								index
							});
						},
						onApply: finishHint,
						onClose: closeHint
					})
				]
			}),
			threeHands && /* @__PURE__ */ jsx(Palette, {
				state,
				noting,
				symbols,
				messages,
				onHand: (hand) => {
					run({
						type: noting ? "toggleNote" : "toggleHand",
						hand
					});
				},
				onErase: () => {
					run({ type: "clear" });
				},
				onRefused: refuse,
				onNotingChange: (on) => {
					setNoting(on);
					withdrawRefusal();
				},
				onAutoCandidatesChange: (on) => {
					run({
						type: "setAutoCandidates",
						on
					});
					onAutoCandidatesChange?.(on);
				}
			}),
			/* @__PURE__ */ jsx(Controls, {
				messages,
				canUndo: state.past.length > 0,
				canRedo: state.future.length > 0,
				canReset: state.past.length > 0 || state.future.length > 0 || hasEntries(state) || hasNotes(state),
				canCheck: !solved,
				onUndo: () => {
					run({ type: "undo" });
				},
				onRedo: () => {
					run({ type: "redo" });
				},
				onReset: () => {
					setResetting(true);
				},
				onCheck: offersCheck ? handleCheck : void 0,
				onHint: offersHint ? requestHint : void 0,
				canHint,
				hintBusy: searching
			}),
			/* @__PURE__ */ jsxs("div", {
				ref: outcome,
				className: "guchopa-outcome",
				children: [showsBanner && /* @__PURE__ */ jsx(CompletionBanner, {
					messages,
					assists: offersCheck ? state.assists : void 0,
					onNewPuzzle
				}), /* @__PURE__ */ jsxs("p", {
					className: classNames("guchopa-status", showsBanner && "guchopa-visually-hidden"),
					role: "status",
					children: [
						showsBanner && messages.solvedAnnouncement,
						solved && !showsBanner && /* @__PURE__ */ jsx("span", {
							className: "guchopa-visually-hidden",
							children: messages.solvedAnnouncement
						}),
						!solved && notice !== null && /* @__PURE__ */ jsx("span", { children: notice.tell(messages, symbols) }, notice.id)
					]
				})]
			}),
			resetting && /* @__PURE__ */ jsx(ConfirmDialog, {
				title: messages.resetTitle,
				message: hasNotes(state) ? messages.resetMessageWithNotes : messages.resetMessage,
				confirmLabel: messages.resetConfirm,
				cancelLabel: messages.cancel,
				destructive: true,
				onConfirm: () => {
					setResetting(false);
					run({ type: "reset" });
				},
				onCancel: () => {
					setResetting(false);
				}
			}),
			leaving && onNewPuzzle !== void 0 && /* @__PURE__ */ jsx(ConfirmDialog, {
				title: messages.leaveTitle,
				message: hasNotes(state) ? messages.leaveMessageWithNotes : messages.leaveMessage,
				confirmLabel: messages.leaveConfirm,
				cancelLabel: messages.cancel,
				destructive: true,
				onConfirm: () => {
					setLeaving(false);
					onNewPuzzle();
				},
				onCancel: () => {
					setLeaving(false);
				}
			}),
			helping && /* @__PURE__ */ jsx(HowToPlay, {
				rules: state.puzzle.rules,
				checks: offersCheck,
				hints: offersHint,
				liveFeedback: ruleFeedback === "live",
				symbols,
				messages,
				onClose: () => {
					setHelping(false);
				}
			})
		]
	});
}
// players/guchopa/components/PuzzleApp.tsx
/**
* How long the app waits before it shows a way out of a wait, in
* milliseconds. Most waits are over sooner, and a button that takes the
* place of the one that was just pressed must not catch the second press
* of a double click.
*/
var MOMENT_MS = 500;
/**
* How long the engine may take to say what it offers before the app
* offers another try, in milliseconds.
*/
var LONG_MS = 6e3;
/**
* How long a wait has lasted: 0 at first, 1 after a moment and 2 after a
* long time. `wait` names what the app waits for, `null` when it waits for
* nothing; another name is another wait, which starts at 0.
*/
function useWaited(wait) {
	const [reached, setReached] = useState(null);
	useEffect(() => {
		if (wait === null) return;
		const timers = [setTimeout(() => {
			setReached({
				wait,
				stage: 1
			});
		}, MOMENT_MS), setTimeout(() => {
			setReached({
				wait,
				stage: 2
			});
		}, LONG_MS)];
		return () => {
			timers.forEach(clearTimeout);
		};
	}, [wait]);
	return reached?.wait === wait ? reached.stage : 0;
}
function failureText({ code, request, fixedSeed }, messages) {
	const { app } = messages;
	switch (code) {
		case "target-not-reached": return request.difficulty === void 0 ? app.failed : app.targetNotReached({
			difficulty: messages.difficulty[request.difficulty],
			seed: request.seed,
			fixed: fixedSeed
		});
		case "unsupported": return app.unsupported;
		case "invalid-request": return app.invalidRequest;
		case "no-solution":
		case "not-unique":
		case "internal": return app.failed;
	}
}
/** The text about the seed of a puzzle, with the seed in it as an element that is selected as a whole. */
function SeedText({ text, seed }) {
	const at = text.indexOf(seed);
	if (at === -1) return text;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		text.slice(0, at),
		/* @__PURE__ */ jsx("span", {
			className: "guchopa-app-seed",
			children: seed
		}),
		text.slice(at + seed.length)
	] });
}
/**
* A whole puzzle app around an engine: a form that asks for a puzzle, the
* player for the puzzle that the engine generates, and under it the settings
* and the seed that give this puzzle again.
*
* The form is built from `engine.info()`: it offers the sizes, clue styles
* and difficulties that the engine lists, and the choice between games when
* there is more than one. An empty seed field asks `engine.randomSeed()` for
* a seed. A request that fails leaves the form in place and says why. The
* form stays usable while the engine works: a change to it withdraws the
* request, whose answer is dropped when it arrives. An
* initial request is held to the same list: what the engine does not offer
* gives way to the nearest thing that it offers.
*
* The player of a three-hand puzzle starts with automatic candidates when they
* were on at the end of the one before.
*
* The app never touches the address bar or any storage. A host that wants
* links to puzzles passes `initialRequest` and listens to `onGenerated` and
* `onCleared`.
*/
function PuzzleApp({ engine, initialRequest, onGenerated, onCleared, onRetry, onSolved, celebrate, completionBanner, hintPlacement, symbols = handSymbols, messages = defaultMessages, theme, className }) {
	const [firstJob] = useState(() => initialRequest == null ? null : {
		id: 0,
		request: initialRequest,
		fixedSeed: true,
		origin: "initial"
	});
	const [offer, setOffer] = useState({ status: "loading" });
	/** Counts how often the engine was asked what it offers. */
	const [asked, setAsked] = useState(0);
	const [wanted, setWanted] = useState(() => firstJob === null ? {} : settingsOf(firstJob.request));
	const [seedText, setSeedText] = useState("");
	const [seedInvalid, setSeedInvalid] = useState(false);
	const [job, setJob] = useState(firstJob);
	const [failure, setFailure] = useState(null);
	const [shown, setShown] = useState(null);
	const [helping, setHelping] = useState(false);
	/** Whether the next puzzle with three hands starts with automatic candidates: as the last one ended. */
	const [autoCandidates, setAutoCandidates] = useState(false);
	const root = useRef(null);
	const seedField = useRef(null);
	const generateButton = useRef(null);
	/** The number of the latest question about what the engine offers. */
	const asking = useRef(0);
	/** The number of the latest request. */
	const latest = useRef(0);
	/** Whether the app is mounted: answers that arrive later are dropped. */
	const mounted = useRef(false);
	/** The view changed under the focus, which is to move to the app itself. */
	const refocus = useRef(false);
	/** The initial request waits for the engine to say what it offers. */
	const initialWaits = useRef(firstJob !== null);
	const generatedHandler = useRef(onGenerated);
	useEffect(() => {
		generatedHandler.current = onGenerated;
	});
	const run = (started) => {
		const current = () => mounted.current && latest.current === started.id;
		new Promise((resolve) => {
			resolve(engine.generate(started.request));
		}).then((result) => {
			if (!current()) return;
			refocus.current = root.current?.contains(document.activeElement) ?? false;
			setJob(null);
			setFailure(null);
			setShown({
				request: started.request,
				result
			});
			setWanted(settingsOf(started.request));
			setSeedText("");
			setSeedInvalid(false);
			generatedHandler.current?.(started.request, result);
		}, (error) => {
			if (!current()) return;
			setJob(null);
			setFailure({
				code: engineErrorCode(error),
				request: started.request,
				fixedSeed: started.fixedSeed
			});
		});
	};
	const loadOffer = () => {
		const question = asking.current;
		const current = () => mounted.current && asking.current === question;
		new Promise((resolve) => {
			resolve(engine.info());
		}).then((info) => {
			if (!current()) return;
			setOffer({
				status: "ready",
				info
			});
			if (firstJob === null || !initialWaits.current) return;
			initialWaits.current = false;
			const request = nearestRequest(info, firstJob.request);
			if (request === null) {
				setJob(null);
				return;
			}
			const first = {
				...firstJob,
				request
			};
			setJob(first);
			setWanted(settingsOf(request));
			run(first);
		}, () => {
			if (current()) setOffer({ status: "failed" });
		});
	};
	/**
	* Asks the engine again what it offers, after the host had its chance to
	* start the engine anew. The button that was pressed goes away, so the
	* focus moves to the app, where the next view appears.
	*/
	const retry = () => {
		onRetry?.();
		asking.current += 1;
		setAsked(asking.current);
		setOffer({ status: "loading" });
		root.current?.focus({ preventScroll: true });
		loadOffer();
	};
	const actions = useRef({ loadOffer });
	useEffect(() => {
		actions.current = { loadOffer };
	});
	const started = useRef(false);
	useEffect(() => {
		mounted.current = true;
		if (!started.current) {
			started.current = true;
			actions.current.loadOffer();
		}
		return () => {
			mounted.current = false;
		};
	}, []);
	useEffect(() => {
		if (!refocus.current) return;
		refocus.current = false;
		root.current?.focus({ preventScroll: true });
	}, [shown]);
	const settled = useMemo(() => offer.status === "ready" ? settle(offer.info, wanted) : null, [offer, wanted]);
	const generate = () => {
		if (job !== null || settled === null) return;
		const typed = seedText.trim();
		const seed = typed === "" ? engine.randomSeed() : parseSeed(typed);
		if (seed === null) {
			setSeedInvalid(true);
			seedField.current?.focus();
			return;
		}
		const next = {
			id: latest.current += 1,
			request: requestFor(settled.settings, seed),
			fixedSeed: typed !== "",
			origin: "form"
		};
		setJob(next);
		setFailure(null);
		run(next);
	};
	const cancel = () => {
		if (job === null) return;
		latest.current += 1;
		initialWaits.current = false;
		setJob(null);
		if (job.origin === "initial") {
			root.current?.focus({ preventScroll: true });
			onCleared?.();
		} else generateButton.current?.focus({ preventScroll: true });
	};
	/**
	* The form changed while the engine works on a request. That request is
	* for a puzzle that the form no longer asks for, so its answer is dropped
	* like that of a cancelled one.
	*/
	const supersede = () => {
		if (job === null) return;
		latest.current += 1;
		setJob(null);
	};
	const newPuzzle = () => {
		refocus.current = true;
		setShown(null);
		setFailure(null);
		onCleared?.();
	};
	const offerWaited = useWaited(offer.status === "loading" ? `offer ${asked}` : null);
	const jobWaited = useWaited(job === null ? null : `job ${job.id} ${asked}`);
	const { app } = messages;
	/** Offered when the engine has not said for a long time what it offers. */
	const stalled = offerWaited === 2;
	let view;
	if (shown !== null) {
		const { request, result } = shown;
		view = /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(Player, {
			puzzle: result.puzzle,
			solution: result.solution,
			difficulty: result.difficulty,
			engine,
			hintPlacement,
			onNewPuzzle: newPuzzle,
			onSolved,
			celebrate,
			completionBanner,
			autoCandidates,
			onAutoCandidatesChange: setAutoCandidates,
			symbols,
			messages
		}), /* @__PURE__ */ jsxs("ul", {
			className: "guchopa-app-summary",
			"aria-label": app.summaryLabel,
			children: [app.summary({
				hands: request.rules.hands,
				size: request.size,
				style: result.style,
				difficulty: request.difficulty === void 0 ? null : messages.difficulty[request.difficulty]
			}).map((item, index) => /* @__PURE__ */ jsx("li", {
				"data-separator": index > 0 ? app.summarySeparator : void 0,
				children: item
			}, index)), /* @__PURE__ */ jsx("li", {
				"data-separator": app.summarySeparator,
				children: /* @__PURE__ */ jsx(SeedText, {
					text: app.summarySeed(result.seed),
					seed: result.seed
				})
			})]
		})] }, "puzzle");
	} else if (offer.status === "failed") view = /* @__PURE__ */ jsxs("div", {
		className: "guchopa-app-note",
		children: [/* @__PURE__ */ jsx("p", {
			role: "alert",
			children: app.infoFailed
		}), /* @__PURE__ */ jsx("div", {
			className: "guchopa-app-note-actions",
			children: /* @__PURE__ */ jsx(Button, {
				onPress: retry,
				children: app.retry
			})
		})]
	}, "failed");
	else if (job?.origin === "initial") view = /* @__PURE__ */ jsxs("div", {
		className: "guchopa-app-note",
		children: [/* @__PURE__ */ jsxs("p", {
			role: "status",
			children: [/* @__PURE__ */ jsx("span", { children: app.preparing }), stalled && /* @__PURE__ */ jsx("span", { children: app.slow })]
		}), /* @__PURE__ */ jsxs("div", {
			className: "guchopa-app-note-actions",
			children: [stalled && /* @__PURE__ */ jsx(Button, {
				onPress: retry,
				children: app.retry
			}), jobWaited > 0 && /* @__PURE__ */ jsx(Button, {
				onPress: cancel,
				children: messages.cancel
			})]
		})]
	}, "preparing");
	else if (offer.status === "loading") view = /* @__PURE__ */ jsxs("div", {
		className: "guchopa-app-note",
		children: [/* @__PURE__ */ jsxs("p", {
			role: "status",
			children: [/* @__PURE__ */ jsx("span", { children: app.loading }), stalled && /* @__PURE__ */ jsx("span", { children: app.slow })]
		}), /* @__PURE__ */ jsx("div", {
			className: "guchopa-app-note-actions",
			children: stalled && /* @__PURE__ */ jsx(Button, {
				onPress: retry,
				children: app.retry
			})
		})]
	}, "loading");
	else if (settled === null) view = /* @__PURE__ */ jsx("div", {
		className: "guchopa-app-note",
		children: /* @__PURE__ */ jsx("p", {
			role: "alert",
			children: app.nothingOffered
		})
	}, "nothing");
	else {
		const { settings, options } = settled;
		view = /* @__PURE__ */ jsx(GenerateForm, {
			settings,
			options,
			onSettingsChange: (change) => {
				supersede();
				setWanted({
					...settings,
					...change
				});
				setFailure(null);
			},
			seed: seedText,
			seedInvalid,
			onSeedChange: (text) => {
				supersede();
				setSeedText(text);
				setSeedInvalid(false);
				setFailure(null);
			},
			busy: job !== null,
			status: jobWaited > 0 ? app.generating : null,
			error: failure === null ? null : failureText(failure, messages),
			onGenerate: generate,
			onCancel: cancel,
			onHelp: () => {
				setHelping(true);
			},
			symbols,
			messages,
			seedRef: seedField,
			generateRef: generateButton
		}, "form");
	}
	const label = shown === null ? app.label : app.shownLabel({
		hands: shown.request.rules.hands,
		size: shown.request.size,
		style: shown.result.style,
		difficulty: shown.request.difficulty === void 0 ? null : messages.difficulty[shown.request.difficulty],
		seed: shown.result.seed
	});
	return /* @__PURE__ */ jsxs(Root, {
		ref: root,
		theme,
		className: classNames("guchopa-app", className),
		tabIndex: -1,
		role: "group",
		"aria-label": label,
		children: [view, helping && settled !== null && /* @__PURE__ */ jsx(HowToPlay, {
			rules: { hands: settled.settings.hands },
			symbols,
			messages,
			onClose: () => {
				setHelping(false);
			}
		})]
	});
}
// players/guchopa/symbols/letters.tsx
function letter(character) {
	return /* @__PURE__ */ jsx("svg", {
		className: "guchopa-glyph",
		viewBox: "0 0 48 48",
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx("text", {
			x: "24",
			y: "25",
			fill: "currentColor",
			fontSize: "36",
			fontWeight: "700",
			textAnchor: "middle",
			dominantBaseline: "central",
			children: character
		})
	});
}
/** Plain letters: R, P and S. */
var letterSymbols = { hands: [
	{
		label: "rock",
		render: () => letter("R")
	},
	{
		label: "paper",
		render: () => letter("P")
	},
	{
		label: "scissors",
		render: () => letter("S")
	}
] };
// players/guchopa/engine/wasm.ts
/**
* The engine that runs in the browser, in the WebAssembly `guchopa-wasm`.
*
* `load` resolves to the module once it can be called. It runs before every
* call, so it should load the module only once.
*/
function wasmEngine(load) {
	/** Calls the module with `run`, and rejects with the errors of `Engine`. */
	async function call(run) {
		try {
			return run(await load());
		} catch (error) {
			throw toEngineError(error);
		}
	}
	return {
		info: () => call((module) => module.info()),
		generate: (request) => call((module) => module.generate(request)),
		hint: (puzzle, board) => call((module) => module.hint({
			puzzle,
			board
		})),
		randomSeed
	};
}
export { Board, CYCLE_MERGE_MS, HintPanel, HowToPlay, MAX_HISTORY, MAX_SEED, Player, PuzzleApp, createEngineError, createGame, defaultMessages, engineErrorCode, entryRefusal, findMistakes, gameReducer, handSymbols, handsInPlay, handsOf, hasEntries, hasNotes, hintFrames, isGiven, isSeed, letterSymbols, noteRefusal, parseSeed, quota, randomSeed, revealTarget, sameBoard, shownNote, shownNotes, stuckFrame, toBoard, toEngineError, violationMarks, violations, wasmEngine };
