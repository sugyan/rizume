import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// players/zebra-loop/messages/en.ts
/** "1 line", "2 lines". */
var counted = (count, one, more = `${one}s`) => `${count} ${count === 1 ? one : more}`;
var capital = (text) => text[0].toUpperCase() + text.slice(1);
/** The number of a round of a what-if, as it stands on the marks in the picture. */
var round = (index) => "①②③④⑤⑥⑦⑧⑨"[index] ?? `${index + 1}.`;
/** "2 lines", or "no line". */
var orNo = (count, one) => count === 0 ? `no ${one}` : counted(count, one);
/** "2", or "none". */
var orNone = (count) => count === 0 ? "none" : `${count}`;
var often = (count) => [
	"never",
	"once",
	"twice"
][count] ?? `${count} times`;
/** What `count` things all are, after a sentence that has counted them. */
var allOf = (count) => count === 1 ? "it is a line" : count === 2 ? "both are lines" : "all are lines";
var BESIDE = {
	above: "above",
	below: "below",
	left: "to the left of",
	right: "to the right of"
};
var BLOCKERS = {
	frame: ["the edge of the board", "the edge of the board"],
	wall: ["a wall", "walls"],
	black: ["a black cell", "black cells"],
	cross: ["an ×", "× marks"]
};
/** "a wall and an ×", "× marks"; the order is that of `BLOCKERS`. */
var blockersText = (blockers) => Object.keys(BLOCKERS).flatMap((kind) => {
	const count = blockers.filter((blocker) => blocker === kind).length;
	const [one, more] = BLOCKERS[kind];
	return count === 0 ? [] : [count === 1 ? one : more];
}).join(" and ");
var markText = (mark) => mark === "line" ? "a line" : "an ×";
/** "a line", "2 lines and an ×", "3 × marks". */
var marksText = (lines, crosses) => [...lines === 0 ? [] : [lines === 1 ? "a line" : `${lines} lines`], ...crosses === 0 ? [] : [crosses === 1 ? "an ×" : `${crosses} × marks`]].join(" and ");
/** "1 line and 2 × marks on the board are wrong." and where to find them. */
var wrongText = (lines, crosses) => {
	const what = [...lines === 0 ? [] : [counted(lines, "line")], ...crosses === 0 ? [] : [counted(crosses, "×", "× marks")]].join(" and ");
	const one = lines + crosses === 1;
	return `${what} on the board ${one ? "is" : "are"} wrong. ` + (one ? "A dashed ring marks it." : "Dashed rings mark them.");
};
/** "2 dark cells and 1 light one". */
var coloursText = (dark, light) => `${counted(dark, "dark cell")} and ${light} light ${light === 1 ? "one" : "ones"}`;
/**
* How the crossings of a grid line are shared between the two colours, after
* a sentence that has named the crossings.
*/
var splitText = (count, dark, light) => {
	const all = count === 2 ? "both" : `all ${count}`;
	if (light === 0) return `${all} are at dark cells of this side and none at light ones`;
	if (dark === 0) return `${all} are at light cells of this side and none at dark ones`;
	return `${dark} of the ${count} ${dark === 1 ? "is at a dark cell" : "are at dark cells"} of this side and ${light} ${light === 1 ? "is at a light one" : "are at light ones"}`;
};
var brokenText = (broken) => {
	switch (broken.kind) {
		case "too-many-lines": return `the framed cell in ${broken.cell} would have ${broken.lines} lines`;
		case "too-few-sides": return broken.left === 0 ? `the loop would have no way into the framed cell in ${broken.cell}` : `the loop would have only one way into the framed cell in ${broken.cell}, and could not leave it again`;
		case "count-exceeded": return `${broken.line} would be crossed ${often(broken.drawn)}` + (broken.before === 0 ? "" : `, ${broken.before} of them drawn already (${broken.before === 1 ? "it glows" : "they glow"} in the picture)`) + ", which is too often";
		case "count-out-of-reach": {
			const { line, drawn, open } = broken;
			return `${line} would have ${drawn === 0 ? "no line" : `only ${counted(drawn, "line")}`} across it and ${open === 0 ? "no open place left" : `${drawn === 0 ? "only " : ""}${counted(open, "open place")}`}, which is not enough`;
		}
		case "early-loop": return `the loop through ${broken.cells} cells would be closed and miss the other ${broken.missed}`;
	}
};
var NAMES = {
	"full-cell": "Full cell",
	"two-open-sides": "Two open sides",
	"no-early-loop": "No early loop",
	"line-count": "Exact count",
	"row-count": "Row or column count",
	"ways-through": "Ways through a cell",
	"two-ways-in": "Two ways in",
	"line-colours": "Colour count at a grid line",
	"area-colours": "Colour count of an area",
	"what-if": "What if?",
	"deep-what-if": "What if? (deep)"
};
/**
* The texts of the player, in English. A host that shows another language, or
* other words, passes its own as `messages`, and can start from these.
*/
var defaultMessages = {
	title: "Zebra Loop",
	howToPlay: "How to play",
	newPuzzle: "New puzzle",
	nextPuzzle: "Next puzzle",
	board: (n) => `Board, ${n}×${n}`,
	tallyNote: "A number like 2/4 means: 2 of its 4 crossings are drawn.",
	size: "Size",
	difficulty: "Difficulty",
	difficulties: {
		easy: "Easy",
		medium: "Medium",
		hard: "Hard",
		expert: "Expert",
		master: "Master"
	},
	seed: "Seed",
	seedRandom: "random",
	generate: "Generate",
	generating: "Generating…",
	seedOf: (seed) => `Seed: ${seed}`,
	lastSeed: (seed) => `Last seed: ${seed}`,
	seedInvalid: "A seed is a whole number from 0 to 18446744073709551615. Leave the field empty for a random one.",
	generateFailed: "The puzzle could not be generated. Try again, or reload the page.",
	notExact: (asked, has) => `No ${asked.toLowerCase()} puzzle was found for this seed; this one is ${has.toLowerCase()}.`,
	autoCrosses: "Auto ×",
	autoCrossesNote: "The faint × marks are automatic: they go on the remaining sides of a cell that has two lines.",
	undo: "Undo",
	redo: "Redo",
	reset: "Reset",
	check: "Check",
	hint: "Hint",
	used: (times) => `Used ${times} ${times === 1 ? "time" : "times"}`,
	help: "Drag to draw, drag back to shorten. Click (tap) between two cells for an ×. Click a line or an × to erase it, or drag along the line again.",
	helpTouch: "Drag to draw, drag back to shorten. Tap between two cells for an ×. Tap a line or an × to erase it, or drag along the line again.",
	solved: "Solved!",
	resetDone: "Board reset. Undo brings the lines and × marks back.",
	resetTitle: "Reset the board?",
	resetMessage: "All lines and × marks go away. Undo brings them back.",
	leaveTitle: "Start a new puzzle?",
	leaveMessage: "The lines and × marks on this board will be lost.",
	leaveConfirm: "New puzzle",
	cancel: "Cancel",
	checkNone: "Nothing on the board is wrong so far.",
	checkSome: (lines, crosses) => {
		const count = (many, one, more) => many === 0 ? [] : [`${many} ${many === 1 ? one : more}`];
		const what = [...count(lines, "line", "lines"), ...count(crosses, "×", "× marks")].join(" and ");
		return lines + crosses === 1 ? `${what} on the board is wrong. A dashed ring marks it.` : `${what} on the board are wrong. Dashed rings mark them.`;
	},
	noHint: "There is no hint for this board.",
	showWhy: "Show why",
	apply: "Apply",
	takeOff: "Remove",
	loopBroken: "The loop is closed, but it breaks a rule (shown in red).",
	splitLead: (line) => `${line[0].toUpperCase()}${line.slice(1)}, by colour:`,
	splitKind: (vertical, dark) => `${dark ? "dark" : "light"} cell ${vertical ? "on the left" : "above"}: `,
	ruleBroken: "Red shows a broken rule.",
	ruleCrowded: (cells) => cells === 1 ? "The cell tinted red has too many lines." : "The cells tinted red have too many lines.",
	ruleEarly: "A loop closes before every cell is visited.",
	ruleNumberOver: (lines) => lines === 1 ? "A red grid line is crossed too often." : `${lines} red grid lines are crossed too often.`,
	ruleNumberShort: (lines) => lines === 1 ? "A red grid line has too few places left for its number." : `${lines} red grid lines have too few places left for their numbers.`,
	sentenceGap: " ",
	nameGap: ": ",
	aboutTechnique: (name) => `About “${name}”`,
	close: "Close",
	gotIt: "Got it",
	contents: "Contents",
	rules: {
		title: "Rules",
		loop: "Draw one closed loop that passes through every cell exactly once; black cells, where a board has them, are left out. The line runs from the centre of a cell to the centre of a neighbouring cell: up, down, left or right.",
		wall: "The loop cannot cross a wall (thick line).",
		count: "A number outside the grid tells how many times the loop crosses that grid line, counted along the whole line from one edge of the board to the other.",
		noCount: "Grid lines without a number can have any count.",
		unique: "Every puzzle has exactly one solution, and it can be found by reasoning alone.",
		checkerboard: "The cells are tinted like a checkerboard. That is no rule, only a help for counting, which the techniques for the harder puzzles use.",
		example: "A puzzle with one wall and five numbers",
		exampleSolved: "The same puzzle solved: the loop crosses the grid line with the 4 at four places, and the one with the 6 at all six",
		black: "Some boards have black cells. There the loop passes through every cell except the black ones exactly once and never enters a black cell.",
		blackExample: "A solved puzzle with two black cells"
	},
	controls: {
		title: "Controls",
		line: "Draw a line",
		lineText: "Drag through the cells, with a finger or the mouse. Going back the way you came takes back the last steps of the drag. A line also takes the place of an ×.",
		erase: "Erase a line",
		eraseText: "Let go and drag along the line again, or click (tap) a side, the border between two cells, to erase the line just there. A drag erases only where there is a line already all the way along it: otherwise it draws the pieces that are missing and keeps the others. Here too, going back takes back the last steps.",
		cross: "Set an ×",
		crossText: "Click (tap) a side to note that the loop does not cross it. Click again to take the × away. With a mouse, a right-click puts an × in place of a line too.",
		autoCross: "Automatic ×",
		autoCrossText: "Once a cell has two lines, its remaining sides get a faint ×. The switch “Auto ×” turns this off and on.",
		tally: "2/4 beside the board",
		tallyText: "Two of the four crossings are drawn. The number turns grey when all of them are drawn.",
		split: "A number",
		splitText: "Click (tap) a number outside the grid to see how its crossings split by the colour of the cells: ● where the cell left of the grid line is dark (the cell above it, for a line between rows), ○ where it is light. Click it again to close it.",
		red: "Red",
		redText: "Red shows a broken rule: a cell that has more than two lines (the cell is tinted, and its lines are red), a loop that closes before every cell is visited, or a number that can no longer be met. A wall or a black cell that is in the way of your line flashes red.",
		undoText: "One step back or forward. A whole drag is one step.",
		resetText: "Takes all lines and × marks away. Undo brings them back.",
		checkText: "Compares your lines and × marks with the solution. A dashed ring marks what is wrong: a line that is not in the solution, or an × where the loop runs. What you have not marked yet is not judged.",
		hintText: "Shows the easiest step that can be worked out from the board as it is. First it only shows where to look. “Show why”, or “Hint” once more, gives the reason with the marks that follow, and “Apply” sets them. If a line or an × on the board is wrong, the hint says so instead. The name of the technique at the top of a hint opens its explanation under “Techniques”. The small number on “Check” and on “Hint” counts how often you have used them in this puzzle.",
		keys: "Keyboard",
		keysText: "The board can be played by key too. Click it first, or go to it with Tab. While you use the keys, four corners mark the cell you are in.",
		moveKeys: "Arrow key",
		moveKeysText: "Goes to the next cell. Walls and black cells do not stop you.",
		lineKeys: "Shift + arrow key",
		lineKeysText: "Draws a line into the next cell and goes there, or erases the line that is there already.",
		crossKeys: "X, then an arrow key",
		crossKeysText: "Sets an × on the side in that direction. An × or a line that is there goes away. After X, arrows in the cell show that a direction is awaited. Esc ends that.",
		splitKeys: "C, then an arrow key",
		splitKeysText: "Splits the number of the grid line on that side of the cell by colour, as a click on the number does, or ends that. After C, arrows in the cell show that a direction is awaited. Esc ends that.",
		escapeKeys: "Esc",
		escapeKeysText: "Closes a hint that is open.",
		undoKeys: "Undo and Redo by key",
		undoKeysText: "Ctrl+Z is Undo, and Ctrl+Y or Shift+Ctrl+Z is Redo (on a Mac Cmd+Z and Shift+Cmd+Z)."
	},
	speech: {
		help: "Arrow keys move from cell to cell. Shift with an arrow key draws a line into the next cell, or erases the one that is there. X and then an arrow key sets a cross on the side in that direction, or takes it away. Ctrl+Z is Undo.",
		helpSplit: "C and then an arrow key splits the number of the grid line on that side by colour, or ends that.",
		counts: "Numbers outside the grid:",
		countBetweenColumns: (left, count) => `Between columns ${left} and ${left + 1}: ${count}.`,
		countBetweenRows: (upper, count) => `Between rows ${upper} and ${upper + 1}: ${count}.`,
		cell: (row, column) => `Row ${row}, column ${column}.`,
		blackCell: "Black cell.",
		dirs: {
			N: "up",
			E: "right",
			S: "down",
			W: "left"
		},
		comma: ", ",
		and: " and ",
		lines: (many, where) => `${many === 1 ? "Line" : "Lines"} ${where}.`,
		crosses: (many, where) => `${many === 1 ? "Cross" : "Crosses"} ${where}.`,
		walls: (many, where) => `${many === 1 ? "Wall" : "Walls"} ${where}.`,
		blackCells: (many, where) => `${many === 1 ? "Black cell" : "Black cells"} ${where}.`,
		edges: (_, where) => `Edge of the board ${where}.`,
		lineDrawn: (where) => `Line drawn ${where}.`,
		lineErased: (where) => `Line erased ${where}.`,
		crossSet: (where) => `Cross set ${where}.`,
		crossErased: (where) => `Cross erased ${where}.`,
		undone: "Undone.",
		redone: "Redone.",
		splitEnded: "Split closed.",
		crossWaits: "Cross: choose a side with an arrow key.",
		crossCancelled: "Cross cancelled.",
		splitWaits: "Split: choose a grid line with an arrow key.",
		splitCancelled: "Split cancelled.",
		noCell: (where) => `No cell ${where}.`,
		wallInTheWay: (where) => `Not possible: wall ${where}.`,
		blackInTheWay: (where) => `Not possible: black cell ${where}.`,
		inBlackCell: "Not possible: this is a black cell.",
		noSplit: "The grid line there has no number that can be split."
	},
	hints: {
		names: NAMES,
		cell: (row, column) => `row ${row}, column ${column}`,
		sideInRow: (row, left) => `in row ${row} between columns ${left} and ${left + 1}`,
		sideInColumn: (column, upper) => `in column ${column} between rows ${upper} and ${upper + 1}`,
		lineBetweenColumns: (left) => `the grid line between columns ${left} and ${left + 1}`,
		lineBetweenRows: (upper) => `the grid line between rows ${upper} and ${upper + 1}`,
		lineWithCountAt: (vertical, count, index) => `the grid line with the ${count} between ${vertical ? "columns" : "rows"} ${index} and ${index + 1}`,
		row: (column, number) => `${column ? "column" : "row"} ${number}`,
		rectangle: (top, bottom, left, right) => {
			const span = (what, from, to) => from === to ? `${what} ${from}` : `${what}s ${from} to ${to}`;
			return `${span("row", top, bottom)}, ${span("column", left, right)}`;
		},
		part: (cells) => counted(cells, "cell"),
		pointers: {
			cell: (cell) => `Look at the lit cell in ${cell}.`,
			chain: (from, to) => `Look at the lit chain of lines and at its two ends, in ${from} and in ${to}.`,
			line: (line) => `Look at ${line}.`,
			row: (row, column, beside) => `Look at ${row} and the grid ${beside.length === 1 ? "line" : "lines"} ${column ? `to the ${beside.join(" and ")} of` : beside.join(" and ")} it.`,
			waysThrough: (cell) => `Look at the lit cell in ${cell}, and at where its open sides lead.`,
			part: (cells) => `Look at the ${counted(cells, "lit cell")}. How can the loop get in and out?`,
			half: (line, half) => `Look at ${line}, and count the dark and the light cells ${BESIDE[half]} it.`,
			area: (area) => `Look at the framed area (${area}), and count its dark and its light cells.`,
			side: (side, assumed, deep) => `Look at the side marked “?”, ${side}. Suppose ${assumed === "line" ? "there were a line across it" : "it had an ×"}, and fill in what follows` + (deep ? ", step by step: in the end a rule is broken." : ": a rule is soon broken.")
		},
		fullCell: (cell, open) => `The cell in ${cell} has its two lines already, and the loop passes through it only once. So its ${open === 1 ? "open side gets" : `${open} open sides get`} an ×.`,
		twoOpenSides: (cell, blockers, open) => {
			const because = blockersText(blockers);
			return `From the cell in ${cell} the loop can only go two ways` + (because === "" ? ". " : `, because of ${because}. `) + "It has to take both, " + (open === 1 ? "and one is a line already, so the other is a line too." : "so both are lines.");
		},
		noEarlyLoop: (side, cells, missed) => `The lit chain of lines joins ${cells} cells, and its two ends are neighbours. A line between them, ${side}, would close a loop that misses the other ${counted(missed, "cell")}. So this side gets an ×.`,
		lineCount: (line, count, { drawn, open, case: end }) => {
			const places = open === 1 ? "place" : "places";
			const head = capital(line);
			if (end === "reached") return (count === 0 ? `${head} is never crossed. ` : `${head} is crossed ${often(drawn)} already, as often as its number says. `) + `So the ${open === 1 ? "" : `${open} `}${places} still open on it ${open === 1 ? "gets" : "get"} an ×.`;
			const at = open === 1 ? "there" : open === 2 ? "at both of them" : "at every one of them";
			return (drawn === 0 ? `${head} has to be crossed ${often(count)}. ` : `${head} is crossed ${often(drawn)} so far and needs ${counted(count - drawn, "more crossing")}. `) + `Exactly ${open} ${places} on it ${open === 1 ? "is" : "are"} still open, so the loop crosses ${at}.`;
		},
		rowCount: ({ row, column, cells, black, crossed, joins, drawn, open, case: end }) => {
			const name = column ? "column" : "row";
			const outside = crossed.reduce((sum, [, count]) => sum + (count ?? 0), 0);
			const [over, under] = crossed.map(([beside, count]) => {
				const at = column ? `on the ${beside}` : beside;
				const what = count === null ? "edge of the board" : "grid line";
				return {
					short: `the one ${at} ${often(count ?? 0)}`,
					whole: count ? `has to cross the ${what} ${at} ${often(count)}` : `never crosses the ${what} ${at}`
				};
			});
			const both = crossed.every(([, count]) => count);
			const places = open === 1 ? "place" : "places";
			return `Two lines meet in each of the ${cells} cells of ${row}${black ? " (black cells do not count)" : ""}, which makes ${2 * cells} line ends. The loop ${over.whole} and ${both ? under.short : under.whole}, which takes ${outside} of these ends. ` + (joins === 0 ? `None is left for a line inside the ${name}, so ` : `The other ${2 * cells - outside} belong to lines inside the ${name}. Each of those has two ends, so there ${joins === 1 ? "is" : "are"} ${counted(joins, "line")}. `) + (end === "reached" ? (joins === 0 ? "" : `${joins === 1 ? "It is" : joins === 2 ? "Both are" : "All are"} drawn already, so `) + `the ${open === 1 ? "" : `${open} `}${places} still open there ${open === 1 ? "gets" : "get"} an ×.` : (drawn === 0 ? "" : `So far ${drawn} ${drawn === 1 ? "is" : "are"} drawn, and ${joins - drawn} ${joins - drawn === 1 ? "is" : "are"} missing. `) + `Exactly ${open} ${places} ${open === 1 ? "is" : "are"} still open there, so ${allOf(open)}.`);
		},
		waysThrough: (cell, cells, missed) => `The cell in ${cell} has three open sides. Two of them lead to the two ends of the lit chain of lines. Taking both would close a loop of ${cells} cells that misses the other ${missed}. So the loop has to take the third side, which is a line.`,
		twoWaysIn: (cells, others, open) => `Only two sides join the ${counted(cells, "lit cell")} to the other ${others}. The loop has to go in through one and come out through the other, ` + (open === 1 ? "and one is a line already, so the other is a line too." : "so both are lines."),
		lineColours: ({ line, count, half, dark, light, black, colour, need, drawn, open, case: end }) => {
			const surplus = Math.abs(dark - light);
			const [more, fewer] = dark > light ? ["dark", "light"] : ["light", "dark"];
			const at = {
				[colour]: need,
				[colour === "dark" ? "light" : "dark"]: count - need
			};
			const places = open === 1 ? "place" : "places";
			const glow = `(${drawn === 1 ? "it glows" : "they glow"} in the picture)`;
			return `The side ${BESIDE[half]} ${line} has ${coloursText(dark, light)}${black ? " (black cells do not count)" : ""}. Every cell has two lines, and a line between two of these cells joins a dark cell and a light one. ` + (surplus === 0 ? "So with as many dark cells as light ones, the crossings are shared evenly" : `So ${surplus} more ${more} ${surplus === 1 ? "cell means" : "cells mean"} ${2 * surplus} more crossings at ${more} cells than at ${fewer} ones`) + `: ${splitText(count, at.dark, at.light)}. ` + (end === "reached" ? (need === 0 ? "So " : `${drawn === 1 ? `The one at a ${colour} cell is` : `The ${drawn} at ${colour} cells are`} drawn already ${glow}, so `) + `the ${open === 1 ? "" : `${open} `}${places} still open at ${open === 1 ? `a ${colour} cell gets` : `${colour} cells get`} an ×.` : `At ${colour} cells ` + (drawn === 0 ? "" : `${drawn} ${drawn === 1 ? "is" : "are"} drawn ${glow} and ${need - drawn} ${need - drawn === 1 ? "is" : "are"} missing, and `) + `exactly ${open} ${places} ${open === 1 ? "is" : "are"} still open, so ${allOf(open)}.`);
		},
		areaColours: (area, { dark, light, black }, leaving) => {
			const surplus = Math.abs(dark - light);
			const [more, fewer] = dark > light ? ["dark", "light"] : ["light", "dark"];
			const { dark: atDark, light: atLight } = leaving;
			const once = surplus === 0 && atDark.drawn === 0 && atLight.drawn === 0;
			/** What crosses the frame at the cells of one colour, and what that can become. */
			const soFar = ({ drawn, open }, frame) => (drawn === 0 ? `no line crosses ${frame}${open > 0 ? " yet" : ""}` : drawn === 1 ? `1 line crosses ${frame}` : `${drawn} lines cross ${frame}`) + ` and ${open === 0 ? "no side is" : open === 1 ? "1 side is" : `${open} sides are`} open` + (open === 0 ? "" : drawn === 0 ? `, so at most ${counted(open, "line")}` : open === 1 ? `, so ${drawn} or ${drawn + 1} lines` : `, so ${drawn} to ${drawn + open} lines`);
			const decided = ["dark", "light"].flatMap((colour) => {
				const { open, case: end } = leaving[colour];
				if (end === null) return [];
				return [`${open === 1 ? `the open side at a ${colour} cell` : `the ${open} open sides at ${colour} cells`} ${end === "reached" ? `${open === 1 ? "gets" : "get"} an ×` : open === 1 ? "is a line" : "are lines"}`];
			});
			const crossing = atDark.drawn + atLight.drawn;
			const glow = crossing === 0 ? "" : crossing === 1 ? " The line that crosses its frame glows in the picture." : " The lines that cross its frame glow in the picture.";
			return `The framed area (${area}) has ${coloursText(dark, light)}${black ? " (black cells do not count)" : ""}. Lines inside it join a dark cell and a light one, so ` + (surplus === 0 ? "as many lines leave it at dark cells as at light ones" : `${2 * surplus} more lines leave it at ${more} cells than at ${fewer} ones`) + (once ? ", and at least 1 of each, since the loop has to get in and out" : "") + `.${glow} At dark cells ${soFar(atDark, "the frame")}; at light cells ${soFar(atLight, "it")}. ` + (surplus === 0 ? `These numbers have to be equal, so each is ${atDark.need}. ` : `With ${2 * surplus} more at ${more} cells, that leaves only one way: ${orNo(atDark.need, "line")} at dark cells and ${orNone(atLight.need)} at light ones. `) + `So ${decided.join(", and ")}.`;
		},
		whatIf: (side, assumed, rounds, broken) => {
			const gain = ({ technique, lines, crosses, line, place }) => marksText(lines, crosses) + (place === void 0 ? "" : ` ${place}`) + ` by “${NAMES[technique]}”` + (line === void 0 ? "" : ` on ${line}`);
			return [
				`Suppose there were ${assumed === "line" ? "a line across" : "an × on"} the side marked “?”, ${side}.` + (rounds.length === 0 ? "" : " Then the numbered marks would follow:"),
				...rounds.map((gains, i) => `${round(i)} ${gains.map(gain).join("; ")}.`),
				`${rounds.length === 0 ? "At once" : "In the end"} a rule is broken, where the picture is red: ${brokenText(broken)}.`,
				`So the side marked “?” ${assumed === "line" ? "gets an ×" : "is a line"}.`
			].join("\n");
		},
		mistakesName: "Mistakes",
		mistakes: (lines, crosses) => `${wrongText(lines, crosses)} Remove ${lines + crosses === 1 ? "it" : "them"} before you go on.`,
		revealName: "No technique helps here",
		reveal: (side, mark) => `None of the techniques leads on from here. This is one mark of the solution: ${markText(mark)} ${side}.`,
		solvedName: "Solved",
		solved: "The loop is complete.",
		techniquesTitle: "Techniques",
		techniquesIntro: "These are the steps that the hints name. A puzzle can be solved with the techniques of its difficulty and of those before it: the easiest ones need only the first four.",
		techniquesList: "The techniques by difficulty",
		techniquesPictures: "In the pictures, yellow tints, bands and glows show where a hint makes you look, and the yellow lines and yellow × marks are what follows.",
		lessons: {
			"full-cell": ["The loop passes through every cell just once. So a cell that has two lines is finished, and each of its other sides gets an ×. The switch “Auto ×” does this for you."],
			"two-open-sides": ["The edge of the board, a wall, a black cell or an × blocks the way. A cell from which the loop can only go two ways must use both of them, so both are lines. The corners are a good place to start."],
			"no-early-loop": ["Never close a loop early: when the two ends of one chain of lines are neighbours, the side between them gets an ×, unless that line completes the whole loop."],
			"line-count": [
				"A grid line that has been crossed as often as its number says is crossed nowhere else: every other place on it gets an ×.",
				"And the other way round: when the places still open on it are exactly as many as the crossings it still needs, the loop crosses at every one of them.",
				"A place with a wall on it, or beside a black cell, is not open."
			],
			"row-count": [
				"Count the loop in pieces: one line joins two neighbouring cells. Two such lines meet in every cell, so a row (or a column) has twice as many line ends as it has cells, black cells not counted.",
				"Every crossing of the two grid lines beside the row takes one of these ends. The rest belong to the lines inside the row, two ends to each line, and that tells how many lines lie inside it.",
				"Both grid lines need a number for this; the edge of the board counts as 0. Then count the places in the row as you do on a grid line: once all its lines are drawn, the other places get an ×, and when only as many places are open as lines are missing, all of them are lines."
			],
			"ways-through": ["Look for a cell without a line that has three open sides. If two of them lead to the two ends of one chain of lines, the loop cannot take both, since that would close it early. So the third side is a line."],
			"two-ways-in": ["When only two sides join a part of the board to the rest, the loop has to go in through one and come out through the other, so both are lines. Look for parts that walls, black cells and × marks have almost cut off."],
			"line-colours": [
				"The cells are tinted like a checkerboard, and every line joins a dark cell and a light one.",
				"Take a grid line with a number, and look only at the cells on one side of it. Every one of them has two line ends. A line between two of these cells uses one end at a dark cell and one at a light cell. The ends that are left over belong to the lines that cross the grid line, one end for each crossing. So every crossing is at a dark cell or at a light cell of this side.",
				"If this side has the same number of dark and light cells, the same number of ends is left over at each colour: half of the crossings are at dark cells and half at light ones. If one colour has one cell more, there are two more crossings at that colour than at the other.",
				"Then count the places on the grid line colour by colour. Once the crossings at one colour are all drawn, every other place at a cell of that colour gets an ×. And when the places still open at that colour are exactly as many as the crossings that are missing there, the loop crosses at every one of them."
			],
			"area-colours": ["The same count works for any part of the board. If a part has the same number of dark and light cells, as many lines leave it at dark cells as at light ones. One dark cell more means two more lines at dark cells, two more mean four, and so on.", "It is most useful for a part where nearly every side of the outline is a line or an × already, and only one or two are still open: try a small block, or a row between two grid lines with numbers."],
			"what-if": ["Suppose that a side is a line, or that it has an ×, and fill in what follows from it with the easy techniques. If that soon breaks a rule, the opposite is true. Try it on a side that decides much around it.", "In the picture of such a hint, the marks with a number, dashed lines and thin × marks, are only a trial. The numbers give the order in which they follow, and only the marks that lead to the broken rule are shown. Red shows where the rule is broken in the end. “Apply” sets none of these marks: it sets the opposite of the mark with the “?”."],
			"deep-what-if": ["The same as “What if?”, but a rule is broken only after three or four rounds of filling in what follows. It is the last resort where nothing else helps, and only the hardest puzzles need it."]
		},
		splitLesson: "A click or tap on the number does this counting for you, for the side to the left of the grid line, or above it: it shows how many crossings there are at dark cells and how many at light ones, how many of them are drawn, and marks the places of each colour."
	}
};
// players/zebra-loop/types.ts
/** The difficulties, from the lowest to the highest. */
var DIFFICULTIES = [
	"easy",
	"medium",
	"hard",
	"expert",
	"master"
];
/** The board sizes that `<PuzzleApp>` offers. */
var PUZZLE_SIZES = [
	6,
	7,
	8,
	9,
	10
];
/**
* The difficulty that a URL or a stored setting names, in any case;
* `undefined` if it is missing or names none.
*/
function normalizeDifficultyParam(raw) {
	const lower = raw?.toLowerCase();
	return DIFFICULTIES.find((difficulty) => difficulty === lower);
}
function isBlack(puzzle, cell) {
	return puzzle.black.includes(cell);
}
/** Whether a side carries a wall. The sides of a black cell need not. */
function hasWall(puzzle, side) {
	return puzzle.walls.includes(side);
}
/** The count of a grid line; `null` if it has none. */
function countOf(puzzle, { vertical, index }) {
	return (vertical ? puzzle.vertical : puzzle.horizontal)[index - 1] ?? null;
}
// players/zebra-loop/utils/host.ts
/**
* Calls one of the host's callbacks. An error it throws is reported, as an
* uncaught one would be, instead of being thrown into the package, where it
* would leave what called it half done.
*/
function callHost(callback, ...args) {
	try {
		callback?.(...args);
	} catch (error) {
		if (typeof reportError === "function") reportError(error);
		else console.error(error);
	}
}
// players/zebra-loop/utils/seed.ts
/** The largest seed: the generator takes any 64-bit number. */
var MAX_SEED = 2n ** 64n - 1n;
/**
* The seed that a text names, typed or from a URL; `null` if it is no whole
* number that the generator takes. Full-width digits, as a Japanese keyboard
* may give them, count as digits.
*/
function parseSeed(text) {
	const digits = text.normalize("NFKC").trim();
	if (!/^[0-9]+$/.test(digits)) return null;
	const seed = BigInt(digits);
	return seed <= MAX_SEED ? seed : null;
}
// players/zebra-loop/grid.ts
/**
* Ids for the cells, sides, points and grid lines of an `n`×`n` board. They
* are the ids of the Rust crates, on which the wire format rests: both sides
* must agree on every one of them.
*
* - A cell is `r * n + c`.
* - A side is the border between two neighbouring cells. Vertical sides come
*   first, `r * (n - 1) + c` between `(r, c)` and `(r, c + 1)`, then the
*   horizontal ones, `n * (n - 1) + r * n + c` between `(r, c)` and
*   `(r + 1, c)`.
* - A point is a corner of cells, `pr * (n + 1) + pc`; point `(pr, pc)` is the
*   top left corner of cell `(pr, pc)`.
*/
/** The smallest and the largest board size. */
var MIN_N = 2;
var MAX_N = 16;
/** Every direction, in the order in which lists per direction are given. */
var DIRS = [
	"N",
	"E",
	"S",
	"W"
];
/**
* The id arithmetic of an `n`×`n` board. It holds no tables. Rows, columns and
* ids that are passed in must be on the board; only sizes and grid lines are
* checked.
*/
var Grid = class {
	n;
	/** Throws a `RangeError` if `n` is not a whole number in `2..=16`. */
	constructor(n) {
		if (!Number.isInteger(n) || n < 2 || n > 16) throw new RangeError(`board size ${n} is not in 2..=16`);
		this.n = n;
	}
	get nCells() {
		return this.n * this.n;
	}
	cell(r, c) {
		return r * this.n + c;
	}
	/** `[row, column]` of a cell. */
	cellRC(cell) {
		return [Math.floor(cell / this.n), cell % this.n];
	}
	/** The checkerboard: a cell is dark when `row + column` is even. */
	isDark(cell) {
		const [r, c] = this.cellRC(cell);
		return (r + c) % 2 === 0;
	}
	/** The neighbouring cell in direction `d`; `null` beyond the frame. */
	neighbor(cell, d) {
		const [r, c] = this.cellRC(cell);
		switch (d) {
			case "N": return r > 0 ? this.cell(r - 1, c) : null;
			case "E": return c + 1 < this.n ? this.cell(r, c + 1) : null;
			case "S": return r + 1 < this.n ? this.cell(r + 1, c) : null;
			case "W": return c > 0 ? this.cell(r, c - 1) : null;
		}
	}
	/** The side of `cell` in direction `d`; `null` on the frame. */
	cellSide(cell, d) {
		const [r, c] = this.cellRC(cell);
		switch (d) {
			case "N": return r > 0 ? this.hSide(r - 1, c) : null;
			case "E": return c + 1 < this.n ? this.vSide(r, c) : null;
			case "S": return r + 1 < this.n ? this.hSide(r, c) : null;
			case "W": return c > 0 ? this.vSide(r, c - 1) : null;
		}
	}
	/** The corners of `cell`, clockwise: NW, NE, SE, SW. */
	cellPoints(cell) {
		const [r, c] = this.cellRC(cell);
		return [
			this.point(r, c),
			this.point(r, c + 1),
			this.point(r + 1, c + 1),
			this.point(r + 1, c)
		];
	}
	/** The side that two cells share; `null` if they are not neighbours. */
	sideBetween(a, b) {
		const d = DIRS.find((d) => this.neighbor(a, d) === b);
		return d === void 0 ? null : this.cellSide(a, d);
	}
	get nSides() {
		return 2 * this.nVSides;
	}
	/** The number of vertical sides, which is the id of the first horizontal one. */
	get nVSides() {
		return this.n * (this.n - 1);
	}
	/** The vertical side between the cells `(r, c)` and `(r, c + 1)`. */
	vSide(r, c) {
		return r * (this.n - 1) + c;
	}
	/** The horizontal side between the cells `(r, c)` and `(r + 1, c)`. */
	hSide(r, c) {
		return this.nVSides + r * this.n + c;
	}
	/** Whether a side is vertical: it separates two cells of one row. */
	isVSide(side) {
		return side < this.nVSides;
	}
	/** `r` and `c` as they are passed to `vSide` or `hSide`. */
	sideRC(side) {
		const [first, perRow] = this.isVSide(side) ? [0, this.n - 1] : [this.nVSides, this.n];
		const k = side - first;
		return [Math.floor(k / perRow), k % perRow];
	}
	/** The two cells that a side separates: `[west, east]` or `[north, south]`. */
	sideCells(side) {
		const [r, c] = this.sideRC(side);
		return this.isVSide(side) ? [this.cell(r, c), this.cell(r, c + 1)] : [this.cell(r, c), this.cell(r + 1, c)];
	}
	/** The grid line that a side lies on. */
	sideLine(side) {
		const [r, c] = this.sideRC(side);
		return this.isVSide(side) ? {
			vertical: true,
			index: c + 1
		} : {
			vertical: false,
			index: r + 1
		};
	}
	/** The two ends of a side: `[top, bottom]` or `[left, right]`. */
	sidePoints(side) {
		const [r, c] = this.sideRC(side);
		return this.isVSide(side) ? [this.point(r, c + 1), this.point(r + 1, c + 1)] : [this.point(r + 1, c), this.point(r + 1, c + 1)];
	}
	/** Every grid line: the vertical ones first, each kind by its index. */
	lines() {
		return [true, false].flatMap((vertical) => Array.from({ length: this.n - 1 }, (_, k) => ({
			vertical,
			index: k + 1
		})));
	}
	/**
	* The sides on a grid line, from the top or from the left. Throws a
	* `RangeError` if the board has no such line.
	*/
	lineSides({ vertical, index }) {
		if (!Number.isInteger(index) || index < 1 || index >= this.n) throw new RangeError(`grid line ${index} is not in 1..${this.n}`);
		return Array.from({ length: this.n }, (_, k) => vertical ? this.vSide(k, index - 1) : this.hSide(index - 1, k));
	}
	get nPoints() {
		return (this.n + 1) * (this.n + 1);
	}
	point(pr, pc) {
		return pr * (this.n + 1) + pc;
	}
	/** `[row, column]` of a point, both in `0..=n`. */
	pointRC(point) {
		return [Math.floor(point / (this.n + 1)), point % (this.n + 1)];
	}
};
// players/zebra-loop/utils/encoding.ts
/** The version of the form, its first part. */
var VERSION = "z1";
/** Bits per grid line in the last field. */
var COUNT_BITS = 5;
/** The digits of base64url. */
var BASE64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
/**
* What `decodePuzzle` throws. The `message` says in English what was expected;
* `kind` is for a host that has words of its own.
*/
var PuzzleTextError = class extends Error {
	kind;
	constructor(kind, message) {
		super(message);
		this.name = "PuzzleTextError";
		this.kind = kind;
	}
};
/** The compact form of a valid puzzle. Every puzzle has exactly one. */
function encodePuzzle(puzzle) {
	const grid = new Grid(puzzle.n);
	const flags = (length, ids) => {
		const set = new Set(ids);
		return Array.from({ length }, (_, id) => set.has(id));
	};
	const counts = grid.lines().flatMap((line) => {
		const count = countOf(puzzle, line);
		const code = count === null ? 0 : count / 2 + 1;
		return Array.from({ length: COUNT_BITS }, (_, k) => (code >> 4 - k & 1) === 1);
	});
	return [
		VERSION,
		puzzle.n,
		encodeBits(flags(grid.nCells, puzzle.black)),
		encodeBits(flags(grid.nSides, puzzle.walls)),
		encodeBits(counts)
	].join(".");
}
/**
* Reads what `encodePuzzle` writes, and nothing else: any other text throws a
* `PuzzleTextError`. Whether the puzzle has exactly one solution is not
* checked.
*/
function decodePuzzle(text) {
	const parts = text.split(".");
	if (parts[0] !== VERSION) throw new PuzzleTextError("version", `expected a text that starts with "${VERSION}."`);
	if (parts.length !== 5) throw new PuzzleTextError("parts", `expected 5 parts separated by ".", found ${parts.length}`);
	const n = Number(parts[1]);
	if (String(n) !== parts[1] || !(n >= 2 && n <= 16 && n % 1 === 0)) throw new PuzzleTextError("size", `expected a board size from 2 to 16`);
	const grid = new Grid(n);
	const lines = grid.lines();
	const black = decodeBits("black cells", parts[2], grid.nCells);
	const walls = decodeBits("walls", parts[3], grid.nSides);
	const codes = decodeBits("counts", parts[4], lines.length * COUNT_BITS);
	const counts = lines.map(({ vertical, index }, k) => {
		const code = codes.slice(k * COUNT_BITS, (k + 1) * COUNT_BITS).reduce((value, bit) => value * 2 + Number(bit), 0);
		if (code > n / 2 + 1) throw new PuzzleTextError("count-code", `counts: the code ${code} of ${`${vertical ? "vertical" : "horizontal"} line ${index}`} is no count`);
		return code === 0 ? null : (code - 1) * 2;
	});
	const idsOf = (bits) => bits.flatMap((bit, id) => bit ? [id] : []);
	return {
		n,
		black: idsOf(black),
		walls: idsOf(walls),
		vertical: counts.slice(0, n - 1),
		horizontal: counts.slice(n - 1)
	};
}
/** The characters that a field of `bits` bits takes: base64 of whole bytes. */
function encodedLength(bits) {
	return Math.ceil(Math.ceil(bits / 8) * 8 / 6);
}
/**
* Unpadded base64url of the bytes that `bits` fill, the first bit being the
* highest of the first byte; the bits left over at the end are 0.
*/
function encodeBits(bits) {
	return Array.from({ length: encodedLength(bits.length) }, (_, digit) => {
		let value = 0;
		for (let k = 0; k < 6; k++) value = value * 2 + Number(bits[6 * digit + k] ?? false);
		return BASE64[value];
	}).join("");
}
/** The `length` bits of a field, whose name is for the errors. */
function decodeBits(field, text, length) {
	const bits = [...text].flatMap((character) => {
		const value = BASE64.indexOf(character);
		if (value < 0) throw new PuzzleTextError("base64", `${field}: ${JSON.stringify(character)} is not a base64url character`);
		return [
			5,
			4,
			3,
			2,
			1,
			0
		].map((bit) => (value >> bit & 1) === 1);
	});
	const expected = encodedLength(length);
	if (text.length !== expected) throw new PuzzleTextError("length", `${field}: expected ${expected} characters, found ${text.length}`);
	if (bits.slice(length).includes(true)) throw new PuzzleTextError("unused-bits", `${field}: the unused bits at the end are not 0`);
	return bits.slice(0, length);
}
// players/zebra-loop/utils/storage.ts
var PREFIX = "zebra-loop:";
var AUTO_CROSSES_KEY = `${PREFIX}auto-crosses`;
/** The key of a puzzle, made from what it is and not from where it came from. */
function boardKey(puzzle) {
	return `${PREFIX}board:${encodePuzzle(puzzle)}`;
}
/**
* The marks that are kept for a puzzle. What is there may be anything that is
* JSON: `initialBoard` of `<Player>` takes what it can from it.
*/
function keptBoard(storage, puzzle) {
	return attempt(() => {
		const text = storage?.getItem(boardKey(puzzle));
		return text ? JSON.parse(text) : void 0;
	});
}
/**
* Keeps the marks of a puzzle. For a board without marks nothing is kept, and
* neither is anything if the storage refuses the marks: what it has from before
* would bring an older board back.
*/
function keepBoard(storage, puzzle, board) {
	if (board.lines.length + board.crosses.length === 0) forgetBoard(storage, puzzle);
	else try {
		storage?.setItem(boardKey(puzzle), JSON.stringify(board));
	} catch {
		forgetBoard(storage, puzzle);
	}
}
function forgetBoard(storage, puzzle) {
	attempt(() => storage?.removeItem(boardKey(puzzle)));
}
/** Whether the automatic crosses are on, which they are unless "off" is kept. */
function keptAutoCrosses(storage) {
	return attempt(() => storage?.getItem(AUTO_CROSSES_KEY)) !== "off";
}
function keepAutoCrosses(storage, on) {
	attempt(() => {
		if (on) storage?.removeItem(AUTO_CROSSES_KEY);
		else storage?.setItem(AUTO_CROSSES_KEY, "off");
	});
}
/**
* What `access` gives; `undefined` if it throws. A storage can refuse at any time,
* in a private window or when it is full, and the game goes on without it.
*/
function attempt(access) {
	try {
		return access();
	} catch {
		return;
	}
}
// players/zebra-loop/utils/dialog.ts
/** Closes the dialog that a button is in. */
function closeDialog(event, answer) {
	event.currentTarget.closest("dialog")?.close(answer);
}
// players/zebra-loop/hooks/useCoarsePointer.ts
var COARSE = "(pointer: coarse)";
/** Whether the main pointer is a finger. */
function useCoarsePointer() {
	return useSyncExternalStore(onPointerChange, () => window.matchMedia(COARSE).matches, () => false);
}
function onPointerChange(onChange) {
	const query = window.matchMedia(COARSE);
	query.addEventListener("change", onChange);
	return () => query.removeEventListener("change", onChange);
}
// players/zebra-loop/components/how-to-play/SectionTitle.tsx
/**
* The heading of a section of How to play. It takes the focus when the contents
* lead to it, so that the keys go on from there.
*/
function SectionTitle({ id, children }) {
	return /* @__PURE__ */ jsx("h3", {
		id,
		tabIndex: -1,
		className: "mb-2 rounded-sm text-base font-semibold focus-visible:outline-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400",
		children
	});
}
// players/zebra-loop/components/how-to-play/ControlsSection.tsx
/**
* What each control does, and what the marks on the board mean, but for the help
* that the host leaves out. The keyboard has a part of its own, which is folded
* where the main pointer is a finger: few have a keyboard there.
*/
function ControlsSection({ texts, titleId, assist }) {
	const { controls } = texts;
	const coarse = useCoarsePointer();
	const [canCheck, canHint] = [assist !== "none", assist === "hint"];
	const items = [
		[controls.line, controls.lineText],
		[controls.erase, controls.eraseText],
		[controls.cross, controls.crossText],
		[controls.autoCross, controls.autoCrossText],
		[controls.tally, controls.tallyText],
		...only(canHint, [controls.split, controls.splitText]),
		[controls.red, controls.redText],
		[`${texts.undo} / ${texts.redo}`, controls.undoText],
		[texts.reset, controls.resetText],
		...only(canCheck, [texts.check, controls.checkText]),
		...only(canHint, [texts.hint, controls.hintText])
	];
	const keys = [
		[controls.moveKeys, controls.moveKeysText],
		[controls.lineKeys, controls.lineKeysText],
		[controls.crossKeys, controls.crossKeysText],
		...only(canHint, [controls.splitKeys, controls.splitKeysText]),
		[controls.escapeKeys, controls.escapeKeysText],
		[controls.undoKeys, controls.undoKeysText]
	];
	return /* @__PURE__ */ jsxs("section", { children: [
		/* @__PURE__ */ jsx(SectionTitle, {
			id: titleId,
			children: controls.title
		}),
		/* @__PURE__ */ jsx(Items, { items }),
		/* @__PURE__ */ jsxs("details", {
			"data-part": "keyboard",
			className: "mt-1",
			open: !coarse,
			children: [
				/* @__PURE__ */ jsx("summary", {
					className: "cursor-pointer touch-manipulation py-2.5 font-semibold",
					children: controls.keys
				}),
				/* @__PURE__ */ jsx("p", {
					className: "mb-2.5",
					children: controls.keysText
				}),
				/* @__PURE__ */ jsx(Items, { items: keys })
			]
		})
	] });
}
/** An item that is in a list only where it is true of the player. */
var only = (there, item) => there ? [item] : [];
function Items({ items }) {
	return /* @__PURE__ */ jsx("dl", {
		className: "flex flex-col gap-2.5",
		children: items.map(([name, text]) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", {
			className: "font-semibold",
			children: name
		}), /* @__PURE__ */ jsx("dd", { children: text })] }, name))
	});
}
// players/zebra-loop/fixtures/index.ts
/** 6×6, easy: one wall and five line counts. */
var tutorial6 = {
	puzzle: {
		n: 6,
		black: [],
		walls: [39],
		vertical: [
			null,
			null,
			null,
			null,
			2
		],
		horizontal: [
			2,
			null,
			4,
			6,
			2
		]
	},
	solution: {
		n: 6,
		lines: [
			0,
			1,
			2,
			3,
			4,
			6,
			7,
			8,
			10,
			12,
			15,
			21,
			23,
			25,
			26,
			27,
			28,
			29,
			30,
			35,
			36,
			37,
			40,
			41,
			44,
			45,
			46,
			47,
			48,
			49,
			50,
			51,
			52,
			53,
			54,
			59
		]
	}
};
/** 8×8, harder: two black cells and seven line counts, no wall. */
var black8 = {
	puzzle: {
		n: 8,
		black: [3, 50],
		walls: [],
		vertical: [
			null,
			2,
			null,
			4,
			null,
			2,
			4
		],
		horizontal: [
			4,
			null,
			null,
			6,
			null,
			6,
			null
		]
	},
	solution: {
		n: 8,
		lines: [
			0,
			1,
			4,
			5,
			6,
			7,
			9,
			11,
			13,
			14,
			16,
			18,
			20,
			21,
			24,
			26,
			28,
			31,
			35,
			37,
			42,
			45,
			49,
			50,
			51,
			52,
			53,
			55,
			56,
			58,
			60,
			63,
			65,
			67,
			69,
			70,
			72,
			74,
			76,
			79,
			81,
			82,
			83,
			85,
			86,
			87,
			88,
			90,
			92,
			93,
			94,
			95,
			97,
			99,
			100,
			101,
			102,
			103,
			104,
			109,
			110,
			111
		]
	}
};
/** The room around the frame where no counts stand. */
var GUTTER = 18;
/** How wide a digit and a slash get, in font sizes. */
var DIGIT = .62;
var SLASH = .42;
/**
* Lays out the drawing of a puzzle. It has the room for the widest that the
* tallies can get from the start, so that the board does not move when they
* come.
*/
function layOut(puzzle) {
	const { n } = puzzle;
	const more = Math.max(0, n - 6);
	const countFont = 36 + 2.5 * more;
	const tallyFont = 27 + 2.5 * more;
	const digits = (vertical) => Math.max(0, ...new Grid(n).lines().map((line) => {
		const count = countOf(puzzle, line);
		return count === null || line.vertical !== vertical ? 0 : String(count).length;
	}));
	const [above, beside] = [digits(true), digits(false)];
	const tallyWidth = (String(n).length * DIGIT + SLASH) * tallyFont;
	const besideWidth = beside * DIGIT * countFont + tallyWidth;
	const tallyRise = above * DIGIT * countFont + tallyWidth > 92 ? .92 * countFont : null;
	const top = above === 0 ? GUTTER : 30 + (tallyRise === null ? countFont : tallyRise + tallyFont) + 5;
	const left = beside === 0 ? GUTTER : 30 + besideWidth + 8;
	const size = n * 100;
	return {
		countFont,
		tallyFont,
		tallyRise,
		left,
		top,
		width: left + size + GUTTER,
		height: top + size + GUTTER
	};
}
/**
* A box round a count, with the tally that joins it if there is one: `drawn` is
* what stands before its slash.
*/
function countBox({ countFont, tallyFont, tallyRise }, { vertical, index }, count, drawn) {
	const digits = (value) => String(value).length * DIGIT;
	const at = index * 100;
	const edge = -30;
	const pad = .17 * countFont;
	const padOver = .1 * countFont;
	const countWidth = digits(count) * countFont;
	const tallyWidth = drawn > 0 ? (digits(drawn) + SLASH) * tallyFont : 0;
	const high = .72 * countFont;
	if (!vertical) {
		const width = tallyWidth + countWidth + 2 * pad;
		return {
			x: edge + pad - width,
			y: at - high / 2 - padOver,
			width,
			height: high + 2 * padOver
		};
	}
	const stacked = tallyRise !== null && drawn > 0;
	const width = (stacked ? Math.max(countWidth, tallyWidth) : tallyWidth + countWidth) + 2 * pad;
	const rise = stacked ? tallyRise + .72 * tallyFont : high;
	return {
		x: at - width / 2,
		y: edge - rise - padOver,
		width,
		height: rise + 2 * padOver
	};
}
/** How far from its side a tap may be, across it and along it, in cells. */
var TAP_ACROSS = .4;
var TAP_ALONG = .38;
/**
* The side nearest to a position, which is given in cells from the top left
* corner of the board; `null` where there is none. The diagonals of a cell
* split it into four triangles, and each belongs to the side it touches. With
* `strict` the middle of a cell and the surroundings of the grid points belong
* to no side.
*/
function sideAt(grid, x, y, { strict }) {
	if (x < 0 || y < 0 || x >= grid.n || y >= grid.n) return null;
	const [r, c] = [Math.floor(y), Math.floor(x)];
	const [u, v] = [x - c, y - r];
	const distances = {
		N: v,
		E: 1 - u,
		S: 1 - v,
		W: u
	};
	const d = DIRS.reduce((a, b) => distances[b] < distances[a] ? b : a);
	const along = Math.abs((d === "N" || d === "S" ? u : v) - .5);
	if (strict && (distances[d] > TAP_ACROSS || along > TAP_ALONG)) return null;
	return grid.cellSide(grid.cell(r, c), d);
}
/**
* The grid line whose count a position is at, in cells from the top left corner
* of the board; `null` where there is none. The room of a count reaches from
* the edge of the drawing to the frame, and is a cell wide, or high, with the
* grid line in its middle.
*/
function countAt(puzzle, x, y) {
	const { left, top } = layOut(puzzle);
	const vertical = y < 0;
	if (vertical === x < 0) return null;
	if (vertical ? y < -top / 100 : x < -left / 100) return null;
	const line = {
		vertical,
		index: Math.round(vertical ? x : y)
	};
	return countOf(puzzle, line) === null ? null : line;
}
/** The square of a cell, or one inside of it that is `inset` away from it. */
function cellBox(grid, cell, inset = 0) {
	const [r, c] = grid.cellRC(cell);
	const size = 100 - 2 * inset;
	return {
		x: c * 100 + inset,
		y: r * 100 + inset,
		width: size,
		height: size
	};
}
/** The part of a grid line from `from` to `to`, measured from the frame. */
function along({ vertical, index }, from, to) {
	const at = index * 100;
	return vertical ? {
		x1: at,
		y1: from,
		x2: at,
		y2: to
	} : {
		x1: from,
		y1: at,
		x2: to,
		y2: at
	};
}
/** The centre of a cell. */
function cellCentre(grid, cell) {
	const [r, c] = grid.cellRC(cell);
	return [(c + .5) * 100, (r + .5) * 100];
}
/** The ends of the line across a side: the centres of its two cells. */
function lineEnds(grid, side) {
	const [a, b] = grid.sideCells(side);
	const [x1, y1] = cellCentre(grid, a);
	const [x2, y2] = cellCentre(grid, b);
	return {
		x1,
		y1,
		x2,
		y2
	};
}
/** The middle of a side. */
function sideCentre(grid, side) {
	const { x1, y1, x2, y2 } = lineEnds(grid, side);
	return [(x1 + x2) / 2, (y1 + y2) / 2];
}
// players/zebra-loop/components/InspectedLayers.tsx
var BAND_W = 26;
/**
* A disc and a ring are of one size. The ring is drawn inside of the edge of the
* disc, and has a hollow that is wide enough to be seen on the smallest board.
*/
var PLACE_R = 19;
var RING_W$1 = 7;
/** The band along the whole grid line, under the marks. */
function InspectedBand({ grid, split }) {
	return /* @__PURE__ */ jsx("g", {
		"data-layer": "inspected",
		children: /* @__PURE__ */ jsx("line", {
			className: "zebra-inspected",
			strokeWidth: BAND_W,
			...along(split.line, 0, grid.n * 100)
		})
	});
}
/**
* A marker in the middle of each place: a disc where the cell before it is dark,
* a ring where it is light. They lie over the lines.
*/
function InspectedPlaces({ grid, split }) {
	return /* @__PURE__ */ jsx("g", {
		"data-layer": "places",
		children: split.places.map(({ side, kind, drawn }) => {
			const [cx, cy] = sideCentre(grid, side);
			return /* @__PURE__ */ jsxs("g", {
				className: "zebra-place",
				"data-kind": kind,
				"data-side": side,
				"data-drawn": drawn ? "" : void 0,
				children: [/* @__PURE__ */ jsx("circle", {
					className: "zebra-rim",
					cx,
					cy,
					r: 24
				}), /* @__PURE__ */ jsx("circle", {
					strokeWidth: RING_W$1,
					cx,
					cy,
					r: kind === "dark" ? PLACE_R : PLACE_R - RING_W$1 / 2
				})]
			}, side);
		})
	});
}
// players/zebra-loop/hints/picture.ts
/**
* The full picture of a hint: what it rests on, and the marks that it offers as
* ghosts. The ghosts of a what-if are trials: the mark of the assumption, `?`, and
* those that follow from it, by the number of the round. What it lights besides is
* where they break a rule in the end. `board` holds the marks that the hint was
* given for.
*/
function hintPicture(hint, puzzle, board) {
	switch (hint.kind) {
		case "step": return stepPicture(hint, puzzle, board);
		case "reveal": return { ghosts: [{
			side: hint.side,
			mark: hint.mark
		}] };
		case "mistakes":
		case "solved": return {};
	}
}
/**
* The place that a step is at, without what follows there. Only a what-if has a
* ghost already: what it assumes is no secret, and shows which way the line goes
* that is tried.
*/
function stepPlace(reason, puzzle) {
	const grid = new Grid(puzzle.n);
	switch (reason.kind) {
		case "full-cell":
		case "two-open-sides":
		case "ways-through": return { cells: [reason.cell] };
		case "no-early-loop": return { chain: reason.chain };
		case "line-count": return { lines: [reason.line] };
		case "row-count": {
			const { column, index, before, after } = reason;
			return {
				cells: openCells(puzzle, (r, c) => (column ? c : r) === index),
				lines: [...before === "frame" ? [] : [{
					vertical: column,
					index
				}], ...after === "frame" ? [] : [{
					vertical: column,
					index: index + 1
				}]]
			};
		}
		case "two-ways-in": return { cells: reason.part };
		case "line-colours": {
			const { line, half } = reason;
			return {
				cells: openCells(puzzle, (r, c) => {
					return (line.vertical ? c : r) < line.index === (half === "before");
				}),
				byColour: true,
				lines: [line]
			};
		}
		case "area-colours": {
			const cells = cellsOf(reason.area, grid);
			return {
				cells: cells.filter((cell) => !isBlack(puzzle, cell)),
				byColour: true,
				framed: cells
			};
		}
		case "what-if": return {
			spots: [reason.side],
			ghosts: [{
				side: reason.side,
				mark: reason.assumed,
				label: "?",
				trial: true
			}]
		};
	}
}
function stepPicture({ reason, marks }, puzzle, board) {
	const grid = new Grid(puzzle.n);
	const place = stepPlace(reason, puzzle);
	const picture = {
		...place,
		ghosts: marks.map(([side, mark]) => ({
			side,
			mark
		}))
	};
	switch (reason.kind) {
		case "ways-through": return {
			...picture,
			chain: reason.chain
		};
		case "two-ways-in": return {
			...picture,
			framed: reason.part,
			gaps: reason.sides
		};
		case "line-colours": {
			const { line, half, colour } = reason;
			const offered = new Set(marks.map(([side]) => side));
			const places = grid.lineSides(line).filter((side) => {
				const [first, second] = grid.sideCells(side);
				const cell = half === "before" ? first : second;
				return grid.isDark(cell) === (colour === "dark") && !offered.has(side) && isPassable(puzzle, board, grid, side);
			});
			const isDrawn = (side) => board.lines.includes(side);
			return {
				...picture,
				crossings: places.filter(isDrawn),
				sides: places.filter((side) => !isDrawn(side))
			};
		}
		case "area-colours": {
			const inside = new Set(place.framed);
			return {
				...picture,
				crossings: board.lines.filter((side) => {
					const [first, second] = grid.sideCells(side);
					return inside.has(first) !== inside.has(second) && isPassable(puzzle, board, grid, side);
				})
			};
		}
		case "what-if": {
			const { rounds, conflict } = reason;
			const { spots, ghosts: assumed = [] } = place;
			const trial = {
				ghosts: [...assumed, ...rounds.flatMap((round, i) => round.map(({ side, mark }) => ({
					side,
					mark,
					label: `${i + 1}`,
					trial: true
				})))],
				spots,
				broken: true
			};
			switch (conflict.kind) {
				case "too-many-lines":
				case "too-few-sides": {
					const cells = [conflict.cell];
					return {
						...trial,
						cells,
						framed: cells
					};
				}
				case "count-exceeded":
				case "count-out-of-reach": {
					const across = new Set(grid.lineSides(conflict.line));
					return {
						...trial,
						lines: [conflict.line],
						crossings: board.lines.filter((side) => across.has(side))
					};
				}
				case "early-loop": return {
					...trial,
					chain: [...conflict.cells, conflict.cells[0]]
				};
			}
		}
	}
	return picture;
}
function openCells(puzzle, isIn) {
	const grid = new Grid(puzzle.n);
	return Array.from({ length: grid.nCells }, (_, cell) => cell).filter((cell) => isIn(...grid.cellRC(cell)) && !isBlack(puzzle, cell));
}
/** The cells of an area, with the black ones in a rectangle. */
function cellsOf(area, grid) {
	if (area.cells) return area.cells;
	const { top, left, bottom, right } = area.rectangle;
	return Array.from({ length: grid.nCells }, (_, cell) => cell).filter((cell) => {
		const [r, c] = grid.cellRC(cell);
		return r >= top && r <= bottom && c >= left && c <= right;
	});
}
/** Whether the loop crosses a side on this board, or still can. */
function isPassable(puzzle, board, grid, side) {
	return !(board.crosses.includes(side) || puzzle.walls.includes(side) || grid.sideCells(side).some((cell) => isBlack(puzzle, cell)));
}
/**
* The outline of some cells: the pieces of their borders that no two of them
* share, each as the points at its ends. The sides in `gaps` are left out.
*/
function outlineOf(grid, cells, gaps = []) {
	const inside = new Set(cells);
	return cells.flatMap((cell) => {
		const corners = grid.cellPoints(cell);
		return DIRS.flatMap((d, i) => {
			const next = grid.neighbor(cell, d);
			const side = grid.cellSide(cell, d);
			return next !== null && inside.has(next) || side !== null && gaps.includes(side) ? [] : [[corners[i], corners[(i + 1) % 4]]];
		});
	});
}
// players/zebra-loop/components/HighlightLayers.tsx
var LINE_W = 20;
var FRAME_W$1 = 14;
var CHAIN_W = 46;
/** The disc behind an end of a chain, which is wider than the chain. */
var END_R = 35;
/**
* The glow along a side, from its soft rim to its core. It is as long as the
* side and lies on the border, where a line would go through it.
*/
var GLOW_L = 84;
var GLOW = [
	{
		width: 54,
		opacity: .3
	},
	{
		width: 38,
		opacity: .5
	},
	{
		width: 20,
		opacity: 1
	}
];
/**
* The glow round the middle of a side, about as wide as the other is long. A
* mark stands on it, so its core is less strong.
*/
var SPOT = [
	{
		r: 42,
		opacity: .3
	},
	{
		r: 36,
		opacity: .35
	},
	{
		r: 29,
		opacity: .45
	}
];
/** The halo round the piece of a line that crosses a side. */
var HALO_W = 58;
var HALO_L = 16;
var GHOST_W = 23;
var GHOST_CROSS_R = 19;
var GHOST_CROSS_W = 14;
/** How much of the width of a ghost its hollow takes. */
var HOLLOW = .45;
/**
* A mark that is only tried. The dashes of a line begin at the centres of both
* cells, and a whole one shows before the disc of the label.
*/
var TRIAL_W = 9;
var TRIAL_DASHES = "11 6.5";
var TRIAL_CROSS_W = 6.5;
/** The disc under the label of a ghost, and the arms of a cross round it. */
var LABEL_R = 20;
var LABEL_FONT = 31;
var LABEL_W = 4;
var LABELLED_CROSS_R = 27;
/**
* The arms of the cross that a what-if supposes. They reach out of the glow round
* it, or they would look like its rays, but not to the rim of a line through the
* middle of the cell, nor to the disc of the next side.
*/
var ASSUMED_CROSS_R = 34;
var ASSUMED_CROSS_W = 9;
/** The tint of the cells, under everything that is drawn on them. */
function LitCells({ grid, highlight }) {
	const { cells = [], byColour = false, broken } = highlight;
	if (cells.length === 0) return null;
	const tint = (cell) => byColour && !broken ? grid.isDark(cell) ? "zebra-lit-dark" : "zebra-lit-light" : "zebra-lit-cell";
	return /* @__PURE__ */ jsx("g", {
		"data-layer": "lit-cells",
		children: cells.map((cell) => /* @__PURE__ */ jsx("rect", {
			"data-cell": cell,
			"data-broken": broken ? "" : void 0,
			className: tint(cell),
			...cellBox(grid, cell)
		}, cell))
	});
}
/** Grid lines, sides, a frame and a chain, under the marks. */
function LitPlaces({ grid, highlight }) {
	const { lines = [], sides = [], spots = [], crossings = [], framed = [], gaps, chain = [], broken } = highlight;
	const red = broken ? "" : void 0;
	if ([
		lines,
		sides,
		spots,
		crossings,
		framed,
		chain
	].every((lit) => lit.length === 0)) return null;
	const ends = chain[0] === chain.at(-1) ? [] : [chain[0], chain[chain.length - 1]];
	const chainPath = `M${chain.map((cell) => cellCentre(grid, cell).join(" ")).join("L")}`;
	const point = (id) => {
		const [r, c] = grid.pointRC(id);
		return `${c * 100} ${r * 100}`;
	};
	return /* @__PURE__ */ jsxs("g", {
		"data-layer": "lit",
		children: [
			lines.map((line) => /* @__PURE__ */ jsx("line", {
				"data-broken": red,
				className: "zebra-lit-line",
				strokeWidth: LINE_W,
				...along(line, 0, grid.n * 100)
			}, `${line.vertical} ${line.index}`)),
			framed.length > 0 && /* @__PURE__ */ jsx("path", {
				"data-broken": red,
				className: "zebra-lit-frame",
				strokeWidth: FRAME_W$1,
				d: outlineOf(grid, framed, gaps).map(([from, to]) => `M${point(from)}L${point(to)}`).join("")
			}),
			chain.length > 0 && /* @__PURE__ */ jsx("path", {
				"data-broken": red,
				className: "zebra-lit-chain",
				strokeWidth: CHAIN_W,
				d: chainPath
			}),
			ends.map((cell) => {
				const [cx, cy] = cellCentre(grid, cell);
				return /* @__PURE__ */ jsx("circle", {
					"data-end": cell,
					"data-broken": red,
					className: "zebra-lit-end",
					cx,
					cy,
					r: END_R
				}, cell);
			}),
			broken && chain.length > 0 && /* @__PURE__ */ jsx("path", {
				"data-broken": red,
				className: "zebra-lit-inside",
				strokeWidth: 34,
				d: chainPath
			}),
			sides.map((side) => /* @__PURE__ */ jsx("g", {
				"data-side": side,
				className: "zebra-lit-side",
				children: GLOW.map(({ width, opacity }) => /* @__PURE__ */ jsx("line", {
					strokeWidth: width,
					strokeOpacity: opacity,
					...alongSide(grid, side, GLOW_L - width)
				}, width))
			}, side)),
			spots.map((side) => {
				const [cx, cy] = sideCentre(grid, side);
				return /* @__PURE__ */ jsx("g", {
					"data-side": side,
					className: "zebra-lit-spot",
					children: SPOT.map(({ r, opacity }) => /* @__PURE__ */ jsx("circle", {
						cx,
						cy,
						r,
						fillOpacity: opacity
					}, r))
				}, side);
			}),
			crossings.map((side) => /* @__PURE__ */ jsx("line", {
				"data-side": side,
				className: "zebra-lit-crossing",
				strokeWidth: HALO_W,
				...acrossSide(grid, side, HALO_L)
			}, side))
		]
	});
}
/** The marks of a hint, over those of the player. */
function Ghosts({ grid, highlight }) {
	const { ghosts = [] } = highlight;
	if (ghosts.length === 0) return null;
	const layers = ["line", "cross"].map((mark) => ghosts.filter((ghost) => ghost.mark === mark));
	return /* @__PURE__ */ jsxs("g", {
		"data-layer": "ghosts",
		className: "zebra-ghosts",
		children: [layers.map((layer, i) => /* @__PURE__ */ jsxs(Fragment, { children: [layer.map((ghost) => /* @__PURE__ */ jsx("path", {
			"data-side": ghost.side,
			"data-mark": ghost.mark,
			"data-trial": ghost.trial ? "" : void 0,
			strokeWidth: widthOf(ghost),
			strokeDasharray: ghost.trial && ghost.mark === "line" ? TRIAL_DASHES : void 0,
			d: ghostPath(grid, ghost)
		}, ghost.side)), layer.filter((ghost) => !ghost.trial).map((ghost) => /* @__PURE__ */ jsx("path", {
			className: "zebra-hollow",
			strokeWidth: widthOf(ghost) * HOLLOW,
			d: ghostPath(grid, ghost)
		}, ghost.side))] }, i)), ghosts.map((ghost) => {
			const { side, label } = ghost;
			if (label === void 0) return null;
			const [x, y] = sideCentre(grid, side);
			return /* @__PURE__ */ jsxs("g", {
				"data-side": side,
				"data-assumed": isAssumed(ghost) ? "" : void 0,
				className: "zebra-ghost-label",
				children: [/* @__PURE__ */ jsx("circle", {
					strokeWidth: LABEL_W,
					cx: x,
					cy: y,
					r: LABEL_R
				}), /* @__PURE__ */ jsx("text", {
					x,
					y,
					dy: "0.36em",
					fontSize: LABEL_FONT,
					children: label
				})]
			}, side);
		})]
	});
}
/** Whether a ghost is the mark that a what-if supposes. */
var isAssumed = ({ label }) => label === "?";
function widthOf(ghost) {
	const { mark, trial } = ghost;
	if (trial && mark === "cross" && isAssumed(ghost)) return ASSUMED_CROSS_W;
	if (trial) return mark === "line" ? TRIAL_W : TRIAL_CROSS_W;
	return mark === "line" ? GHOST_W : GHOST_CROSS_W;
}
function ghostPath(grid, ghost) {
	const { side, mark, label, trial } = ghost;
	const [x, y] = sideCentre(grid, side);
	if (mark === "line") {
		const { x1, y1, x2, y2 } = lineEnds(grid, side);
		return trial ? `M${x1} ${y1}L${x} ${y}M${x2} ${y2}L${x} ${y}` : `M${x1} ${y1}L${x2} ${y2}`;
	}
	const r = label === void 0 ? GHOST_CROSS_R : isAssumed(ghost) ? ASSUMED_CROSS_R : LABELLED_CROSS_R;
	return `M${x - r} ${y - r}L${x + r} ${y + r}M${x - r} ${y + r}L${x + r} ${y - r}`;
}
/** A piece of the border that a side is, round its middle. */
function alongSide(grid, side, length) {
	return pieceAt(grid, side, length, grid.isVSide(side));
}
/** A piece of the line that crosses a side, round the border. */
function acrossSide(grid, side, length) {
	return pieceAt(grid, side, length, !grid.isVSide(side));
}
function pieceAt(grid, side, length, vertical) {
	const [x, y] = sideCentre(grid, side);
	const half = length / 2;
	return vertical ? {
		x1: x,
		y1: y - half,
		x2: x,
		y2: y + half
	} : {
		x1: x - half,
		y1: y,
		x2: x + half,
		y2: y
	};
}
// players/zebra-loop/components/BoardView.tsx
var FRAME_W = 6;
var WALL_W = 12;
var LOOP_W = 19;
/** The line inside the border of a black cell: how far in, and how wide. */
var EDGE_INSET = 9;
var EDGE_W = 5;
/** Half the width of a cross, and the width of its strokes. */
var CROSS_R = 11;
var CROSS_W = 4.5;
/** The size of an automatic cross, as a share of a player's. */
var AUTO_CROSS = .72;
/**
* The dashed ring round a wrong mark. Round a line it is wider, as far as the rims
* of two on the sides of one corner of a cell leave each other room.
*/
var RING_R = 23;
var LINE_RING_R = 29;
var RING_W = 5;
var RING_DASHES = 8;
/** How much of a ring is dashes. */
var RING_DASH = .55;
/**
* The cursor: how far its corners stand off the border of the cell, how long
* and how wide their arms are, and what the light rim adds to the width. They
* leave the middle of each side free, where lines and crosses are.
*/
var CORNER_INSET = 13;
var CORNER_ARM = 17;
var CORNER_W = 7;
var CORNER_RIM = 6;
var NOTHING_LIT = {};
/** Draws a puzzle and what is marked on it, for looking at only. */
function BoardView(props) {
	return /* @__PURE__ */ jsx(BoardDrawing, { ...props });
}
/**
* The drawing of a board, which `<Player>` also makes playable. It is an SVG
* that fills the width it is given up to a maximum (see `.zebra-board` in
* `styles.css`, which also has the colours).
*
* The top left corner of the board is the origin of the drawing, and a cell is
* 100 units wide. The layers are groups with a `data-layer`, from the bottom:
* `background`, `shading`, `lit-cells`, `crowded`, `grid`, `black`, `frame`,
* `inspected`, `lit`, `walls`, `marks`, `places`, `ghosts`, `labels`, `refused`,
* `cursor`. `crowded` and those of a hint, `lit-cells`, `lit` and `ghosts`, are
* there only with something in them. So are `inspected` and `places`: the band
* along the grid line whose count is split by colour, and the markers of its
* places, which lie over the lines that cross it there. Cells have a `data-cell`,
* walls, lines, crosses and places a `data-side`, grid lines and their counts a
* `data-line` (`v1` for the vertical line 1, `h1` for the horizontal one) and,
* with `derived`, a `data-state`. The root has the compact form of the puzzle as its
* `data-puzzle`, for whoever wants to take the puzzle out of a page.
*/
function BoardDrawing({ puzzle, board, loop, derived, wrong, refused = [], highlight = NOTHING_LIT, inspected, label, handlers, cursor }) {
	const grid = new Grid(puzzle.n);
	const size = puzzle.n * 100;
	const cells = Array.from({ length: grid.nCells }, (_, cell) => cell);
	const counted = grid.lines().flatMap((line) => {
		const count = countOf(puzzle, line);
		return count === null ? [] : [{
			line,
			count
		}];
	});
	const drawing = layOut(puzzle);
	const { left, top, width, height, countFont, tallyFont, tallyRise } = drawing;
	const isLit = (line) => highlight.lines?.some((lit) => lineId(lit) === lineId(line)) ?? false;
	const tallies = new Map(derived?.tallies.map((tally) => [lineId(tally.line), tally]));
	const lines = loop?.lines ?? board?.lines ?? [];
	const isBroken = (side) => derived?.broken.has(side) ?? false;
	const isWrong = (side) => wrong?.has(side) ?? false;
	const pathOf = (sides) => sides.map((side) => {
		const { x1, y1, x2, y2 } = lineEnds(grid, side);
		return `M${x1} ${y1}L${x2} ${y2}`;
	}).join("");
	const looks = [
		{
			broken: false,
			wrong: false
		},
		{
			broken: false,
			wrong: true
		},
		{
			broken: true,
			wrong: false
		},
		{
			broken: true,
			wrong: true
		}
	].map((look) => ({
		...look,
		sides: lines.filter((side) => isBroken(side) === look.broken && isWrong(side) === look.wrong)
	}));
	const compact = useMemo(() => encodePuzzle(puzzle), [puzzle]);
	const playable = handlers !== void 0;
	const svgRef = useRef(null);
	useEffect(() => {
		const svg = svgRef.current;
		if (!playable || !svg) return;
		const cancel = (event) => {
			if (event.targetTouches.length === 1 && event.cancelable) event.preventDefault();
		};
		svg.addEventListener("touchmove", cancel, { passive: false });
		return () => svg.removeEventListener("touchmove", cancel);
	}, [playable]);
	return /* @__PURE__ */ jsxs("svg", {
		ref: svgRef,
		className: playable ? "zebra-board zebra-playable" : "zebra-board",
		"data-puzzle": compact,
		"data-solved": loop ? "" : void 0,
		role: cursor ? "application" : label === void 0 ? void 0 : "img",
		"aria-label": label,
		"aria-describedby": cursor?.describedBy,
		tabIndex: playable ? 0 : void 0,
		onContextMenu: playable ? (event) => event.preventDefault() : void 0,
		...handlers,
		onKeyDown: cursor?.onKeyDown,
		onPointerDownCapture: playable ? ({ currentTarget }) => {
			currentTarget.toggleAttribute("data-quiet", true);
			currentTarget.removeAttribute("data-keys");
			cursor?.onLeave();
		} : void 0,
		onBlur: playable ? ({ currentTarget }) => {
			currentTarget.removeAttribute("data-quiet");
			currentTarget.removeAttribute("data-keys");
			cursor?.onLeave();
		} : void 0,
		viewBox: `${-left} ${-top} ${width} ${height}`,
		style: {
			"--zebra-board-cells": width / 100,
			"--zebra-board-ratio": width / height
		},
		children: [
			/* @__PURE__ */ jsx("g", {
				"data-layer": "background",
				children: /* @__PURE__ */ jsx("rect", {
					className: "zebra-background",
					width: size,
					height: size
				})
			}),
			/* @__PURE__ */ jsx("g", {
				"data-layer": "shading",
				children: cells.filter((cell) => !isBlack(puzzle, cell)).map((cell) => /* @__PURE__ */ jsx("rect", {
					"data-cell": cell,
					className: grid.isDark(cell) ? "zebra-dark" : "zebra-light",
					...cellBox(grid, cell)
				}, cell))
			}),
			/* @__PURE__ */ jsx(LitCells, {
				grid,
				highlight
			}),
			!loop && derived && derived.crowdedCells.length > 0 && /* @__PURE__ */ jsx("g", {
				"data-layer": "crowded",
				children: derived.crowdedCells.map((cell) => /* @__PURE__ */ jsx("rect", {
					"data-cell": cell,
					className: "zebra-crowded",
					...cellBox(grid, cell)
				}, cell))
			}),
			/* @__PURE__ */ jsx("g", {
				"data-layer": "grid",
				children: grid.lines().map((line) => /* @__PURE__ */ jsx("line", {
					"data-line": lineId(line),
					"data-state": tallies.get(lineId(line))?.state,
					className: countOf(puzzle, line) === null ? "zebra-grid" : "zebra-grid zebra-counted",
					...along(line, 0, size)
				}, lineId(line)))
			}),
			/* @__PURE__ */ jsxs("g", {
				"data-layer": "black",
				children: [puzzle.black.map((cell) => /* @__PURE__ */ jsx("rect", {
					"data-cell": cell,
					className: "zebra-black",
					...cellBox(grid, cell)
				}, cell)), puzzle.black.map((cell) => /* @__PURE__ */ jsx("rect", {
					className: "zebra-black-edge",
					strokeWidth: EDGE_W,
					...cellBox(grid, cell, EDGE_INSET)
				}, cell))]
			}),
			/* @__PURE__ */ jsxs("g", {
				"data-layer": "frame",
				children: [/* @__PURE__ */ jsx("rect", {
					className: "zebra-frame",
					width: size,
					height: size,
					strokeWidth: FRAME_W
				}), counted.map(({ line }) => /* @__PURE__ */ jsx("line", {
					className: "zebra-tick",
					...along(line, -25, 0)
				}, lineId(line)))]
			}),
			inspected && /* @__PURE__ */ jsx(InspectedBand, {
				grid,
				split: inspected
			}),
			/* @__PURE__ */ jsx(LitPlaces, {
				grid,
				highlight
			}),
			/* @__PURE__ */ jsx("g", {
				"data-layer": "walls",
				children: puzzle.walls.map((side) => /* @__PURE__ */ jsx("line", {
					"data-side": side,
					className: "zebra-wall",
					strokeWidth: WALL_W,
					...wallEnds(grid, side)
				}, side))
			}),
			/* @__PURE__ */ jsxs("g", {
				"data-layer": "marks",
				children: [
					!loop && derived?.autoCrosses.map((side) => /* @__PURE__ */ jsx(Cross, {
						grid,
						side,
						automatic: true
					}, side)),
					!loop && board?.crosses.map((side) => /* @__PURE__ */ jsx(Cross, {
						grid,
						side,
						wrong: isWrong(side)
					}, side)),
					lines.filter(isWrong).map((side) => /* @__PURE__ */ jsx(RingCasing, {
						grid,
						side,
						r: LINE_RING_R
					}, side)),
					/* @__PURE__ */ jsx("path", {
						className: "zebra-casing",
						strokeWidth: 24,
						d: pathOf(lines)
					}),
					looks.map(({ broken, wrong, sides }) => sides.length === 0 && (broken || wrong) ? null : /* @__PURE__ */ jsx("path", {
						className: "zebra-line",
						"data-broken": broken ? "" : void 0,
						"data-wrong": wrong ? "" : void 0,
						strokeWidth: LOOP_W,
						d: pathOf(sides)
					}, `${broken} ${wrong}`)),
					lines.map((side) => /* @__PURE__ */ jsx("line", {
						"data-side": side,
						"data-broken": isBroken(side) ? "" : void 0,
						"data-wrong": isWrong(side) ? "" : void 0,
						className: "zebra-segment",
						strokeWidth: LOOP_W,
						...lineEnds(grid, side)
					}, side)),
					lines.filter(isWrong).map((side) => /* @__PURE__ */ jsx(Ring, {
						grid,
						side,
						r: LINE_RING_R
					}, side))
				]
			}),
			inspected && /* @__PURE__ */ jsx(InspectedPlaces, {
				grid,
				split: inspected
			}),
			/* @__PURE__ */ jsx(Ghosts, {
				grid,
				highlight
			}),
			/* @__PURE__ */ jsx("g", {
				"data-layer": "labels",
				"aria-hidden": cursor ? true : void 0,
				children: counted.map(({ line, count }) => {
					const at = line.index * 100;
					const off = -30;
					const tally = tallies.get(lineId(line));
					const places = line.vertical && tallyRise !== null ? {
						tally: {
							x: at,
							y: off - tallyRise
						},
						count: {
							x: at,
							y: off
						}
					} : {
						tally: {},
						count: {}
					};
					const text = /* @__PURE__ */ jsxs("text", {
						"data-line": lineId(line),
						"data-state": tally?.state,
						"data-inspected": inspected && lineId(inspected.line) === lineId(line) ? "" : void 0,
						className: "zebra-count",
						fontSize: countFont,
						...line.vertical ? {
							x: at,
							y: off,
							textAnchor: "middle"
						} : {
							x: off,
							y: at,
							dy: "0.36em",
							textAnchor: "end"
						},
						children: [tally && tally.drawn > 0 && /* @__PURE__ */ jsx("tspan", {
							className: "zebra-tally",
							fontSize: tallyFont,
							...places.tally,
							children: `${tally.drawn}/`
						}), /* @__PURE__ */ jsx("tspan", {
							...places.count,
							children: count
						})]
					}, lineId(line));
					if (!isLit(line)) return text;
					return /* @__PURE__ */ jsxs("g", {
						"data-broken": highlight.broken ? "" : void 0,
						className: "zebra-lit",
						children: [/* @__PURE__ */ jsx("rect", {
							className: "zebra-lit-count",
							...countBox(drawing, line, count, tally?.drawn ?? 0)
						}), text]
					}, lineId(line));
				})
			}),
			/* @__PURE__ */ jsx("g", {
				"data-layer": "refused",
				children: refused.map((refusal) => refusal.kind === "wall" ? /* @__PURE__ */ jsx("line", {
					"data-side": refusal.side,
					className: "zebra-refused",
					strokeWidth: 20,
					...wallEnds(grid, refusal.side)
				}, `wall-${refusal.side}`) : /* @__PURE__ */ jsx("rect", {
					"data-cell": refusal.cell,
					className: "zebra-refused",
					...cellBox(grid, refusal.cell)
				}, `cell-${refusal.cell}`))
			}),
			/* @__PURE__ */ jsx("g", {
				"data-layer": "cursor",
				children: cursor && /* @__PURE__ */ jsx(Cursor, {
					grid,
					cell: cursor.cell,
					waiting: cursor.waiting
				})
			}),
			playable && /* @__PURE__ */ jsx("rect", {
				className: "zebra-touch",
				x: -left,
				y: -top,
				width,
				height
			})
		]
	});
}
/**
* The cell that the keys act on: four corners inside of it, and an arrow
* towards each side while a direction is awaited. The style sheet shows it
* only while the board has the focus and is played by key.
*/
function Cursor({ grid, cell, waiting }) {
	const [x, y] = cellCentre(grid, cell);
	const far = 50 - CORNER_INSET;
	const near = far - CORNER_ARM;
	const corners = [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	].map(([h, v]) => `M${x + h * near} ${y + v * far}H${x + h * far}V${y + v * near}`).join("");
	return /* @__PURE__ */ jsxs("g", {
		className: "zebra-cursor",
		"data-cursor": cell,
		"data-waiting": waiting || void 0,
		children: [
			/* @__PURE__ */ jsx("path", {
				className: "zebra-casing",
				strokeWidth: 13,
				d: corners
			}),
			/* @__PURE__ */ jsx("path", {
				strokeWidth: CORNER_W,
				d: corners
			}),
			waiting && [
				0,
				90,
				180,
				270
			].map((angle) => /* @__PURE__ */ jsx("path", {
				className: "zebra-arrow",
				strokeWidth: CORNER_RIM,
				d: "M0 -36L13 -19H-13Z",
				transform: `translate(${x} ${y}) rotate(${angle})`
			}, angle))
		]
	});
}
function Cross({ grid, side, automatic, wrong }) {
	const [x, y] = sideCentre(grid, side);
	const r = automatic ? CROSS_R * AUTO_CROSS : CROSS_R;
	const d = `M${x - r} ${y - r}L${x + r} ${y + r}M${x - r} ${y + r}L${x + r} ${y - r}`;
	return /* @__PURE__ */ jsxs("g", {
		"data-side": side,
		"data-wrong": wrong ? "" : void 0,
		className: automatic ? "zebra-cross zebra-auto" : "zebra-cross",
		children: [
			/* @__PURE__ */ jsx("path", {
				className: "zebra-casing",
				strokeWidth: 9.5,
				d
			}),
			/* @__PURE__ */ jsx("path", {
				strokeWidth: CROSS_W,
				d
			}),
			wrong && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(RingCasing, {
				grid,
				side,
				r: RING_R
			}), /* @__PURE__ */ jsx(Ring, {
				grid,
				side,
				r: RING_R
			})] })
		]
	});
}
/**
* The sign of a wrong mark: a dashed ring round the middle of its side. A line
* goes through two of the gaps, and stays whole.
*/
function Ring({ grid, side, r }) {
	const [cx, cy] = sideCentre(grid, side);
	const period = 2 * Math.PI * r / RING_DASHES;
	const dash = period * RING_DASH;
	return /* @__PURE__ */ jsx("circle", {
		className: "zebra-ring",
		strokeWidth: RING_W,
		strokeDasharray: `${dash} ${period - dash}`,
		strokeDashoffset: (period + dash) / 2,
		cx,
		cy,
		r
	});
}
/** The rim of a ring, which would cut a line that it lay on. */
function RingCasing({ grid, side, r }) {
	const [cx, cy] = sideCentre(grid, side);
	return /* @__PURE__ */ jsx("circle", {
		className: "zebra-casing",
		strokeWidth: 10,
		cx,
		cy,
		r
	});
}
/** The value of `data-line` for a grid line. */
function lineId({ vertical, index }) {
	return `${vertical ? "v" : "h"}${index}`;
}
/**
* The ends of the bar of a wall. It reaches past the ends of its side by half
* its width, which closes the corner with a wall that meets it there, but not
* beyond the outer edge of the frame.
*/
function wallEnds(grid, side) {
	const [r, c] = grid.sideRC(side);
	const vertical = grid.isVSide(side);
	const start = (vertical ? r : c) * 100;
	const edge = FRAME_W / 2;
	return along({
		vertical,
		index: (vertical ? c : r) + 1
	}, Math.max(start - WALL_W / 2, -3), Math.min(start + 100 + WALL_W / 2, grid.n * 100 + edge));
}
// players/zebra-loop/components/how-to-play/RulesSection.tsx
/** The rules, with a puzzle before and after it is solved. */
function RulesSection({ texts, titleId }) {
	const { rules } = texts;
	const { puzzle, solution } = tutorial6;
	return /* @__PURE__ */ jsxs("section", { children: [
		/* @__PURE__ */ jsx(SectionTitle, {
			id: titleId,
			children: rules.title
		}),
		/* @__PURE__ */ jsx("ul", {
			className: "flex list-disc flex-col gap-1.5 pl-5",
			children: [
				rules.loop,
				rules.wall,
				rules.count,
				rules.noCount,
				rules.unique
			].map((rule) => /* @__PURE__ */ jsx("li", { children: rule }, rule))
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "mt-4 grid justify-items-center gap-4 sm:grid-cols-2",
			children: [/* @__PURE__ */ jsx(Picture, {
				puzzle,
				caption: rules.example,
				label: texts.board(puzzle.n)
			}), /* @__PURE__ */ jsx(Picture, {
				puzzle,
				loop: solution,
				caption: rules.exampleSolved,
				label: texts.board(puzzle.n)
			})]
		}),
		/* @__PURE__ */ jsx("p", {
			className: "mt-5 mb-3",
			children: rules.black
		}),
		/* @__PURE__ */ jsx("div", {
			className: "grid justify-items-center",
			children: /* @__PURE__ */ jsx(Picture, {
				puzzle: black8.puzzle,
				loop: black8.solution,
				caption: rules.blackExample,
				label: texts.board(black8.puzzle.n),
				small: true
			})
		}),
		/* @__PURE__ */ jsx("p", {
			className: "mt-5",
			children: rules.checkerboard
		})
	] });
}
function Picture({ puzzle, loop, caption, label, small }) {
	return /* @__PURE__ */ jsxs("figure", {
		className: `flex w-full flex-col items-center gap-1 ${small ? "max-w-52" : "max-w-64"}`,
		children: [/* @__PURE__ */ jsx(BoardView, {
			puzzle,
			loop,
			label
		}), /* @__PURE__ */ jsx("figcaption", {
			className: "text-center text-xs leading-snug text-gray-600 dark:text-slate-400",
			children: caption
		})]
	});
}
// players/zebra-loop/engine/hint.ts
/**
* The techniques of the logic solver from the cheapest to the most costly, each
* with the lowest difficulty that may need it.
*/
var LADDER = [
	{
		technique: "full-cell",
		difficulty: "easy"
	},
	{
		technique: "two-open-sides",
		difficulty: "easy"
	},
	{
		technique: "no-early-loop",
		difficulty: "easy"
	},
	{
		technique: "line-count",
		difficulty: "easy"
	},
	{
		technique: "row-count",
		difficulty: "medium"
	},
	{
		technique: "ways-through",
		difficulty: "medium"
	},
	{
		technique: "two-ways-in",
		difficulty: "medium"
	},
	{
		technique: "line-colours",
		difficulty: "hard"
	},
	{
		technique: "area-colours",
		difficulty: "expert"
	},
	{
		technique: "what-if",
		difficulty: "expert"
	},
	{
		technique: "deep-what-if",
		difficulty: "master"
	}
];
// players/zebra-loop/hints/examples.ts
/** An empty 4×4 board, on which most of the examples are. */
var SMALL = {
	n: 4,
	black: [],
	walls: [],
	vertical: [
		null,
		null,
		null
	],
	horizontal: [
		null,
		null,
		null
	]
};
/** The first horizontal side of a 4×4 board; the vertical ones come before. */
var H = 12;
function example(technique, reason, marks, { lines = [], crosses = [] }, puzzle = {}) {
	return {
		puzzle: {
			...SMALL,
			...puzzle
		},
		board: {
			lines,
			crosses
		},
		step: {
			technique,
			reason,
			marks
		}
	};
}
/**
* One example per technique, with as few marks as show the point. The pictures
* and the sentences are made from the reasons as those of a hint are.
*/
var EXAMPLES = {
	"full-cell": example("full-cell", {
		kind: "full-cell",
		cell: 5
	}, [[13, "cross"], [17, "cross"]], { lines: [3, 4] }),
	"two-open-sides": example("two-open-sides", {
		kind: "two-open-sides",
		cell: 0
	}, [[0, "line"], [H, "line"]], {}),
	"no-early-loop": example("no-early-loop", {
		kind: "no-early-loop",
		side: 3,
		ends: [4, 5],
		chain: [
			4,
			0,
			1,
			5
		]
	}, [[3, "cross"]], {
		lines: [
			0,
			H,
			13
		],
		crosses: [1]
	}),
	"line-count": example("line-count", {
		kind: "line-count",
		line: {
			vertical: true,
			index: 1
		},
		count: 2,
		drawn: 2,
		open: 2,
		case: "reached"
	}, [[3, "cross"], [6, "cross"]], { lines: [
		0,
		9,
		H,
		20
	] }, { vertical: [
		2,
		null,
		null
	] }),
	"row-count": example("row-count", {
		kind: "row-count",
		column: false,
		index: 0,
		cells: 4,
		before: "frame",
		after: 2,
		joins: 3,
		drawn: 0,
		open: 3,
		case: "needs-all"
	}, [
		[0, "line"],
		[1, "line"],
		[2, "line"]
	], {}, { horizontal: [
		2,
		null,
		null
	] }),
	"ways-through": example("ways-through", {
		kind: "ways-through",
		cell: 9,
		side: 17,
		ends: [8, 13],
		chain: [
			8,
			12,
			13
		]
	}, [[17, "line"]], { lines: [9, 20] }, { walls: [7] }),
	"two-ways-in": example("two-ways-in", {
		kind: "two-ways-in",
		sides: [1, 10],
		part: [
			0,
			1,
			4,
			5,
			8,
			9,
			12,
			13
		]
	}, [[1, "line"], [10, "line"]], {}, { walls: [4, 7] }),
	"line-colours": example("line-colours", {
		kind: "line-colours",
		line: {
			vertical: true,
			index: 2
		},
		count: 2,
		half: "before",
		dark: 4,
		light: 4,
		colour: "light",
		need: 1,
		drawn: 0,
		open: 1,
		case: "needs-all"
	}, [[1, "line"]], {}, {
		walls: [7],
		vertical: [
			null,
			2,
			null
		]
	}),
	"area-colours": example("area-colours", {
		kind: "area-colours",
		area: { rectangle: {
			top: 0,
			left: 1,
			bottom: 1,
			right: 2
		} },
		dark: 2,
		light: 2,
		at_dark: {
			need: 2,
			drawn: 1,
			open: 1,
			case: "needs-all"
		},
		at_light: {
			need: 2,
			drawn: 2,
			open: 1,
			case: "reached"
		}
	}, [[2, "line"], [5, "cross"]], {
		lines: [
			0,
			H,
			17,
			18
		],
		crosses: [3]
	}),
	"what-if": example("what-if", {
		kind: "what-if",
		side: 9,
		assumed: "line",
		rounds: [[{
			side: 31,
			mark: "cross",
			technique: "full-cell"
		}, {
			side: 32,
			mark: "cross",
			technique: "full-cell"
		}], [{
			side: 12,
			mark: "line",
			technique: "two-open-sides"
		}, {
			side: 30,
			mark: "line",
			technique: "line-count"
		}]],
		conflict: {
			kind: "too-many-lines",
			cell: 15,
			lines: 3
		}
	}, [[9, "cross"]], {
		lines: [
			0,
			2,
			8,
			10,
			16,
			17,
			18,
			20,
			23,
			35,
			38
		],
		crosses: [36, 37]
	}, {
		n: 5,
		black: [
			4,
			9,
			14,
			19,
			24
		],
		vertical: [
			4,
			null,
			4,
			null
		],
		horizontal: [
			null,
			null,
			2,
			2
		]
	}),
	"deep-what-if": example("deep-what-if", {
		kind: "what-if",
		side: 46,
		assumed: "line",
		rounds: [
			[{
				side: 34,
				mark: "cross",
				technique: "no-early-loop"
			}],
			[{
				side: 3,
				mark: "line",
				technique: "two-open-sides"
			}, {
				side: 8,
				mark: "line",
				technique: "two-open-sides"
			}],
			[{
				side: 32,
				mark: "cross",
				technique: "no-early-loop"
			}, {
				side: 33,
				mark: "cross",
				technique: "full-cell"
			}]
		],
		conflict: {
			kind: "count-out-of-reach",
			line: {
				vertical: false,
				index: 1
			},
			count: 4,
			drawn: 2,
			open: 1
		}
	}, [[46, "cross"]], {
		lines: [
			0,
			2,
			4,
			7,
			12,
			17,
			19,
			22,
			24,
			25,
			27,
			28,
			29,
			30,
			35,
			40,
			41,
			47,
			54,
			59
		],
		crosses: [
			9,
			14,
			39,
			57,
			58
		]
	}, {
		n: 6,
		walls: [53],
		vertical: [
			null,
			2,
			6,
			null,
			4
		],
		horizontal: [
			4,
			null,
			4,
			null,
			null
		]
	})
};
// players/zebra-loop/hints/words.ts
/**
* Puts a hint into words. `board` holds the marks that the hint was given for,
* and `puzzle` is the one that they are on.
*/
function hintWords(hint, puzzle, board, texts) {
	switch (hint.kind) {
		case "step": return {
			name: texts.names[hint.technique],
			pointer: pointerText(hint.reason, puzzle, texts),
			sentence: sentenceText(hint, puzzle, board, texts)
		};
		case "mistakes": {
			const lines = hint.sides.filter((side) => board.lines.includes(side));
			return {
				name: texts.mistakesName,
				pointer: null,
				sentence: texts.mistakes(lines.length, hint.sides.length - lines.length)
			};
		}
		case "reveal": return {
			name: texts.revealName,
			pointer: null,
			sentence: texts.reveal(sideName(puzzle, hint.side, texts), hint.mark)
		};
		case "solved": return {
			name: texts.solvedName,
			pointer: null,
			sentence: texts.solved
		};
	}
}
/** Where to look for a step. It says nothing of what follows there. */
function pointerText(reason, puzzle, texts) {
	const { pointers } = texts;
	const cell = (id) => cellName(puzzle, id, texts);
	switch (reason.kind) {
		case "full-cell":
		case "two-open-sides": return pointers.cell(cell(reason.cell));
		case "no-early-loop": return pointers.chain(cell(reason.ends[0]), cell(reason.ends[1]));
		case "line-count": return pointers.line(lineName(puzzle, reason.line, texts));
		case "row-count": {
			const { column, index, before, after } = reason;
			const [first, second] = besideRow(column);
			const lines = [...before === "frame" ? [] : [first], ...after === "frame" ? [] : [second]];
			return pointers.row(texts.row(column, index + 1), column, lines);
		}
		case "ways-through": return pointers.waysThrough(cell(reason.cell));
		case "two-ways-in": return pointers.part(reason.part.length);
		case "line-colours": {
			const { line, half } = reason;
			return pointers.half(lineName(puzzle, line, texts), besideLine(line, half));
		}
		case "area-colours": return pointers.area(areaName(reason.area, texts));
		case "what-if": return pointers.side(sideName(puzzle, reason.side, texts), reason.assumed, reason.rounds.length > 2);
	}
}
/** Why a step holds and what it marks, with the numbers of its reason. */
function sentenceText({ reason, marks }, puzzle, board, texts) {
	const cell = (id) => cellName(puzzle, id, texts);
	const nOpen = puzzle.n * puzzle.n - puzzle.black.length;
	switch (reason.kind) {
		case "full-cell": return texts.fullCell(cell(reason.cell), marks.length);
		case "two-open-sides": return texts.twoOpenSides(cell(reason.cell), blockersOf(puzzle, board, reason.cell), marks.length);
		case "no-early-loop": {
			const { side, chain } = reason;
			return texts.noEarlyLoop(sideName(puzzle, side, texts), chain.length, nOpen - chain.length);
		}
		case "line-count": return texts.lineCount(lineName(puzzle, reason.line, texts), reason.count, reason);
		case "row-count": {
			const { column, index, before, after } = reason;
			const [first, second] = besideRow(column);
			const times = (boundary) => boundary === "frame" ? null : boundary;
			return texts.rowCount({
				...reason,
				row: texts.row(column, index + 1),
				black: reason.cells < puzzle.n,
				crossed: [[first, times(before)], [second, times(after)]]
			});
		}
		case "ways-through": {
			const cells = reason.chain.length + 1;
			return texts.waysThrough(cell(reason.cell), cells, nOpen - cells);
		}
		case "two-ways-in": {
			const cells = reason.part.length;
			return texts.twoWaysIn(cells, nOpen - cells, marks.length);
		}
		case "line-colours": {
			const { line, half } = reason;
			const grid = new Grid(puzzle.n);
			const isCounted = (cell) => {
				const [r, c] = grid.cellRC(cell);
				return (line.vertical ? c : r) < line.index === (half === "before");
			};
			return texts.lineColours({
				...reason,
				line: lineName(puzzle, line, texts),
				half: besideLine(line, half),
				black: puzzle.black.some(isCounted)
			});
		}
		case "area-colours": {
			const { area, dark, light, at_dark, at_light } = reason;
			const grid = new Grid(puzzle.n);
			const isIn = (cell) => {
				if (!area.rectangle) return false;
				const { top, left, bottom, right } = area.rectangle;
				const [r, c] = grid.cellRC(cell);
				return r >= top && r <= bottom && c >= left && c <= right;
			};
			return texts.areaColours(areaName(area, texts), {
				dark,
				light,
				black: puzzle.black.some(isIn)
			}, {
				dark: at_dark,
				light: at_light
			});
		}
		case "what-if": return texts.whatIf(sideName(puzzle, reason.side, texts), reason.assumed, reason.rounds.map((round) => gainsOf(round, puzzle, texts)), brokenBy(reason.conflict, puzzle, board, nOpen, texts));
	}
}
/**
* What a round gives, technique by technique. An exact count comes with its
* grid line, the one that the side of a mark lies on, and so once for each grid
* line. The order is that in which a reader meets the marks on the board, from
* the top and from the left; where a round has more than one entry, an entry
* with a single mark and no grid line says where that mark is.
*/
function gainsOf(round, puzzle, texts) {
	const grid = new Grid(puzzle.n);
	/** Where a side is, in half cells from the top and from the left. */
	const at = (side) => {
		const [r, c] = grid.sideRC(side);
		return grid.isVSide(side) ? [2 * r + 1, 2 * c + 2] : [2 * r + 2, 2 * c + 1];
	};
	const inReadingOrder = (a, b) => at(a)[0] - at(b)[0] || at(a)[1] - at(b)[1];
	const entries = [];
	for (const { side, mark, technique } of round) {
		const line = technique === "line-count" ? lineName(puzzle, grid.sideLine(side), texts) : void 0;
		let entry = entries.find((other) => other.technique === technique && other.line === line);
		if (!entry) {
			entry = {
				technique,
				lines: 0,
				crosses: 0,
				line,
				sides: []
			};
			entries.push(entry);
		}
		if (mark === "line") entry.lines++;
		else entry.crosses++;
		entry.sides.push(side);
	}
	for (const entry of entries) entry.sides.sort(inReadingOrder);
	entries.sort((a, b) => inReadingOrder(a.sides[0], b.sides[0]));
	return entries.map(({ sides, ...gain }) => entries.length > 1 && sides.length === 1 && gain.line === void 0 ? {
		...gain,
		place: sideName(puzzle, sides[0], texts)
	} : gain);
}
/** A conflict with its places by name. */
function brokenBy(conflict, puzzle, board, nOpen, texts) {
	switch (conflict.kind) {
		case "too-many-lines": return {
			...conflict,
			cell: cellName(puzzle, conflict.cell, texts)
		};
		case "too-few-sides": return {
			kind: conflict.kind,
			cell: cellName(puzzle, conflict.cell, texts),
			left: conflict.left === 0 ? 0 : 1
		};
		case "count-exceeded": {
			const sides = new Grid(puzzle.n).lineSides(conflict.line);
			return {
				...conflict,
				line: lineName(puzzle, conflict.line, texts),
				before: sides.filter((side) => board.lines.includes(side)).length
			};
		}
		case "count-out-of-reach": return {
			...conflict,
			line: lineName(puzzle, conflict.line, texts)
		};
		case "early-loop": {
			const cells = conflict.cells.length;
			return {
				kind: "early-loop",
				cells,
				missed: nOpen - cells
			};
		}
	}
}
function cellName(puzzle, cell, texts) {
	const [r, c] = new Grid(puzzle.n).cellRC(cell);
	return texts.cell(r + 1, c + 1);
}
function sideName(puzzle, side, texts) {
	const grid = new Grid(puzzle.n);
	const [r, c] = grid.sideRC(side);
	return grid.isVSide(side) ? texts.sideInRow(r + 1, c + 1) : texts.sideInColumn(c + 1, r + 1);
}
/**
* A grid line goes by its place, and by its number too if it has one: the same
* number can stand at both edges of the board, and more than once at one.
*/
function lineName(puzzle, line, texts) {
	const { vertical, index } = line;
	const count = countOf(puzzle, line);
	if (count !== null) return texts.lineWithCountAt(vertical, count, index);
	return vertical ? texts.lineBetweenColumns(index) : texts.lineBetweenRows(index);
}
function areaName(area, texts) {
	if (area.cells) return texts.part(area.cells.length);
	const { top, left, bottom, right } = area.rectangle;
	return texts.rectangle(top + 1, bottom + 1, left + 1, right + 1);
}
/** How the crossings of a grid line split by colour, for the status line. */
function splitWords(split, texts) {
	const { line, count } = split;
	const { vertical, index } = line;
	const name = texts.hints.lineWithCountAt(vertical, count, index);
	return {
		lead: texts.splitLead(name),
		kinds: ["dark", "light"].map((kind) => ({
			kind,
			label: texts.splitKind(vertical, kind === "dark"),
			tally: `${split[kind].drawn}/${split[kind].need}`
		}))
	};
}
var besideRow = (column) => column ? ["left", "right"] : ["above", "below"];
var besideLine = ({ vertical }, half) => besideRow(vertical)[half === "before" ? 0 : 1];
/** What is in the way at each side of a cell that the loop cannot take. */
function blockersOf(puzzle, board, cell) {
	const grid = new Grid(puzzle.n);
	return DIRS.flatMap((d) => {
		const side = grid.cellSide(cell, d);
		const next = grid.neighbor(cell, d);
		if (side === null || next === null) return ["frame"];
		if (isBlack(puzzle, next)) return ["black"];
		if (hasWall(puzzle, side)) return ["wall"];
		return board.crosses.includes(side) ? ["cross"] : [];
	});
}
// players/zebra-loop/utils/marks.ts
/**
* Per side, whether the puzzle itself closes it: it carries a wall, or belongs
* to a black cell. Such a side takes no mark.
*/
function closedSides(puzzle) {
	const grid = new Grid(puzzle.n);
	const walls = new Set(puzzle.walls);
	const black = new Set(puzzle.black);
	return Array.from({ length: grid.nSides }, (_, side) => walls.has(side) || grid.sideCells(side).some((cell) => black.has(cell)));
}
/**
* The marks that a board in the wire format holds, the reverse of `boardOf`.
* Sides that the puzzle closes or that it does not have are left out, as they
* take no mark. A board may come from a storage that holds anything: what is no
* list of sides holds no mark.
*/
function marksOf(puzzle, board) {
	const closed = closedSides(puzzle);
	const marks = closed.map(() => "unknown");
	const put = (sides, mark) => {
		if (!Array.isArray(sides)) return;
		for (const side of sides) if (closed[side] === false) marks[side] = mark;
	};
	put(board?.lines, "line");
	put(board?.crosses, "cross");
	return marks;
}
/** The marks in the wire format. */
function boardOf(marks) {
	const sidesWith = (wanted) => marks.flatMap((mark, side) => mark === wanted ? [side] : []);
	return {
		lines: sidesWith("line"),
		crosses: sidesWith("cross")
	};
}
// players/zebra-loop/utils/derive.ts
/** Whether the lines among `marks` are the loop of `solution`. */
function isComplete(marks, solution) {
	const loop = new Set(solution.lines);
	return marks.every((mark, side) => mark === "line" === loop.has(side));
}
/**
* Works out what the board shows besides the marks themselves. With
* `autoCrosses` the automatic crosses are on the board, and a grid line counts
* them, like every cross, as places that the loop can no longer pass.
*/
function derive(puzzle, marks, { autoCrosses: withAutoCrosses }) {
	const grid = new Grid(puzzle.n);
	const given = closedSides(puzzle);
	const degree = Array(grid.nCells).fill(0);
	marks.forEach((mark, side) => {
		if (mark !== "line") return;
		for (const cell of grid.sideCells(side)) degree[cell]++;
	});
	const auto = marks.map((mark, side) => withAutoCrosses && mark === "unknown" && !given[side] && grid.sideCells(side).some((cell) => degree[cell] >= 2));
	const loops = judgeLoops(puzzle, grid, marks, degree);
	const tallies = grid.lines().flatMap((line) => {
		const count = countOf(puzzle, line);
		if (count === null) return [];
		const sides = grid.lineSides(line);
		const drawn = sides.filter((side) => marks[side] === "line").length;
		return [{
			line,
			count,
			drawn,
			state: tallyState(count, drawn, loops.closed ? 0 : sides.filter((side) => marks[side] === "unknown" && !given[side] && !auto[side]).length)
		}];
	});
	return {
		autoCrosses: auto.flatMap((on, side) => on ? [side] : []),
		...loops,
		tallies
	};
}
/** `left` is how many more lines can still cross the grid line. */
function tallyState(count, drawn, left) {
	if (drawn > count || drawn + left < count) return "broken";
	if (drawn === count) return "met";
	return drawn > 0 ? "started" : "untouched";
}
/** What the lines say about the rule of the one loop. */
function judgeLoops(puzzle, grid, marks, degree) {
	const crowdedCells = degree.flatMap((lines, cell) => lines > 2 ? [cell] : []);
	const loops = closedLoops(grid, marks, degree);
	const nOpen = grid.nCells - puzzle.black.length;
	const closed = loops.some((loop) => loop.length === nOpen);
	const early = !closed && loops.length > 0;
	return {
		broken: new Set([...crowdedCells, ...early ? loops.flat() : []].flatMap((cell) => linesAt(grid, marks, cell))),
		crowdedCells,
		crowded: crowdedCells.length > 0,
		early,
		closed
	};
}
/** The sides of a cell that have a line. */
function linesAt(grid, marks, cell) {
	return DIRS.flatMap((d) => {
		const side = grid.cellSide(cell, d);
		return side !== null && marks[side] === "line" ? [side] : [];
	});
}
/**
* The closed loops among the lines, each as its cells: the pieces in which every
* cell has exactly two lines.
*/
function closedLoops(grid, marks, degree) {
	const seen = /* @__PURE__ */ new Set();
	return degree.flatMap((_, start) => {
		if (degree[start] !== 2 || seen.has(start)) return [];
		const piece = [start];
		seen.add(start);
		for (const cell of piece) for (const side of linesAt(grid, marks, cell)) for (const next of grid.sideCells(side)) {
			if (seen.has(next)) continue;
			seen.add(next);
			piece.push(next);
		}
		return piece.every((cell) => degree[cell] === 2) ? [piece] : [];
	});
}
// players/zebra-loop/utils/press.ts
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
// players/zebra-loop/components/TextLines.tsx
/** The number of a round at the start of its line: in a circle, or "10.". */
var ROUND = /^(?:[\u2460-\u2473]|\d+\.) /;
/**
* The text of a hint, line by line. That of a what-if has several lines, one for
* each round among them. These hang on their numbers, so that a round that wraps
* is still seen as one.
*
* Every line is a block, and the line breaks stay between them, where they show
* nothing: the text of the element is the sentence, letter by letter, and so is
* what one copies.
*/
function TextLines({ text }) {
	const lines = text.split("\n");
	if (lines.length === 1) return text;
	return lines.map((line, i) => {
		const number = ROUND.exec(line)?.[0];
		return /* @__PURE__ */ jsxs(Fragment, { children: [i > 0 && "\n", /* @__PURE__ */ jsx("span", {
			"data-round": number && "",
			className: `block ${i > 0 ? "mt-0.5" : ""} ${number ? "pl-[1.6em] -indent-[1.6em]" : ""}`,
			children: number ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
				className: "inline-block w-[1.6em] indent-0 whitespace-pre",
				children: number
			}), line.slice(number.length)] }) : line
		})] }, i);
	});
}
// players/zebra-loop/components/how-to-play/TechniquesSection.tsx
/** A window that is no phone, whichever way that is held. */
var WIDE = "(min-width: 40rem) and (min-height: 600px)";
/**
* The techniques that the hints name, by the lowest difficulty that may need
* them. The easy ones are open to everybody. The others are folded on a phone,
* where they would make the window very long, but for the one that the window
* opens at.
*/
function TechniquesSection({ texts, titleId, technique: wanted, assist, onTechnique }) {
	const [open] = useState(() => window.matchMedia(WIDE).matches);
	const lessonId = (technique) => `${titleId}-${technique}`;
	const { names, techniquesTitle, techniquesIntro, techniquesPictures } = texts.hints;
	return /* @__PURE__ */ jsxs("section", { children: [
		/* @__PURE__ */ jsx(SectionTitle, {
			id: titleId,
			children: techniquesTitle
		}),
		/* @__PURE__ */ jsx("p", { children: techniquesIntro }),
		/* @__PURE__ */ jsx(TechniquesList, {
			texts,
			lessonId,
			onTechnique
		}),
		/* @__PURE__ */ jsx("p", {
			className: "mt-3",
			children: techniquesPictures
		}),
		DIFFICULTIES.map((difficulty, i) => /* @__PURE__ */ jsxs("div", {
			className: "mt-4",
			children: [/* @__PURE__ */ jsx("h4", {
				className: "mb-1.5 border-b border-gray-300 pb-0.5 text-xs font-bold text-gray-600 dark:border-slate-600 dark:text-slate-400",
				children: texts.difficulties[difficulty]
			}), LADDER.filter((rung) => rung.difficulty === difficulty).map(({ technique }) => i === 0 ? /* @__PURE__ */ jsxs("div", {
				id: lessonId(technique),
				"data-technique": technique,
				children: [/* @__PURE__ */ jsx("h5", {
					tabIndex: -1,
					className: `${lessonTitle} py-1.5`,
					children: names[technique]
				}), /* @__PURE__ */ jsx(Lesson, {
					technique,
					assist,
					texts
				})]
			}, technique) : /* @__PURE__ */ jsxs("details", {
				id: lessonId(technique),
				"data-technique": technique,
				open: open || technique === wanted,
				children: [/* @__PURE__ */ jsx("summary", {
					onKeyDown: ignoreHeldKey,
					className: `${lessonTitle} cursor-pointer touch-manipulation py-2.5`,
					children: names[technique]
				}), /* @__PURE__ */ jsx(Lesson, {
					technique,
					assist,
					texts
				})]
			}, technique))]
		}, difficulty))
	] });
}
var ring = "rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400";
var lessonTitle = `${ring} font-semibold`;
/**
* The names of all techniques, by difficulty. Each leads to its lesson. On a
* phone the names go on under their difficulty where a row is full: a column of
* its own would take the list more rows than half of a small window has.
*/
function TechniquesList({ texts, lessonId, onTechnique }) {
	const listId = useId();
	return /* @__PURE__ */ jsx("nav", {
		"aria-label": texts.hints.techniquesList,
		className: "mt-2 -mx-1 text-[13px]",
		children: DIFFICULTIES.map((difficulty) => /* @__PURE__ */ jsxs("div", {
			role: "group",
			"aria-labelledby": `${listId}-${difficulty}`,
			className: "flex flex-wrap items-center gap-x-1",
			children: [/* @__PURE__ */ jsx("span", {
				id: `${listId}-${difficulty}`,
				className: "pl-1 text-xs font-bold text-gray-600 sm:w-20 dark:text-slate-400",
				children: texts.difficulties[difficulty]
			}), LADDER.filter((rung) => rung.difficulty === difficulty).map(({ technique }) => /* @__PURE__ */ jsx("a", {
				href: `#${lessonId(technique)}`,
				onClick: (event) => {
					event.preventDefault();
					onTechnique(technique);
				},
				className: `${ring} flex min-h-10 min-w-10 touch-manipulation items-center px-1 text-blue-700 underline hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300`,
				children: texts.hints.names[technique]
			}, technique))]
		}, difficulty))
	});
}
/**
* What a technique is, with a picture and what a hint would say of it. Where a
* number can be split, the lesson that teaches the same count says so.
*/
function Lesson({ technique, assist, texts }) {
	const { puzzle, board, step } = EXAMPLES[technique];
	const marks = marksOf(puzzle, board);
	const { lessons, splitLesson } = texts.hints;
	const paragraphs = [...lessons[technique]];
	if (technique === "line-colours" && assist === "hint") paragraphs.push(splitLesson);
	return /* @__PURE__ */ jsxs("div", {
		className: "pb-3",
		children: [paragraphs.map((paragraph, i) => /* @__PURE__ */ jsx("p", {
			className: i === 0 ? void 0 : "mt-1.5",
			children: paragraph
		}, i)), /* @__PURE__ */ jsxs("figure", {
			className: "mt-2 flex flex-col items-center gap-x-4 gap-y-1 sm:flex-row",
			children: [/* @__PURE__ */ jsx("div", {
				className: `shrink-0 ${puzzle.n > 4 ? "w-64" : "w-44"}`,
				children: /* @__PURE__ */ jsx(BoardView, {
					puzzle,
					board,
					derived: derive(puzzle, marks, { autoCrosses: false }),
					highlight: hintPicture({
						kind: "step",
						...step
					}, puzzle, board),
					label: texts.board(puzzle.n)
				})
			}), /* @__PURE__ */ jsx("figcaption", {
				className: "text-xs leading-snug text-gray-600 dark:text-slate-400",
				children: /* @__PURE__ */ jsx(TextLines, { text: sentenceText(step, puzzle, board, texts.hints) })
			})]
		})]
	});
}
// players/zebra-loop/components/ModalDialog.tsx
/**
* A window over the page, open for as long as it is rendered. It is a native
* modal `<dialog>`: the browser keeps the focus and the pointer inside, closes
* it on Escape and gives the focus back to what had it before. The page behind
* it does not scroll (see `.zebra-dialog` in `styles.css`).
*/
function ModalDialog({ labelledBy, initialFocus, className, onClose, children }) {
	const dialogRef = useRef(null);
	const closedByCleanupRef = useRef(false);
	const downBesideRef = useRef(false);
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		const page = document.documentElement;
		const widthOf = () => page.getBoundingClientRect().width;
		const before = widthOf();
		dialog.showModal();
		page.style.setProperty("--zebra-scroll-bar", `${widthOf() - before}px`);
		initialFocus.current?.focus();
		return () => {
			page.style.removeProperty("--zebra-scroll-bar");
			if (!dialog.open) return;
			closedByCleanupRef.current = true;
			dialog.close();
		};
	}, [initialFocus]);
	return /* @__PURE__ */ jsx("dialog", {
		ref: dialogRef,
		"aria-labelledby": labelledBy,
		onClose: (event) => {
			if (closedByCleanupRef.current) closedByCleanupRef.current = false;
			else onClose(event.currentTarget.returnValue);
		},
		onPointerDown: (event) => {
			downBesideRef.current = event.target === event.currentTarget;
		},
		onClick: (event) => {
			if (downBesideRef.current && event.target === event.currentTarget) closeDialog(event);
		},
		className: `zebra-dialog m-auto w-full bg-transparent p-4 backdrop:bg-black/50 dark:backdrop:bg-black/60 ${className}`,
		children
	});
}
// players/zebra-loop/components/HowToPlayModal.tsx
/** The sections of the window, in their order. Each knows nothing of the rest. */
var SECTIONS = [
	{
		title: (texts) => texts.rules.title,
		Section: RulesSection
	},
	{
		title: (texts) => texts.controls.title,
		Section: ControlsSection
	},
	{
		title: (texts) => texts.hints.techniquesTitle,
		Section: TechniquesSection
	}
];
/**
* The space between the contents and what they lead to, in px. A lesson has its
* own, and just over it stands the line under a difficulty.
*/
var SPACE = 8;
/**
* The window that explains the puzzle: its rules, the controls of the player and
* the techniques. It is open for as long as it is rendered.
*/
function HowToPlayModal({ messages: texts = defaultMessages, technique, assist = "hint", onClose }) {
	const titleId = useId();
	const contentRef = useRef(null);
	const contentsRef = useRef(null);
	/** Scrolls to a part of the content, and gives it back. It takes no time. */
	const bringIntoView = (selector, space) => {
		const [content, contents] = [contentRef.current, contentsRef.current];
		const part = content?.querySelector(selector);
		if (!content || !contents || !part) return;
		const { bottom } = contents.getBoundingClientRect();
		content.scrollBy({
			top: part.getBoundingClientRect().top - bottom - space,
			behavior: "instant"
		});
		return part;
	};
	const lessonOf = (technique) => `[data-technique="${technique}"]`;
	useEffect(() => {
		if (technique) bringIntoView(lessonOf(technique), 0);
	}, [technique]);
	const goToLesson = (technique) => {
		const lesson = contentRef.current?.querySelector(lessonOf(technique));
		if (lesson?.matches("details")) lesson.setAttribute("open", "");
		bringIntoView(lessonOf(technique), 0)?.querySelector("h5, summary")?.focus({ preventScroll: true });
	};
	const titleIdOf = (section) => `${titleId}-${section}`;
	return /* @__PURE__ */ jsx(ModalDialog, {
		labelledBy: titleId,
		initialFocus: contentRef,
		className: "max-w-xl",
		onClose,
		children: /* @__PURE__ */ jsxs("div", {
			className: "flex max-h-[min(85dvh,calc(100dvh-4.5rem))] flex-col rounded-lg bg-white text-gray-900 dark:bg-slate-800 dark:text-slate-100",
			children: [/* @__PURE__ */ jsxs("header", {
				className: "flex items-center justify-between border-b border-gray-300 py-2 pr-2 pl-5 dark:border-slate-600",
				children: [/* @__PURE__ */ jsx("h2", {
					id: titleId,
					className: "text-lg font-bold",
					children: texts.howToPlay
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: (event) => closeDialog(event),
					className: "size-10 cursor-pointer touch-manipulation rounded-md text-2xl leading-none text-gray-600 hover:bg-gray-200 dark:text-slate-300 dark:hover:bg-slate-700",
					"aria-label": texts.close,
					children: "×"
				})]
			}), /* @__PURE__ */ jsxs("div", {
				ref: contentRef,
				role: "region",
				"aria-labelledby": titleId,
				tabIndex: 0,
				className: "flex flex-col scroll-pt-14 gap-6 overflow-y-auto overscroll-contain rounded-b-lg px-5 pb-4 text-sm leading-relaxed focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400",
				children: [
					/* @__PURE__ */ jsx("nav", {
						ref: contentsRef,
						"aria-label": texts.contents,
						className: "sticky top-0 z-10 -mx-5 -mb-3 flex shrink-0 flex-wrap gap-x-2 border-b border-gray-300 bg-white px-3 dark:border-slate-600 dark:bg-slate-800",
						children: SECTIONS.map(({ title }, i) => /* @__PURE__ */ jsx("a", {
							href: `#${titleIdOf(i)}`,
							onClick: (event) => {
								event.preventDefault();
								bringIntoView(`[id="${titleIdOf(i)}"]`, SPACE)?.focus({ preventScroll: true });
							},
							className: "flex min-h-10 touch-manipulation items-center rounded-sm px-2 text-blue-700 underline hover:text-blue-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 dark:text-blue-400 dark:hover:text-blue-300 dark:focus-visible:outline-blue-400",
							children: title(texts)
						}, i))
					}),
					SECTIONS.map(({ Section }, i) => /* @__PURE__ */ jsx(Section, {
						texts,
						titleId: titleIdOf(i),
						technique,
						assist,
						onTechnique: goToLesson
					}, i)),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: (event) => closeDialog(event),
						className: "min-h-10 w-full shrink-0 cursor-pointer touch-manipulation rounded-md border border-gray-400 bg-white px-4 font-medium hover:bg-gray-200 dark:border-slate-500 dark:bg-slate-800 dark:hover:bg-slate-700",
						children: texts.gotIt
					})
				]
			})]
		})
	});
}
// players/zebra-loop/hooks/useBoardInput.ts
/** How far a pointer moves before it is a drag: a share of a cell, in px. */
var DRAG_SHARE = .25;
var DRAG_MIN = 5;
var DRAG_MAX = 10;
/** How far outside the frame a stroke may start, in cells. */
var OUTSIDE = .4;
/**
* How far from the centre of its cell the pointer has to be for a step into
* the next one, in cells. It is more than half a cell, so that a wobble along
* the border of two cells does not leave the row or the column.
*/
var REACH = .6;
/** How long a wall or a black cell stays lit after it refused a stroke, in ms. */
var REFUSED_MS = 600;
var NO_CELLS = [];
/**
* Turns what a pointer does on a board into strokes and taps. One pointer
* draws at a time, and any other is ignored until it is up. Two fingers do not
* draw: the browser zooms the page with them, so the second one ends the stroke
* of the first as it is, and nothing starts until one finger is alone again.
*
* A stroke can be taken back as it is drawn: a step back into the cell before
* the last one takes the last step off its path. A step into an earlier cell
* of the path is a step like any other, so that one stroke can close a loop.
*
* The counts stand around the board, where a stroke may start as well. A press
* on one is a tap on it if it ends there too and has stepped into no other cell.
*/
function useBoardInput({ puzzle, disabled, onStroke, onToggleCross, onTapCount, onEnd, completes }) {
	const grid = new Grid(puzzle.n);
	const strokeRef = useRef(null);
	const countRef = useRef(null);
	const fingersRef = useRef(/* @__PURE__ */ new Set());
	const [cells, setCells] = useState(NO_CELLS);
	const { refused, refuse } = useRefusals();
	/** Reports the stroke so far; what follows starts from its last cell. */
	const report = (stroke) => {
		const done = stroke.cells;
		stroke.cells = done.slice(-1);
		setCells(NO_CELLS);
		if (done.length > 1) onStroke(done);
	};
	/** Lets go of a stroke, which ends as it is. */
	const finish = (stroke) => {
		strokeRef.current = null;
		report(stroke);
		if (stroke.dragging) onEnd(stroke.cells[stroke.cells.length - 1]);
	};
	const settle = () => {
		if (strokeRef.current) report(strokeRef.current);
	};
	const onPointerDown = (event) => {
		const before = strokeRef.current;
		if (event.pointerType === "touch") {
			const fingers = fingersRef.current;
			if (event.isPrimary) fingers.clear();
			fingers.add(event.pointerId);
			if (fingers.size > 1) {
				countRef.current = null;
				if (before && fingers.has(before.id)) finish(before);
				return;
			}
		}
		if (before && before.id !== event.pointerId) return;
		if (before) finish(before);
		if (disabled) return;
		const at = positionOf(event, event.currentTarget, puzzle);
		if (!at) return;
		const { x, y } = at;
		const line = event.button === 0 && !event.ctrlKey ? countAt(puzzle, x, y) : null;
		countRef.current = line && {
			id: event.pointerId,
			line
		};
		if (line) capture(event);
		const far = grid.n + OUTSIDE;
		if (Math.min(x, y) < -.4 || Math.max(x, y) > far) return;
		const start = grid.cell(within(grid, y), within(grid, x));
		if (event.button === 2 || event.button === 0 && event.ctrlKey) {
			const side = sideAt(grid, x, y, { strict: false });
			if (side !== null && !closedSides(puzzle)[side]) onToggleCross(side, true);
			onEnd(start);
			return;
		}
		if (event.button !== 0) return;
		if (!line) capture(event);
		strokeRef.current = {
			id: event.pointerId,
			x,
			y,
			dragging: false,
			cells: [start]
		};
	};
	const onPointerMove = (event) => {
		const stroke = strokeRef.current;
		if (!stroke || stroke.id !== event.pointerId || disabled) return;
		const before = stroke.cells;
		const moves = event.nativeEvent.getCoalescedEvents?.() ?? [];
		for (const move of moves.length > 0 ? moves : [event]) {
			const at = positionOf(move, event.currentTarget, puzzle);
			if (at && advance(stroke, at)) {
				finish(stroke);
				return;
			}
		}
		if (stroke.cells !== before) setCells(stroke.cells);
	};
	/** Moves a stroke towards a position; says whether that completes the loop. */
	const advance = (stroke, { x, y, slop }) => {
		if (!stroke.dragging) {
			if (Math.hypot(x - stroke.x, y - stroke.y) < slop) return false;
			stroke.dragging = true;
		}
		for (;;) {
			const cell = stroke.cells[stroke.cells.length - 1];
			const d = stepTowards(grid, cell, x, y);
			const next = d && grid.neighbor(cell, d);
			if (d === null || next === null) return false;
			if (next === stroke.cells[stroke.cells.length - 2]) {
				stroke.cells = stroke.cells.slice(0, -1);
				continue;
			}
			const refusal = refusalOf(puzzle, cell, next);
			if (refusal) refuse(refusal);
			stroke.cells = [...stroke.cells, next];
			countRef.current = null;
			if (completes(stroke.cells)) return true;
		}
	};
	const end = (event, cancelled) => {
		fingersRef.current.delete(event.pointerId);
		endStroke(event, cancelled);
		const press = countRef.current;
		if (press?.id !== event.pointerId) return;
		countRef.current = null;
		if (cancelled || disabled) return;
		const at = positionOf(event, event.currentTarget, puzzle);
		const line = at && countAt(puzzle, at.x, at.y);
		if (line?.vertical === press.line.vertical && line.index === press.line.index) onTapCount(line);
	};
	const endStroke = (event, cancelled) => {
		const stroke = strokeRef.current;
		if (!stroke || stroke.id !== event.pointerId) return;
		if (disabled) strokeRef.current = null;
		else if (stroke.dragging) finish(stroke);
		else {
			strokeRef.current = null;
			if (cancelled) return;
			const side = sideAt(grid, stroke.x, stroke.y, { strict: true });
			if (side !== null && !closedSides(puzzle)[side]) onToggleCross(side, false);
			onEnd(stroke.cells[0]);
		}
	};
	return {
		handlers: {
			onPointerDown,
			onPointerMove,
			onPointerUp: (event) => end(event, false),
			onPointerCancel: (event) => end(event, true)
		},
		cells,
		refused,
		refuse,
		settle
	};
}
/**
* What refuses a step between two neighbouring cells: the wall between them,
* or the black one of the two; `null` if the step can have a line.
*/
function refusalOf(puzzle, from, to) {
	const side = new Grid(puzzle.n).sideBetween(from, to);
	if (side !== null && hasWall(puzzle, side)) return {
		kind: "wall",
		side
	};
	const black = [to, from].find((cell) => isBlack(puzzle, cell));
	return black === void 0 ? null : {
		kind: "cell",
		cell: black
	};
}
/** Keeps a pointer with the board until it is up, wherever it goes. */
function capture(event) {
	try {
		event.currentTarget.setPointerCapture(event.pointerId);
	} catch {}
}
/** What is lit at the moment, and how to light something up. */
function useRefusals() {
	const [refused, setRefused] = useState([]);
	const timersRef = useRef(/* @__PURE__ */ new Map());
	useEffect(() => {
		const timers = timersRef.current;
		return () => {
			timers.forEach((timer) => clearTimeout(timer));
			timers.clear();
			setRefused([]);
		};
	}, []);
	const refuse = (refusal) => {
		const key = JSON.stringify(refusal);
		if (timersRef.current.has(key)) return;
		const timer = setTimeout(() => {
			timersRef.current.delete(key);
			setRefused((lit) => lit.filter((one) => one !== refusal));
		}, REFUSED_MS);
		timersRef.current.set(key, timer);
		setRefused((lit) => [...lit, refusal]);
	};
	return {
		refused,
		refuse
	};
}
/**
* Where a pointer is, in cells from the top left corner of the board, and how
* far it has to move there for a drag. `null` while the board has no size.
*/
function positionOf({ clientX, clientY }, board, puzzle) {
	const rect = board.getBoundingClientRect();
	if (rect.width === 0) return null;
	const { left, top, width } = layOut(puzzle);
	const cell = rect.width * 100 / width;
	return {
		x: (clientX - rect.left) / cell - left / 100,
		y: (clientY - rect.top) / cell - top / 100,
		slop: Math.min(DRAG_MAX, Math.max(DRAG_MIN, cell * DRAG_SHARE)) / cell
	};
}
/** The row or column of a position, or the nearest one of the board. */
function within(grid, position) {
	return Math.min(grid.n - 1, Math.max(0, Math.floor(position)));
}
/**
* The direction of the next step from `cell` towards a position; `null` when
* the position is not clearly outside the cell. A position beyond the frame
* counts as the nearest one on the board.
*/
function stepTowards(grid, cell, x, y) {
	const [r, c] = grid.cellRC(cell);
	const onBoard = (position) => Math.min(grid.n, Math.max(0, position));
	const dx = onBoard(x) - (c + .5);
	const dy = onBoard(y) - (r + .5);
	if (Math.max(Math.abs(dx), Math.abs(dy)) <= REACH) return null;
	if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? "E" : "W";
	return dy > 0 ? "S" : "N";
}
// players/zebra-loop/hooks/useBoardKeys.ts
var ARROWS = {
	ArrowUp: "N",
	ArrowRight: "E",
	ArrowDown: "S",
	ArrowLeft: "W"
};
/** What is said when a wait begins, and when it ends without an arrow key. */
var WAITS = {
	cross: "crossWaits",
	split: "splitWaits"
};
var CANCELLED = {
	cross: "crossCancelled",
	split: "splitCancelled"
};
/**
* Plays a board by key. The arrow keys move a cursor from cell to cell, also
* over walls and black cells. With Shift the step is a stroke of two cells,
* and the cursor stays where it is if a wall or a black cell refuses it. X
* waits for an arrow key and toggles the cross on the side in that direction. C
* waits for one as well, and splits the count of the grid line that the side in
* that direction lies on, or ends that.
*
* Any other key ends the wait and then does what it always does. That goes for
* Shift as well, which is pressed only for a line; an arrow key that finds the
* board waiting is for the cross or the grid line, though Shift may still be
* held from before.
*/
function useBoardKeys({ puzzle, marks, drawing, disabled, onStroke, onToggleCross, onRefused, onSplit, onKey }) {
	const grid = new Grid(puzzle.n);
	const [resting, moveTo] = useState(() => firstOpenCell(puzzle));
	const [wait, setWait] = useState(null);
	if (wait === "split" && !onSplit) setWait(null);
	const heldRef = useRef(null);
	const cell = drawing.at(-1) ?? resting;
	const draw = (d, next, side) => {
		if (disabled) return { kind: "solved" };
		const refusal = refusalOf(puzzle, cell, next);
		if (refusal) onRefused(refusal);
		else moveTo(next);
		onStroke([cell, next]);
		if (refusal) return refusedOutcome(refusal, cell, d);
		return {
			kind: marks[side] === "line" ? "lineErased" : "lineDrawn",
			d
		};
	};
	const cross = (d, next, side) => {
		if (disabled) return { kind: "solved" };
		const refusal = refusalOf(puzzle, cell, next);
		if (refusal) return refusedOutcome(refusal, cell, d);
		onToggleCross(side);
		if (marks[side] === "line") return {
			kind: "lineErased",
			d
		};
		return {
			kind: marks[side] === "cross" ? "crossErased" : "crossSet",
			d
		};
	};
	const split = (side) => {
		const done = onSplit?.(grid.sideLine(side));
		if (done === "split") return null;
		return { kind: done === "ended" ? "splitEnded" : "noSplit" };
	};
	const arrow = (d, withShift) => {
		const next = grid.neighbor(cell, d);
		const side = grid.cellSide(cell, d);
		if (next === null || side === null) return {
			kind: "noCell",
			d
		};
		if (wait === "cross") return cross(d, next, side);
		if (wait === "split") return split(side);
		if (withShift) return draw(d, next, side);
		moveTo(next);
		return { kind: "none" };
	};
	const onKeyDown = (event) => {
		const { key, repeat, currentTarget } = event;
		const plain = !(event.ctrlKey || event.altKey || event.metaKey);
		const d = plain ? ARROWS[key] : void 0;
		const asks = plain ? waitOf(key, onSplit !== null) : null;
		if (!d && !asks) {
			if (!wait || repeat) return;
			setWait(null);
			if (key === "Escape") event.preventDefault();
			onKey({ kind: CANCELLED[wait] });
			return;
		}
		event.preventDefault();
		currentTarget.toggleAttribute("data-keys", true);
		currentTarget.removeAttribute("data-quiet");
		if (repeat && (asks || key === heldRef.current)) return;
		heldRef.current = null;
		if (d) {
			if (wait) heldRef.current = key;
			setWait(null);
			onKey(arrow(d, event.shiftKey));
		} else if (disabled) onKey({ kind: "solved" });
		else if (asks) {
			setWait(wait === asks ? null : asks);
			onKey({ kind: (wait === asks ? CANCELLED : WAITS)[asks] });
		}
	};
	return {
		cell,
		waiting: wait ?? false,
		onKeyDown,
		onLeave: () => setWait(null),
		moveTo
	};
}
/** What a letter waits for. C has something to wait for only with a split. */
function waitOf(key, splits) {
	const letter = key.toLowerCase();
	if (letter === "x") return "cross";
	return letter === "c" && splits ? "split" : null;
}
function firstOpenCell(puzzle) {
	const { nCells } = new Grid(puzzle.n);
	for (let cell = 0; cell < nCells; cell++) if (!isBlack(puzzle, cell)) return cell;
	return 0;
}
/** Why there is no mark in direction `d` of `cell`. */
function refusedOutcome(refusal, cell, d) {
	if (refusal.kind === "wall") return {
		kind: "wallInTheWay",
		d
	};
	if (refusal.cell === cell) return { kind: "inBlackCell" };
	return {
		kind: "blackInTheWay",
		d
	};
}
// players/zebra-loop/hints/check.ts
/**
* Whether an answer of the engine is a hint that the player can show for this
* board. An engine may have none, or be of a later version with a technique that
* the player does not know, so an answer is taken for a hint only if
*
* - it has every field of its kind, with places that are on this board and
*   whole numbers, and with the counts that the puzzle gives at its grid lines;
* - its technique is the one that its reason belongs to;
* - the marks that it offers are those of the solution, each on a side of its
*   own that takes a mark and has none;
* - a reason that names the one side that it decides offers the mark for that
*   side and no other;
* - the mark that a what-if refutes is not that of the solution;
* - a count of colours decides something, and only where a side is open;
* - the marks that it calls mistakes contradict the solution;
* - the board is solved, if it says so.
*
* It does not count again what a reason says of the board, nor follow the
* deduction.
*/
function isHint(answer, puzzle, solution, board) {
	const { n, nCells, nSides } = new Grid(puzzle.n);
	const loop = new Set(solution.lines);
	const closed = closedSides(puzzle);
	const marks = marksOf(puzzle, board);
	const isWhole = (x, below, from = 0) => Number.isInteger(x) && x >= from && x < below;
	/** A number of cells, lines or sides, all of which are fewer than the sides. */
	const isNumber = (x) => isWhole(x, nSides);
	const areNumbers = (...numbers) => numbers.every(isNumber);
	const isSide = (side) => isWhole(side, nSides);
	const isOpenCell = (cell) => isWhole(cell, nCells) && !isBlack(puzzle, cell);
	/** Whether a list has something in it, and nothing that fails the test. */
	const all = (list, test) => Array.isArray(list) && list.length > 0 && list.every(test);
	const pair = (list, test) => all(list, test) && list.length === 2;
	const isOneOf = (value, ...values) => values.includes(value);
	const isMark = (mark) => isOneOf(mark, "line", "cross");
	const isTrue = (side, mark) => isSide(side) && isMark(mark) && mark === "line" === loop.has(side);
	const isOffer = ([side, mark]) => isTrue(side, mark) && !closed[side] && marks[side] === "unknown";
	const isMistake = (side) => isSide(side) && marks[side] !== "unknown" && marks[side] === "line" !== loop.has(side);
	const isCounted = (line, count) => isOneOf(line.vertical, true, false) && isWhole(line.index, n, 1) && isNumber(count) && count === countOf(puzzle, line);
	/**
	* What is beside a row or a column, at the grid line `index` of those that go
	* along it: the frame at the edge of the board, else a number, which is that
	* of the puzzle where the grid line has one.
	*/
	const isBoundary = (boundary, column, index) => {
		if (index === 0 || index === n) return boundary === "frame";
		if (boundary === "frame" || !isNumber(boundary)) return false;
		const count = countOf(puzzle, {
			vertical: column,
			index
		});
		return count === null || count === boundary;
	};
	const isArea = (area) => {
		if (area.rectangle === void 0) return all(area.cells, isOpenCell);
		const { top, left, bottom, right } = area.rectangle;
		return area.cells === void 0 && isWhole(top, n) && isWhole(left, n) && isWhole(bottom, n, top) && isWhole(right, n, left);
	};
	const isCrossings = ({ need, drawn, open, case: end }) => areNumbers(need, drawn, open) && isOneOf(end, "reached", "needs-all", null);
	const isConflict = (conflict) => {
		switch (conflict.kind) {
			case "too-many-lines": return isOpenCell(conflict.cell) && isNumber(conflict.lines);
			case "too-few-sides": return isOpenCell(conflict.cell) && isNumber(conflict.left);
			case "count-exceeded": return isCounted(conflict.line, conflict.count) && isNumber(conflict.drawn);
			case "count-out-of-reach": return isCounted(conflict.line, conflict.count) && areNumbers(conflict.drawn, conflict.open);
			case "early-loop": return all(conflict.cells, isOpenCell);
			default: return false;
		}
	};
	const isReason = (reason) => {
		switch (reason.kind) {
			case "full-cell":
			case "two-open-sides": return isOpenCell(reason.cell);
			case "no-early-loop": return isSide(reason.side) && pair(reason.ends, isOpenCell) && all(reason.chain, isOpenCell);
			case "line-count": return isCounted(reason.line, reason.count) && areNumbers(reason.drawn, reason.open) && isOneOf(reason.case, "reached", "needs-all");
			case "row-count": {
				const { column, index, cells, before, after } = reason;
				return isOneOf(column, true, false) && isWhole(index, n) && isBoundary(before, column, index) && isBoundary(after, column, index + 1) && areNumbers(cells, reason.joins, reason.drawn, reason.open) && isOneOf(reason.case, "reached", "needs-all");
			}
			case "ways-through": return isOpenCell(reason.cell) && isSide(reason.side) && pair(reason.ends, isOpenCell) && all(reason.chain, isOpenCell);
			case "two-ways-in": return pair(reason.sides, isSide) && all(reason.part, isOpenCell);
			case "line-colours": {
				const { dark, light, need, drawn, open } = reason;
				return isCounted(reason.line, reason.count) && isOneOf(reason.half, "before", "after") && isOneOf(reason.colour, "dark", "light") && areNumbers(dark, light, need, drawn, open) && isOneOf(reason.case, "reached", "needs-all");
			}
			case "area-colours": {
				const colours = [reason.at_dark, reason.at_light];
				return isArea(reason.area) && areNumbers(reason.dark, reason.light) && colours.every(isCrossings) && colours.some(({ case: end }) => end !== null) && colours.every(({ case: end, open }) => end === null || open > 0);
			}
			case "what-if": return isSide(reason.side) && isMark(reason.assumed) && !isTrue(reason.side, reason.assumed) && reason.rounds.every((round) => all(round, ({ side, mark, technique }) => isSide(side) && isMark(mark) && LADDER.some((rung) => rung.technique === technique))) && isConflict(reason.conflict);
			default: return false;
		}
	};
	/**
	* Whether the marks are where the sentence of the reason says. Three kinds of
	* reason name the one side that they decide, and the mark that it gets.
	*/
	const isPlaced = (reason, offered) => {
		const only = (side, mark) => offered.length === 1 && offered[0][0] === side && offered[0][1] === mark;
		switch (reason.kind) {
			case "no-early-loop": return only(reason.side, "cross");
			case "ways-through": return only(reason.side, "line");
			case "what-if": return only(reason.side, reason.assumed === "line" ? "cross" : "line");
			default: return true;
		}
	};
	const check = (hint) => {
		switch (hint.kind) {
			case "step": {
				const { technique, reason, marks: offered } = hint;
				return (technique === "deep-what-if" ? "what-if" : technique) === reason.kind && isReason(reason) && all(offered, isOffer) && new Set(offered.map(([side]) => side)).size === offered.length && isPlaced(reason, offered);
			}
			case "reveal": return isOffer([hint.side, hint.mark]);
			case "mistakes": return all(hint.sides, isMistake);
			case "solved": return isComplete(marks, solution);
			default: return false;
		}
	};
	try {
		return check(answer);
	} catch {
		return false;
	}
}
// players/zebra-loop/hooks/useHint.ts
/**
* Asks the engine for a hint and keeps it for as long as the board stays as it
* was. An answer for a board that has changed meanwhile is dropped, and so is
* one that comes after the player is gone.
*/
function useHint({ engine, puzzle, solution, marks, autoCrosses, crossedOut }) {
	const [current, setCurrent] = useState(null);
	if (current && (current.autoCrosses !== autoCrosses || !sameMarks(current.marks, marks))) setCurrent(null);
	const ask = () => {
		const board = boardForHint(marks, crossedOut, solution);
		const asking = {
			stage: "asking",
			marks,
			autoCrosses,
			board
		};
		setCurrent(asking);
		const show = async () => {
			let answer = null;
			try {
				answer = await engine.requestHint(puzzle, solution, board);
			} catch {}
			const shown = isHint(answer, puzzle, solution, board) ? {
				...asking,
				stage: answer.kind === "step" ? "place" : "whole",
				hint: answer
			} : {
				...asking,
				stage: "none"
			};
			setCurrent((now) => now === asking ? shown : now);
		};
		show();
	};
	return {
		current,
		ask,
		showWhole: () => setCurrent((now) => now?.stage === "place" ? {
			...now,
			stage: "whole"
		} : now),
		close: () => setCurrent(null)
	};
}
/** Whether two lists have the same marks. A stroke that ends makes a new list. */
function sameMarks(a, b) {
	return a === b || a.every((mark, side) => mark === b[side]);
}
/**
* The board as the player sees it: with the automatic crosses, which would
* otherwise come back as hints, and which the numbers of a hint would not
* count. Such a cross can only contradict the solution beside a wrong line. It is
* left out then: the line is the mistake, and the cross is no mark of the player.
*/
function boardForHint(marks, crossedOut, solution) {
	const board = boardOf(marks);
	const loop = new Set(solution.lines);
	const more = crossedOut.filter((side) => !loop.has(side));
	if (more.length === 0) return board;
	const crosses = [...board.crosses, ...more].sort((a, b) => a - b);
	return {
		...board,
		crosses
	};
}
// players/zebra-loop/hooks/useRestHeight.ts
/**
* Keeps two CSS variables of a layout at the heights that the style sheet needs
* to fit the whole into the window. `--zebra-rest-height` is what stands above
* and under the board in a single column, and limits the board: without the
* footer, which may be below the window, and with the notes as high as they are
* while no hint covers them, but no higher than the room that they keep. So
* neither a hint nor an answer that is longer than that has a part in the size
* of the board.
* `--zebra-fixed-height` is what a hint in the column beside the board leaves
* to the rest of that column, and limits the hint.
*/
function useRestHeight(layoutRef) {
	useLayoutEffect(() => {
		const layout = layoutRef.current;
		const board = layout?.querySelector(".zebra-board");
		if (!layout || !board) return;
		const heightOf = (part) => part?.getBoundingClientRect().height ?? 0;
		const measure = () => {
			const gap = parseFloat(getComputedStyle(layout).rowGap) || 0;
			let [rest, footer] = [0, 0];
			for (const part of layout.children) {
				if (part === board) continue;
				const height = heightOf(part) + gap;
				if (part.matches("[data-slot=footer]")) footer += height;
				else rest += height;
			}
			const notes = layout.querySelector("[data-slot=notes]");
			const fixed = rest - heightOf(notes);
			const room = notes?.querySelector("[data-slot=room]");
			const over = room ? heightOf(room.parentElement) - heightOf(room) : 0;
			const set = (name, height) => layout.style.setProperty(name, `${Math.ceil(height)}px`);
			set("--zebra-rest-height", fixed + heightOf(notes?.firstElementChild) - over);
			set("--zebra-fixed-height", fixed + footer);
		};
		measure();
		const sizes = new ResizeObserver(measure);
		const observe = () => {
			sizes.disconnect();
			for (const part of layout.children) if (part !== board) sizes.observe(part);
		};
		observe();
		const parts = new MutationObserver(() => {
			observe();
			measure();
		});
		parts.observe(layout, { childList: true });
		return () => {
			sizes.disconnect();
			parts.disconnect();
		};
	}, [layoutRef]);
}
// players/zebra-loop/utils/stroke.ts
/**
* The marks after a stroke through the centres of `cells`, from the `marks`
* before it.
*
* A stroke that only runs along lines erases them. One that steps over any
* side without a line draws: every side it steps over has a line in the end,
* also in place of a cross, so that a line can be extended by starting
* anywhere on it. Walls and the sides of black cells take no line and do not
* count for either; the stroke carries on behind them. Cells that the board
* does not have are passed over in the same way.
*
* Gives `marks` itself if the stroke changes nothing.
*/
function strokeMarks(puzzle, marks, cells) {
	const grid = new Grid(puzzle.n);
	const closed = closedSides(puzzle);
	const sides = cells.slice(1).flatMap((cell, i) => {
		const side = grid.sideBetween(cells[i], cell);
		return side !== null && closed[side] === false ? [side] : [];
	});
	if (sides.length === 0) return marks;
	const erases = sides.every((side) => marks[side] === "line");
	const after = [...marks];
	for (const side of sides) after[side] = erases ? "unknown" : "line";
	return after;
}
// players/zebra-loop/state/reducer.ts
/**
* The game before the first move: with nothing marked, or with the marks of
* `board` as far as they fit the puzzle. There is nothing to undo either way.
*/
function createInitialState(puzzle, solution, board = {
	lines: [],
	crosses: []
}) {
	const marks = marksOf(puzzle, board);
	return {
		puzzle,
		solution,
		marks,
		history: [],
		undone: [],
		wrong: /* @__PURE__ */ new Set(),
		completed: isComplete(marks, solution)
	};
}
/**
* The game after an action. An action that changes nothing gives `state`
* itself, also a Check that finds what the last one found. A completed board
* takes no marks until the loop is opened again by Undo or Reset.
*/
function gameReducer(state, action) {
	const { puzzle, solution, marks, history, undone } = state;
	switch (action.type) {
		case "STROKE":
			if (state.completed) return state;
			return step(state, strokeMarks(puzzle, marks, action.cells));
		case "TOGGLE_CROSS": {
			if (state.completed) return state;
			const { side, overLine = false } = action;
			return step(state, withMarks(state, [[side, marks[side] === "unknown" || marks[side] === "line" && overLine ? "cross" : "unknown"]]));
		}
		case "APPLY_HINT":
			if (state.completed) return state;
			return step(state, withMarks(state, action.marks.map(({ side, mark }) => [side, mark])));
		case "ERASE_MARKS":
			if (state.completed) return state;
			return step(state, withMarks(state, action.sides.map((side) => [side, "unknown"])));
		case "RESET": return step(state, withMarks(state, marks.map((_, side) => [side, "unknown"])));
		case "UNDO": {
			const before = history.at(-1);
			if (before === void 0) return state;
			return {
				...onBoard(state, before),
				history: history.slice(0, -1),
				undone: [...undone, marks]
			};
		}
		case "REDO": {
			const after = undone.at(-1);
			if (after === void 0) return state;
			return {
				...onBoard(state, after),
				history: [...history, marks],
				undone: undone.slice(0, -1)
			};
		}
		case "CHECK": {
			const found = contradictions(marks, solution);
			if (found.length === state.wrong.size) return state;
			return {
				...state,
				wrong: new Set(found)
			};
		}
		default: return state;
	}
}
/**
* The marks with some of them set anew, or the marks themselves if that
* changes nothing. A side that the puzzle closes, or that the board does not
* have, takes no mark.
*/
function withMarks({ puzzle, marks }, changes) {
	const closed = closedSides(puzzle);
	const real = changes.filter(([side, mark]) => closed[side] === false && marks[side] !== mark);
	if (real.length === 0) return marks;
	const after = [...marks];
	for (const [side, mark] of real) after[side] = mark;
	return after;
}
/** One step of the history, to other marks. */
function step(state, marks) {
	if (marks === state.marks) return state;
	return {
		...onBoard(state, marks),
		history: [...state.history, state.marks],
		undone: []
	};
}
/** The game with other marks on the board, and what depends on them. */
function onBoard(state, marks) {
	const { solution, wrong } = state;
	return {
		...state,
		marks,
		wrong: new Set(contradictions(marks, solution).filter((s) => wrong.has(s))),
		completed: isComplete(marks, solution)
	};
}
/** The sides whose marks the solution does not have. */
function contradictions(marks, solution) {
	const loop = new Set(solution.lines);
	return marks.flatMap((mark, side) => mark === (loop.has(side) ? "cross" : "line") ? [side] : []);
}
// players/zebra-loop/utils/colour-split.ts
/**
* How many times the loop crosses a grid line at places of either kind. `null`
* if the grid line has no count, or one that no loop can meet: an odd one, or
* one that is smaller than the surplus of a colour asks for.
*/
function crossingsByKind(puzzle, line) {
	const count = countOf(puzzle, line);
	if (count === null || count % 2 !== 0) return null;
	const grid = new Grid(puzzle.n);
	let surplus = 0;
	for (let cell = 0; cell < grid.nCells; cell++) {
		const [r, c] = grid.cellRC(cell);
		if ((line.vertical ? c : r) >= line.index || isBlack(puzzle, cell)) continue;
		surplus += grid.isDark(cell) ? 1 : -1;
	}
	const [dark, light] = [count / 2 + surplus, count / 2 - surplus];
	return dark < 0 || light < 0 ? null : {
		dark,
		light
	};
}
/**
* The split of a grid line on a board. The sides with an automatic cross are
* those of `autoCrosses`; like every cross they close their place. `null` where
* `crossingsByKind` is.
*/
function splitByColour(puzzle, marks, autoCrosses, line) {
	const count = countOf(puzzle, line);
	const need = crossingsByKind(puzzle, line);
	if (count === null || need === null) return null;
	const grid = new Grid(puzzle.n);
	const closed = closedSides(puzzle);
	const places = grid.lineSides(line).flatMap((side) => {
		const drawn = marks[side] === "line";
		const free = marks[side] === "unknown" && !closed[side] && !autoCrosses.includes(side);
		if (!drawn && !free) return [];
		const [before] = grid.sideCells(side);
		return [{
			side,
			kind: grid.isDark(before) ? "dark" : "light",
			drawn
		}];
	});
	const share = (kind) => ({
		need: need[kind],
		drawn: places.filter((place) => place.kind === kind && place.drawn).length
	});
	return {
		line,
		count,
		dark: share("dark"),
		light: share("light"),
		places
	};
}
// players/zebra-loop/utils/speech.ts
/**
* What a screen reader says after a key: what the key has done, then what the
* cell of the cursor holds now.
*/
function spokenText(puzzle, marks, cell, outcome, texts) {
	const said = outcomeText(outcome, texts);
	const holds = cellText(puzzle, marks, cell, texts);
	return said === null ? holds : said + texts.sentenceGap + holds;
}
function outcomeText(outcome, texts) {
	const { speech } = texts;
	if (outcome.kind === "none") return null;
	if (outcome.kind === "solved") return texts.solved;
	if ("d" in outcome) return speech[outcome.kind](speech.dirs[outcome.d]);
	return speech[outcome.kind];
}
/**
* What a cell holds, in a fixed order: its place, its lines, its crosses, its
* walls, the black cells beside it, and where the board ends. A side is named
* once, a wall beside a black cell as a wall. Of a black cell nothing else is
* said. The automatic crosses are no marks, and are left out.
*/
function cellText(puzzle, marks, cell, texts) {
	const { speech, sentenceGap } = texts;
	const grid = new Grid(puzzle.n);
	const [r, c] = grid.cellRC(cell);
	const said = [speech.cell(r + 1, c + 1)];
	if (isBlack(puzzle, cell)) return [...said, speech.blackCell].join(sentenceGap);
	const holds = (d) => {
		const side = grid.cellSide(cell, d);
		const next = grid.neighbor(cell, d);
		if (side === null || next === null) return "edges";
		if (hasWall(puzzle, side)) return "walls";
		if (isBlack(puzzle, next)) return "blackCells";
		if (marks[side] === "line") return "lines";
		return marks[side] === "cross" ? "crosses" : null;
	};
	for (const thing of [
		"lines",
		"crosses",
		"walls",
		"blackCells",
		"edges"
	]) {
		const where = DIRS.filter((d) => holds(d) === thing);
		if (where.length > 0) said.push(speech[thing](where.length, listOf(where, texts)));
	}
	return said.join(sentenceGap);
}
/** Directions as they are said one after the other. */
function listOf(dirs, { speech }) {
	const names = dirs.map((d) => speech.dirs[d]);
	const last = names.pop();
	return names.length === 0 ? last : names.join(speech.comma) + speech.and + last;
}
/**
* The numbers outside the grid, each with the rows or columns that it stands
* between; `null` if the puzzle has none.
*/
function countsText(puzzle, texts) {
	const { speech, sentenceGap } = texts;
	const said = new Grid(puzzle.n).lines().flatMap((line) => {
		const count = countOf(puzzle, line);
		if (count === null) return [];
		return line.vertical ? [speech.countBetweenColumns(line.index, count)] : [speech.countBetweenRows(line.index, count)];
	});
	return said.length === 0 ? null : [speech.counts, ...said].join(sentenceGap);
}
// players/zebra-loop/components/CommonControls.tsx
function Icon({ children }) {
	return /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 2,
		strokeLinecap: "round",
		strokeLinejoin: "round",
		className: "size-5",
		"aria-hidden": "true",
		children
	});
}
function UndoIcon() {
	return /* @__PURE__ */ jsxs(Icon, { children: [/* @__PURE__ */ jsx("path", { d: "M9 14 4 9l5-5" }), /* @__PURE__ */ jsx("path", { d: "M4 9h10.5a5.5 5.5 0 0 1 0 11H11" })] });
}
function RedoIcon() {
	return /* @__PURE__ */ jsxs(Icon, { children: [/* @__PURE__ */ jsx("path", { d: "m15 14 5-5-5-5" }), /* @__PURE__ */ jsx("path", { d: "M20 9H9.5a5.5 5.5 0 0 0 0 11H13" })] });
}
function ResetIcon() {
	return /* @__PURE__ */ jsxs(Icon, { children: [/* @__PURE__ */ jsx("path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" }), /* @__PURE__ */ jsx("path", { d: "M3 3v5h5" })] });
}
function CheckIcon() {
	return /* @__PURE__ */ jsxs(Icon, { children: [/* @__PURE__ */ jsx("circle", {
		cx: "12",
		cy: "12",
		r: "9"
	}), /* @__PURE__ */ jsx("path", { d: "m8.5 12 2.5 2.5 4.5-5" })] });
}
function HintIcon() {
	return /* @__PURE__ */ jsxs(Icon, { children: [
		/* @__PURE__ */ jsx("path", { d: "M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" }),
		/* @__PURE__ */ jsx("path", { d: "M9 18h6" }),
		/* @__PURE__ */ jsx("path", { d: "M10 22h4" })
	] });
}
function NextIcon() {
	return /* @__PURE__ */ jsxs(Icon, { children: [/* @__PURE__ */ jsx("path", { d: "M5 12h14" }), /* @__PURE__ */ jsx("path", { d: "m13 6 6 6-6 6" })] });
}
var buttonBase = "flex h-14 min-w-15 flex-col items-center justify-center gap-0.5 rounded-md border px-1.5 text-xs whitespace-nowrap cursor-pointer touch-manipulation select-none disabled:cursor-not-allowed disabled:opacity-50";
var plainButton = `${buttonBase} border-gray-400 bg-white text-gray-700 enabled:hover:bg-gray-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:enabled:hover:bg-slate-700`;
var assistButton = `${buttonBase} border-amber-500 bg-amber-50 font-semibold text-amber-900 enabled:hover:bg-amber-100 dark:border-amber-600 dark:bg-amber-900/30 dark:text-amber-100 dark:enabled:hover:bg-amber-900/50`;
/**
* The way on from a solved puzzle, as large as the buttons of the bar. While the
* next puzzle is in the making it says so and takes no press.
*/
function NextPuzzleButton({ onClick, pending, texts }) {
	return /* @__PURE__ */ jsxs("button", {
		type: "button",
		className: `${buttonBase} min-w-24 border-blue-700 bg-blue-700 font-semibold text-white hover:bg-blue-800 dark:border-blue-500 dark:bg-blue-600 dark:hover:bg-blue-700 aria-disabled:cursor-progress aria-disabled:opacity-60`,
		onClick: (event) => {
			if (!pending && !isDoubleClick(event)) onClick();
		},
		onKeyDown: ignoreHeldKey,
		"aria-busy": pending,
		"aria-disabled": pending || void 0,
		children: [/* @__PURE__ */ jsx("span", {
			className: pending ? "zebra-busy" : void 0,
			children: /* @__PURE__ */ jsx(NextIcon, {})
		}), pending ? texts.generating : texts.nextPuzzle]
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
* A double click and a key that is held down are one press. A third click in a
* row is the next one.
*/
function AssistButton({ label, icon, used, usedText, onClick, disabled, busy = false }) {
	const usedId = useId();
	return /* @__PURE__ */ jsxs("div", {
		className: "relative",
		children: [/* @__PURE__ */ jsxs("button", {
			type: "button",
			className: assistButton,
			onClick: (event) => {
				if (!busy && !isDoubleClick(event)) onClick();
			},
			onKeyDown: ignoreHeldKey,
			disabled,
			"aria-busy": busy,
			"aria-disabled": busy || void 0,
			"aria-describedby": used > 0 ? usedId : void 0,
			children: [/* @__PURE__ */ jsx("span", {
				className: busy ? "zebra-busy" : void 0,
				children: icon
			}), label]
		}), used > 0 && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
			className: "pointer-events-none absolute -top-2 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-700 px-1 text-[11px] font-bold text-white tabular-nums dark:bg-amber-500 dark:text-slate-900",
			"aria-hidden": "true",
			children: used
		}), /* @__PURE__ */ jsx("span", {
			id: usedId,
			className: "sr-only",
			children: usedText
		})] })]
	});
}
/**
* The controls every puzzle has, whatever its rules, in one bar right under the
* board, or at the top of the column beside it: Undo, Redo and Reset on the left,
* which only change the board, and Check and Hint on the right, which tell the
* player something about the solution. A host may count those against a play
* (`onAction` reports each check, `onHintRequest` each hint), so they look
* different from the rest and show how many times they were used. A host can
* leave out Hint, or both (`assist` on `<Player>`).
*
* Nothing here knows the rules of the puzzle. The tools that belong to it are
* those of `ZebraLoopTools`.
*/
function CommonControls({ canUndo, onUndo, canRedo, onRedo, canReset, onReset, onCheck, onHint, allowCheck, allowHint, completed, checksUsed, hintsUsed, hintPending, texts }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "flex w-full max-w-md flex-wrap items-center justify-between gap-x-3 gap-y-2",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "flex flex-wrap gap-1.5",
			children: [
				/* @__PURE__ */ jsxs("button", {
					type: "button",
					className: plainButton,
					onClick: onUndo,
					disabled: !canUndo,
					children: [/* @__PURE__ */ jsx(UndoIcon, {}), texts.undo]
				}),
				/* @__PURE__ */ jsxs("button", {
					type: "button",
					className: plainButton,
					onClick: onRedo,
					disabled: !canRedo,
					children: [/* @__PURE__ */ jsx(RedoIcon, {}), texts.redo]
				}),
				/* @__PURE__ */ jsxs("button", {
					type: "button",
					className: plainButton,
					onClick: onReset,
					disabled: !canReset,
					children: [/* @__PURE__ */ jsx(ResetIcon, {}), texts.reset]
				})
			]
		}), (allowCheck || allowHint) && /* @__PURE__ */ jsxs("div", {
			className: "flex flex-wrap gap-1.5",
			children: [allowCheck && /* @__PURE__ */ jsx(AssistButton, {
				label: texts.check,
				icon: /* @__PURE__ */ jsx(CheckIcon, {}),
				used: checksUsed,
				usedText: texts.used(checksUsed),
				onClick: onCheck,
				disabled: completed
			}), allowHint && /* @__PURE__ */ jsx(AssistButton, {
				label: texts.hint,
				icon: /* @__PURE__ */ jsx(HintIcon, {}),
				used: hintsUsed,
				usedText: texts.used(hintsUsed),
				onClick: onHint,
				disabled: completed,
				busy: hintPending
			})]
		})]
	});
}
// players/zebra-loop/components/ConfirmDialog.tsx
/**
* Asks before something is thrown away. The focus starts on Cancel, so that a
* key pressed in haste throws nothing away.
*/
function ConfirmDialog({ title, message, confirmLabel, cancelLabel, onConfirm, onCancel }) {
	const titleId = useId();
	const cancelRef = useRef(null);
	const button = "min-h-10 cursor-pointer touch-manipulation rounded-md border px-4 text-sm font-medium";
	return /* @__PURE__ */ jsx(ModalDialog, {
		labelledBy: titleId,
		initialFocus: cancelRef,
		className: "max-w-sm",
		onClose: (answer) => answer === "confirm" ? onConfirm() : onCancel(),
		children: /* @__PURE__ */ jsxs("div", {
			className: "rounded-lg bg-white p-6 text-gray-900 dark:bg-slate-800 dark:text-slate-100",
			children: [
				/* @__PURE__ */ jsx("h2", {
					id: titleId,
					className: "mb-2 text-lg font-semibold",
					children: title
				}),
				/* @__PURE__ */ jsx("p", {
					className: "mb-5 text-sm leading-relaxed",
					children: message
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "flex justify-end gap-2",
					children: [/* @__PURE__ */ jsx("button", {
						ref: cancelRef,
						type: "button",
						onClick: (event) => closeDialog(event),
						className: `${button} border-gray-400 bg-white hover:bg-gray-200 dark:border-slate-500 dark:bg-slate-800 dark:hover:bg-slate-700`,
						children: cancelLabel
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: (event) => closeDialog(event, "confirm"),
						className: `${button} border-red-700 bg-red-700 text-white hover:bg-red-800`,
						children: confirmLabel
					})]
				})
			]
		})
	});
}
var primary = `h-10 shrink-0 cursor-pointer touch-manipulation rounded-md border px-3 text-sm font-semibold whitespace-nowrap select-none border-amber-700 bg-amber-700 text-white hover:bg-amber-800 dark:border-amber-500 dark:bg-amber-500 dark:text-slate-900 dark:hover:bg-amber-400`;
/** A "?" in a circle: here is more about it. */
function AboutIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 2,
		strokeLinecap: "round",
		strokeLinejoin: "round",
		className: "size-4.5 shrink-0",
		"aria-hidden": "true",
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
}
/**
* A hint in words, where the lines for a beginner stand otherwise. A step is
* told in two stages, so that a player who only wants to know where to look can
* close it before it gives anything away.
*
* The buttons are beside the name, above the text: they stay where they are
* when the text gets longer, and are there when it has to scroll. "Apply" comes
* up where "Show why" was, so for a moment it takes no press: nobody sets the
* marks of a hint by a double click, a row of quick taps or a key that is held
* down, before the reason is on the screen. How a browser counts clicks has no
* part in that.
*
* Escape closes it and gives the focus back to what had it before the panel. An
* Escape outside the panel is for the player.
*/
function HintPanel({ hint, whole, name, text, onShowWhole, onApply, onErase, onClose, onAbout, onFocusLost, texts }) {
	const panelRef = useRef(null);
	const focusLostRef = useRef(onFocusLost);
	useLayoutEffect(() => {
		focusLostRef.current = onFocusLost;
	});
	useLayoutEffect(() => {
		const panel = panelRef.current;
		return () => {
			const root = panel?.getRootNode();
			if (root?.activeElement && panel?.contains(root.activeElement)) focusLostRef.current();
		};
	}, []);
	const cameFromRef = useRef(null);
	const atLessonRef = useRef(false);
	const onKeyDown = (event) => {
		ignoreHeldKey(event);
		if (event.key !== "Escape") return;
		event.preventDefault();
		const cameFrom = cameFromRef.current;
		if (cameFrom instanceof HTMLElement || cameFrom instanceof SVGElement) cameFrom.focus({ preventScroll: true });
		onClose();
	};
	const [label, act] = !whole ? [texts.showWhy, onShowWhole] : hint.kind === "mistakes" ? [texts.takeOff, onErase] : hint.kind === "solved" ? [] : [texts.apply, onApply];
	const [settled, setSettled] = useState(label);
	const settling = settled !== label;
	useEffect(() => {
		if (!settling) return;
		const timer = setTimeout(() => setSettled(label), 400);
		return () => clearTimeout(timer);
	}, [settling, label]);
	return /* @__PURE__ */ jsxs("section", {
		ref: panelRef,
		"data-slot": "hint",
		"data-stage": whole ? "whole" : "place",
		"aria-label": texts.hint,
		onKeyDown,
		onFocus: ({ currentTarget, relatedTarget }) => {
			if (currentTarget.contains(relatedTarget)) return;
			if (atLessonRef.current) atLessonRef.current = false;
			else cameFromRef.current = relatedTarget;
		},
		className: "zebra-hint flex w-full max-w-md flex-col self-start rounded-md border border-amber-500 bg-amber-50 text-gray-900 dark:border-amber-600 dark:bg-slate-800 dark:text-slate-100",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "flex items-center gap-1 pt-1.5 pr-1 pb-0.5 pl-3",
			children: [
				/* @__PURE__ */ jsx("h2", {
					className: "min-w-0 flex-1 text-sm leading-tight font-bold wrap-anywhere text-amber-900 dark:text-amber-200",
					children: onAbout ? /* @__PURE__ */ jsxs("button", {
						type: "button",
						className: "group flex min-h-10 cursor-pointer touch-manipulation items-center gap-1.5 text-left hover:underline",
						onClick: () => {
							atLessonRef.current = true;
							onAbout();
						},
						"aria-label": texts.aboutTechnique(name),
						children: [/* @__PURE__ */ jsx("span", {
							className: "min-w-0",
							children: name
						}), /* @__PURE__ */ jsx(AboutIcon, {})]
					}) : name
				}),
				act && /* @__PURE__ */ jsx("button", {
					type: "button",
					className: primary,
					"data-settling": settling ? "" : void 0,
					onClick: () => {
						if (!settling) act();
					},
					children: label
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "size-10 shrink-0 cursor-pointer touch-manipulation rounded-md text-2xl leading-none text-gray-600 hover:bg-amber-100 dark:text-slate-300 dark:hover:bg-slate-700",
					onClick: onClose,
					"aria-label": texts.close,
					children: "×"
				})
			]
		}), /* @__PURE__ */ jsx("p", {
			className: "min-h-0 overflow-y-auto overscroll-contain px-3 pb-2 text-sm leading-snug",
			children: /* @__PURE__ */ jsx(TextLines, { text })
		})]
	});
}
// players/zebra-loop/components/StatusLine.tsx
/**
* What the player says about the board: how to draw, how a count splits by
* colour, what a control has done, that the puzzle is solved. Where something is
* red it says which rule is broken, in the place of the help or under the others.
* Under that it says how to read the tally of a count, while the board or the
* split shows one.
*
* It has the room for the longest of these from the start, `data-slot="room"`, so
* that the board above it keeps its size and nothing under it moves. Only what
* Check or the split says over something red can need more, and then what is under
* it moves, but not the board: `useRestHeight` leaves out what is over the room.
* "Solved!" has that room for itself and what is beside it. It is mostly not
* full, so what comes next may be a little nearer than the gap that there is
* otherwise: on a small phone that height is the board's.
*/
function StatusLine({ state, derived, notice, split, next, texts }) {
	const help = useCoarsePointer() ? texts.helpTouch : texts.help;
	const { completed } = state;
	const brokenCounts = derived.tallies.filter(({ state }) => state === "broken");
	const over = brokenCounts.filter(({ drawn, count }) => drawn > count).length;
	const short = brokenCounts.length - over;
	const rules = [
		derived.crowded && texts.ruleCrowded(derived.crowdedCells.length),
		derived.early && texts.ruleEarly,
		over > 0 && texts.ruleNumberOver(over),
		short > 0 && texts.ruleNumberShort(short)
	].filter((rule) => rule !== false);
	const nothingWrong = /* @__PURE__ */ jsxs("strong", {
		className: "text-green-700 dark:text-green-400",
		children: [/* @__PURE__ */ jsx(CheckMark, {}), texts.checkNone]
	});
	let said = rules.length > 0 ? null : help;
	let lead = [texts.ruleBroken];
	if (completed) said = /* @__PURE__ */ jsx("strong", {
		className: "rounded-full bg-green-700 px-3 py-0.5 text-white",
		children: texts.solved
	});
	else if (notice === "check") {
		const wrong = [...state.wrong];
		const lines = wrong.filter((side) => state.marks[side] === "line").length;
		said = wrong.length > 0 ? /* @__PURE__ */ jsx("strong", { children: texts.checkSome(lines, wrong.length - lines) }) : nothingWrong;
	} else if (notice === "reset") said = texts.resetDone;
	else if (notice === "noHint") said = texts.noHint;
	else if (split !== null) said = /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
		className: "sr-only",
		children: split.lead
	}), split.kinds.map(({ kind, label, tally }) => /* @__PURE__ */ jsxs(Fragment, { children: [" ", /* @__PURE__ */ jsxs("span", {
		className: "mx-1.5 inline-block",
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "zebra-kind",
				"aria-hidden": "true",
				children: kind === "dark" ? "●" : "○"
			}),
			" ",
			label,
			/* @__PURE__ */ jsx("strong", {
				className: "tabular-nums",
				children: tally
			})
		]
	})] }, kind))] });
	else if (derived.closed && rules.length > 0) {
		said = /* @__PURE__ */ jsx("strong", {
			className: "text-red-700 dark:text-red-400",
			children: texts.loopBroken
		});
		lead = [];
	}
	const counted = derived.tallies.length > 0;
	const tallied = derived.tallies.some(({ drawn, state }) => drawn > 0 && state !== "met");
	const join = (sentences) => sentences.join(texts.sentenceGap);
	const several = Math.max(2, derived.tallies.length);
	const numberRules = [texts.ruleNumberOver(several), texts.ruleNumberShort(several)];
	const allRules = [
		texts.ruleBroken,
		texts.ruleCrowded(several),
		texts.ruleEarly,
		...numberRules
	];
	const everySide = state.marks.length;
	const longest = [
		[help],
		[texts.resetDone],
		[nothingWrong],
		[texts.noHint],
		[/* @__PURE__ */ jsx("strong", { children: texts.checkSome(everySide, everySide) })],
		[/* @__PURE__ */ jsx("strong", { children: texts.loopBroken }), join(numberRules)],
		[null, join(allRules)]
	];
	return /* @__PURE__ */ jsxs("div", {
		className: "-mb-0.5 grid w-full max-w-md text-center text-sm leading-snug *:[grid-area:1/1] zebra-beside:text-left",
		children: [/* @__PURE__ */ jsx("div", {
			"data-slot": "room",
			className: "grid self-start *:[grid-area:1/1]",
			children: longest.map(([said, red], i) => /* @__PURE__ */ jsxs("div", {
				className: "invisible",
				"aria-hidden": "true",
				children: [
					/* @__PURE__ */ jsx("p", { children: said }),
					/* @__PURE__ */ jsx("p", {
						className: small,
						children: red
					}),
					counted && /* @__PURE__ */ jsx("p", {
						className: small,
						children: texts.tallyNote
					})
				]
			}, i))
		}), /* @__PURE__ */ jsxs("div", {
			className: completed ? "flex items-center justify-center zebra-beside:justify-start" : void 0,
			children: [
				/* @__PURE__ */ jsx("p", {
					role: "status",
					className: completed && next ? "mr-4" : void 0,
					children: said
				}),
				completed && next,
				/* @__PURE__ */ jsx("p", {
					role: "status",
					className: `${small} text-red-700 dark:text-red-400`,
					children: rules.length > 0 && join([...lead, ...rules])
				}),
				(tallied || split !== null) && !completed && /* @__PURE__ */ jsx("p", {
					"data-slot": "tally-note",
					className: `${small} text-gray-600 dark:text-slate-400`,
					children: texts.tallyNote
				})
			]
		})]
	});
}
/** It stands in the line of the text after it. */
function CheckMark() {
	return /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 3.5,
		strokeLinecap: "round",
		strokeLinejoin: "round",
		className: "mr-1 inline-block size-4 align-[-0.15em]",
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx("path", { d: "m4 13 5 5L20 6" })
	});
}
/** A line under the first one. An empty one takes no room. */
var small = "text-xs leading-tight not-empty:pt-0.5";
// players/zebra-loop/components/ZebraLoopTools.tsx
/**
* The tools that belong to this puzzle: the switch for the automatic crosses.
* The controls that any puzzle has are those of `CommonControls`. The tools come
* last, under the notes, since they are rarely used: an open hint may move them.
*/
function ZebraLoopTools({ autoCrosses, onAutoCrossesChange, noted, texts }) {
	const noteId = useId();
	return /* @__PURE__ */ jsxs("div", {
		className: "flex w-full max-w-md flex-wrap items-center gap-x-3",
		children: [/* @__PURE__ */ jsxs("label", {
			className: "flex min-h-10 cursor-pointer touch-manipulation items-center gap-2 text-sm select-none",
			children: [
				/* @__PURE__ */ jsx("input", {
					type: "checkbox",
					role: "switch",
					className: "peer sr-only",
					checked: autoCrosses,
					onChange: (event) => onAutoCrossesChange(event.target.checked),
					"aria-describedby": noteId
				}),
				/* @__PURE__ */ jsx("span", {
					className: "flex h-6 w-10 shrink-0 items-center rounded-full bg-gray-300 p-0.5 dark:bg-slate-600 forced-colors:border forced-colors:p-px forced-colors:peer-checked:bg-[Highlight] forced-colors:*:bg-[ButtonText] forced-colors:peer-checked:*:bg-[HighlightText] peer-checked:bg-blue-600 dark:peer-checked:bg-blue-500 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600 dark:peer-focus-visible:outline-blue-400 *:transition-transform peer-checked:*:translate-x-4 motion-reduce:*:transition-none",
					"aria-hidden": "true",
					children: /* @__PURE__ */ jsx("span", { className: "size-5 rounded-full bg-white shadow-sm" })
				}),
				texts.autoCrosses
			]
		}), /* @__PURE__ */ jsx("p", {
			id: noteId,
			className: `min-w-0 flex-1 basis-32 text-xs leading-tight text-gray-600 dark:text-slate-400 ${noted ? "" : "invisible"}`,
			children: texts.autoCrossesNote
		})]
	});
}
// players/zebra-loop/components/Player.tsx
/**
* The play surface for one puzzle.
*
* The session below reads `puzzle` and `solution` once, when it mounts, so it
* is remounted whenever they change to another puzzle. The key is built from
* their content rather than their identity, so that a host that builds an
* equal puzzle on every render keeps the player's progress. The switch for the
* automatic crosses is a preference and not part of a session.
*/
function Player(props) {
	const [ownAutoCrosses, setOwnAutoCrosses] = useState(true);
	return /* @__PURE__ */ jsx(PuzzleSession, {
		...props,
		autoCrosses: props.autoCrosses ?? ownAutoCrosses,
		onAutoCrossesChange: (on) => {
			setOwnAutoCrosses(on);
			callHost(props.onAutoCrossesChange, on);
		}
	}, puzzleKey(props.puzzle, props.solution));
}
/** Identifies a puzzle by its givens, counts and solution. */
function puzzleKey(puzzle, solution) {
	const { n, black, walls, vertical, horizontal } = puzzle;
	return JSON.stringify([
		n,
		black,
		walls,
		vertical,
		horizontal,
		solution.lines
	]);
}
function PuzzleSession({ puzzle, solution, initialBoard, engine, difficulty, assist = "hint", messages: texts = defaultMessages, showTitle = true, onNewPuzzle, onNextPuzzle, nextPuzzlePending = false, notice: hostNotice, footer, onShowHowToPlay, onComplete, onAction, onBoardChange, onHintRequest, autoCrosses, onAutoCrossesChange }) {
	const [state, reducerDispatch] = useReducer(gameReducer, null, () => createInitialState(puzzle, solution, initialBoard));
	const rootRef = useRef(null);
	const layoutRef = useRef(null);
	useRestHeight(layoutRef);
	const host = {
		onAction,
		onBoardChange,
		onComplete,
		onHintRequest
	};
	const hostRef = useRef(host);
	useEffect(() => {
		hostRef.current = host;
	});
	const [checksUsed, setChecksUsed] = useState(0);
	const [hintsUsed, setHintsUsed] = useState(0);
	const [notice, setNotice] = useState(null);
	const [inspected, setInspected] = useState(null);
	const canSplit = assist === "hint" && !state.completed;
	if (inspected && !canSplit) setInspected(null);
	const [asking, setAsking] = useState(null);
	const [heard, setHeard] = useState(null);
	const keysHeardRef = useRef(0);
	const say = (outcome) => setHeard({
		number: ++keysHeardRef.current,
		outcome
	});
	const dispatch = useCallback((action) => {
		if (action.type === "CHECK") setChecksUsed((count) => count + 1);
		setHeard(null);
		if (action.type === "RESET") setInspected(null);
		setNotice(action.type === "CHECK" ? "check" : action.type === "RESET" ? "reset" : null);
		reducerDispatch(action);
		callHost(hostRef.current.onAction, action);
	}, []);
	const toldMarksRef = useRef(state.marks);
	useEffect(() => {
		if (toldMarksRef.current === state.marks) return;
		toldMarksRef.current = state.marks;
		callHost(hostRef.current.onBoardChange, boardOf(state.marks));
	}, [state.marks]);
	const reportedRef = useRef(state.completed);
	useEffect(() => {
		if (!state.completed) reportedRef.current = false;
		else if (!reportedRef.current) {
			reportedRef.current = true;
			callHost(hostRef.current.onComplete);
		}
	}, [state.completed]);
	const splitLine = (line) => {
		if (!crossingsByKind(puzzle, line)) return "refused";
		if (inspected?.vertical === line.vertical && inspected.index === line.index && notice === null) {
			setInspected(null);
			return "ended";
		}
		setInspected(line);
		setNotice(null);
		closeHint();
		return "split";
	};
	const input = useBoardInput({
		puzzle,
		disabled: state.completed,
		onStroke: (cells) => dispatch({
			type: "STROKE",
			cells
		}),
		onToggleCross: (side, overLine) => dispatch(overLine ? {
			type: "TOGGLE_CROSS",
			side,
			overLine
		} : {
			type: "TOGGLE_CROSS",
			side
		}),
		onTapCount: (line) => {
			if (canSplit) splitLine(line);
			setHeard(null);
		},
		onEnd: (cell) => {
			keys.moveTo(cell);
			setHeard(null);
		},
		completes: (cells) => isComplete(strokeMarks(puzzle, state.marks, cells), solution)
	});
	const marks = useMemo(() => strokeMarks(puzzle, state.marks, input.cells), [
		puzzle,
		state.marks,
		input.cells
	]);
	const derived = useMemo(() => derive(puzzle, marks, { autoCrosses }), [
		puzzle,
		marks,
		autoCrosses
	]);
	const drawing = marks !== state.marks;
	const split = inspected && splitByColour(puzzle, marks, derived.autoCrosses, inspected);
	const help = useHint({
		engine,
		puzzle,
		solution,
		marks,
		autoCrosses,
		crossedOut: derived.autoCrosses
	});
	const closeHint = help.close;
	const asked = assist === "hint" ? help.current : null;
	const whole = asked?.stage === "whole";
	const hint = whole || asked?.stage === "place" ? asked.hint : null;
	const words = asked && hint ? hintWords(hint, puzzle, asked.board, texts.hints) : null;
	const technique = hint?.kind === "step" ? hint.technique : void 0;
	const hintText = words && (whole ? words.sentence : words.pointer);
	const highlight = useMemo(() => {
		if (!asked || !hint) return void 0;
		return hint.kind === "step" && !whole ? stepPlace(hint.reason, puzzle) : hintPicture(hint, puzzle, asked.board);
	}, [
		asked,
		hint,
		whole,
		puzzle
	]);
	const wrong = /* @__PURE__ */ new Set([...[...state.wrong].filter((side) => marks[side] === state.marks[side]), ...hint?.kind === "mistakes" ? hint.sides : []]);
	const canUndo = state.history.length > 0 || drawing;
	const canRedo = state.undone.length > 0;
	const hasMarks = marks.some((mark) => mark !== "unknown");
	const control = (action) => {
		input.settle();
		dispatch(action);
		if (action.type === "CHECK") help.close();
	};
	const ask = (question) => {
		input.settle();
		setAsking(question);
	};
	const requestHint = () => {
		if (hint) {
			help.showWhole();
			return;
		}
		input.settle();
		setHintsUsed((count) => count + 1);
		setNotice(null);
		setInspected(null);
		callHost(hostRef.current.onHintRequest);
		help.ask();
	};
	const applyHint = () => {
		if (hint?.kind === "step") {
			const marks = hint.marks.map(([side, mark]) => ({
				side,
				mark
			}));
			control({
				type: "APPLY_HINT",
				marks
			});
		} else if (hint?.kind === "reveal") {
			const { side, mark } = hint;
			control({
				type: "APPLY_HINT",
				marks: [{
					side,
					mark
				}]
			});
		}
	};
	const eraseMistakes = () => {
		if (hint?.kind === "mistakes") control({
			type: "ERASE_MARKS",
			sides: [...hint.sides]
		});
	};
	const keysHelpId = useId();
	const keys = useBoardKeys({
		puzzle,
		marks,
		drawing: input.cells,
		disabled: state.completed,
		onStroke: (cells) => control({
			type: "STROKE",
			cells
		}),
		onToggleCross: (side) => control({
			type: "TOGGLE_CROSS",
			side
		}),
		onRefused: input.refuse,
		onSplit: canSplit ? splitLine : null,
		onKey: (outcome) => outcome ? say(outcome) : setHeard(null)
	});
	const escapeUsedRef = useRef(false);
	const onKeyDown = (event) => {
		if (event.key === "Escape") {
			if (event.repeat) {
				if (escapeUsedRef.current) event.preventDefault();
				return;
			}
			escapeUsedRef.current = event.defaultPrevented || hint !== null;
			if (hint && !event.defaultPrevented) {
				event.preventDefault();
				help.close();
			}
			return;
		}
		if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
		const key = event.key.toLowerCase();
		const redo = key === "z" && event.shiftKey || key === "y" && event.ctrlKey && !event.shiftKey;
		if (!redo && key !== "z") return;
		event.preventDefault();
		if (redo ? canRedo : canUndo) {
			control({ type: redo ? "REDO" : "UNDO" });
			say({ kind: redo ? "redone" : "undone" });
		} else say({ kind: "none" });
	};
	const focusBoard = () => rootRef.current?.querySelector(".zebra-playable")?.focus({ preventScroll: true });
	useLayoutEffect(() => {
		const root = rootRef.current;
		const focused = (root?.getRootNode())?.activeElement;
		if (focused instanceof HTMLButtonElement && focused.disabled && root?.contains(focused)) focusBoard();
	});
	const counts = countsText(puzzle, texts);
	const drawn = layOut(puzzle);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("div", {
			ref: rootRef,
			className: "zebra-player w-full dark:text-slate-100",
			onKeyDown,
			onKeyUp: (event) => {
				if (event.key === "Escape") escapeUsedRef.current = false;
			},
			children: /* @__PURE__ */ jsxs("div", {
				ref: layoutRef,
				className: "zebra-layout",
				style: { "--zebra-board-ratio": drawn.width / drawn.height },
				children: [
					hostNotice && /* @__PURE__ */ jsx("div", {
						"data-slot": "notice",
						className: "w-full max-w-md",
						children: hostNotice
					}),
					/* @__PURE__ */ jsxs("header", {
						"data-slot": "header",
						className: "flex w-full max-w-md flex-wrap items-center gap-x-2 whitespace-nowrap zebra-low:gap-x-1",
						children: [
							showTitle && /* @__PURE__ */ jsx("h1", {
								className: "text-xl font-bold zebra-low:text-base",
								children: texts.title
							}),
							difficulty && /* @__PURE__ */ jsx("span", {
								className: "rounded-sm bg-gray-200 px-2 py-0.5 text-xs dark:bg-slate-700",
								children: texts.difficulties[difficulty]
							}),
							onShowHowToPlay && /* @__PURE__ */ jsx("button", {
								type: "button",
								onClick: () => onShowHowToPlay(technique),
								className: "group -mx-1.5 zebra-low:-mr-1 flex size-10 cursor-pointer touch-manipulation items-center justify-center text-sm font-bold text-gray-600 dark:text-slate-300",
								"aria-label": texts.howToPlay,
								children: /* @__PURE__ */ jsx("span", {
									className: "flex size-7 items-center justify-center rounded-full border border-gray-400 group-hover:bg-gray-200 dark:border-slate-500 dark:group-hover:bg-slate-700",
									children: "?"
								})
							}),
							onNewPuzzle && /* @__PURE__ */ jsx("button", {
								type: "button",
								onClick: () => {
									if (hasMarks && !state.completed) ask("leave");
									else onNewPuzzle();
								},
								className: "ml-auto min-h-10 min-w-10 cursor-pointer touch-manipulation text-sm text-blue-700 underline hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300",
								children: texts.newPuzzle
							})
						]
					}),
					/* @__PURE__ */ jsx(BoardDrawing, {
						puzzle,
						board: boardOf(marks),
						loop: state.completed ? solution : void 0,
						derived,
						wrong,
						refused: input.refused,
						highlight,
						inspected: split ?? void 0,
						label: texts.board(puzzle.n),
						handlers: input.handlers,
						cursor: {
							...keys,
							describedBy: keysHelpId
						}
					}),
					/* @__PURE__ */ jsxs("div", {
						"data-slot": "controls",
						className: "flex w-full flex-col items-center gap-1 pt-1.5",
						children: [
							/* @__PURE__ */ jsxs("p", {
								id: keysHelpId,
								hidden: true,
								children: [texts.speech.help, canSplit && texts.sentenceGap + texts.speech.helpSplit]
							}),
							counts !== null && /* @__PURE__ */ jsx("p", {
								className: "sr-only",
								children: counts
							}),
							/* @__PURE__ */ jsx("div", {
								"aria-live": "polite",
								"aria-atomic": "true",
								className: "sr-only",
								children: heard && /* @__PURE__ */ jsx("p", { children: spokenText(puzzle, state.marks, keys.cell, heard.outcome, texts) }, heard.number)
							}),
							/* @__PURE__ */ jsx("div", {
								"aria-live": "polite",
								"aria-atomic": "true",
								className: "sr-only",
								children: words && `${words.name}${texts.nameGap}${hintText}`
							}),
							/* @__PURE__ */ jsx(CommonControls, {
								canUndo,
								onUndo: () => control({ type: "UNDO" }),
								canRedo,
								onRedo: () => control({ type: "REDO" }),
								canReset: hasMarks,
								onReset: () => ask("reset"),
								onCheck: () => control({ type: "CHECK" }),
								onHint: requestHint,
								allowCheck: assist !== "none",
								allowHint: assist === "hint",
								completed: state.completed,
								checksUsed,
								hintsUsed,
								hintPending: asked?.stage === "asking",
								texts
							}),
							/* @__PURE__ */ jsxs("div", {
								"data-slot": "notes",
								className: "mt-1 grid w-full justify-items-center *:[grid-area:1/1]",
								children: [/* @__PURE__ */ jsx("div", {
									className: `flex w-full justify-center self-start ${words ? "invisible" : ""}`,
									children: /* @__PURE__ */ jsx(StatusLine, {
										state,
										derived,
										notice: asked?.stage === "none" ? "noHint" : notice,
										split: split && splitWords(split, texts),
										next: onNextPuzzle && /* @__PURE__ */ jsx(NextPuzzleButton, {
											onClick: onNextPuzzle,
											pending: nextPuzzlePending,
											texts
										}),
										texts
									})
								}), hint && words && /* @__PURE__ */ jsx(HintPanel, {
									hint,
									whole,
									name: words.name,
									text: hintText ?? "",
									onShowWhole: help.showWhole,
									onApply: applyHint,
									onErase: eraseMistakes,
									onClose: help.close,
									onAbout: technique && onShowHowToPlay && (() => onShowHowToPlay(technique)),
									onFocusLost: focusBoard,
									texts
								})]
							}),
							/* @__PURE__ */ jsx(ZebraLoopTools, {
								noted: derived.autoCrosses.length > 0 && !state.completed,
								autoCrosses,
								onAutoCrossesChange,
								texts
							})
						]
					}),
					footer && /* @__PURE__ */ jsx("div", {
						"data-slot": "footer",
						className: "w-full max-w-md",
						children: footer
					})
				]
			})
		}),
		asking === "reset" && /* @__PURE__ */ jsx(ConfirmDialog, {
			title: texts.resetTitle,
			message: texts.resetMessage,
			confirmLabel: texts.reset,
			cancelLabel: texts.cancel,
			onConfirm: () => {
				setAsking(null);
				control({ type: "RESET" });
			},
			onCancel: () => setAsking(null)
		}),
		asking === "leave" && /* @__PURE__ */ jsx(ConfirmDialog, {
			title: texts.leaveTitle,
			message: texts.leaveMessage,
			confirmLabel: texts.leaveConfirm,
			cancelLabel: texts.cancel,
			onConfirm: () => {
				setAsking(null);
				onNewPuzzle?.();
			},
			onCancel: () => setAsking(null)
		})
	] });
}
// players/zebra-loop/components/PuzzleApp.tsx
/** How long a puzzle is in the making before the form offers Cancel, in ms. */
var CANCEL_AFTER_MS = 1e3;
function engineFailure(error) {
	return {
		kind: "engine",
		message: error instanceof Error ? error.message : String(error)
	};
}
/**
* The whole app for one puzzle at a time: the form that asks for a puzzle, the
* player, and How to play.
*
* It knows nothing of where it runs. What a host does with the parameters of a
* puzzle, such as keeping them in the URL, goes through the callbacks.
*/
function PuzzleApp({ engine, initialRequest, initialForm, storage, messages: texts = defaultMessages, showTitle = true, onGenerated, onCleared, onComplete }) {
	const [pending, setPending] = useState(initialRequest ?? null);
	const [game, setGame] = useState(null);
	const [failure, setFailure] = useState(null);
	const [slow, setSlow] = useState(null);
	const [lastSeed, setLastSeed] = useState();
	const [showHowToPlay, setShowHowToPlay] = useState(false);
	const [autoCrosses, setAutoCrosses] = useState(() => keptAutoCrosses(storage));
	const filled = initialRequest ?? initialForm;
	const [size, setSize] = useState(PUZZLE_SIZES.find((n) => n === filled?.n) ?? PUZZLE_SIZES[0]);
	const [difficulty, setDifficulty] = useState(filled?.difficulty ?? DIFFICULTIES[0]);
	const [seedText, setSeedText] = useState(filled?.seed?.toString() ?? "");
	const id = useId();
	const appRef = useRef(null);
	const generateRef = useRef(null);
	const gamesRef = useRef(0);
	const focusDueRef = useRef(false);
	const quietRef = useRef(false);
	const hostRef = useRef({
		onGenerated,
		onCleared,
		storage
	});
	useEffect(() => {
		hostRef.current = {
			onGenerated,
			onCleared,
			storage
		};
	}, [
		onGenerated,
		onCleared,
		storage
	]);
	const leave = useCallback((puzzle) => {
		forgetBoard(hostRef.current.storage, puzzle);
		focusDueRef.current = true;
		setGame(null);
		setSeedText("");
		callHost(hostRef.current.onCleared);
	}, []);
	useEffect(() => {
		if (!pending) return;
		let dropped = false;
		let ended = false;
		const { n, seed, difficulty, asked, after } = pending;
		const controller = new AbortController();
		let left = after === void 0;
		const toForm = () => {
			if (after && !left) leave(after);
			left = true;
		};
		const timer = setTimeout(() => {
			setSlow(pending);
			toForm();
		}, CANCEL_AFTER_MS);
		const generate = async () => {
			try {
				const { signal } = controller;
				const result = await engine.generatePuzzle(n, seed, difficulty, { signal });
				if (dropped) return;
				focusDueRef.current = true;
				quietRef.current = asked === void 0;
				if (after && !left) forgetBoard(hostRef.current.storage, after);
				const board = keptBoard(hostRef.current.storage, result.puzzle);
				const missed = result.exact === false ? difficulty : void 0;
				setGame({
					...result,
					number: ++gamesRef.current,
					board,
					missed
				});
				if (asked) callHost(hostRef.current.onGenerated, n, seed.toString(), asked);
			} catch (error) {
				if (dropped) return;
				toForm();
				setFailure(engineFailure(error));
			}
			ended = true;
			setLastSeed(seed.toString());
			setPending(null);
		};
		generate();
		return () => {
			dropped = true;
			clearTimeout(timer);
			if (!ended) controller.abort();
		};
	}, [
		engine,
		pending,
		leave
	]);
	useEffect(() => {
		const app = appRef.current;
		if (!app || !focusDueRef.current || showHowToPlay) return;
		focusDueRef.current = false;
		const focused = app.getRootNode().activeElement ?? document.activeElement;
		if (focused && focused !== document.body && !app.contains(focused)) return;
		const target = app.querySelector(game ? ".zebra-playable" : "form select");
		if (game && quietRef.current) target?.setAttribute("data-quiet", "");
		target?.focus({ preventScroll: true });
	}, [game, showHowToPlay]);
	const cancel = () => {
		flushSync(() => setPending(null));
		generateRef.current?.focus({ preventScroll: true });
	};
	const submit = (event) => {
		event.preventDefault();
		if (pending) return;
		let seed;
		try {
			seed = seedText.trim() === "" ? engine.randomSeed() : parseSeed(seedText);
		} catch (error) {
			setFailure(engineFailure(error));
			return;
		}
		if (seed === null) {
			setFailure({ kind: "seed" });
			return;
		}
		setFailure(null);
		setPending({
			n: size,
			seed,
			difficulty,
			asked: difficulty
		});
	};
	/** Asks for a puzzle like the one on the screen, which is solved. */
	const goOn = ({ puzzle, difficulty: has, missed }) => {
		const difficulty = missed ?? has;
		if (PUZZLE_SIZES.some((n) => n === puzzle.n)) setSize(puzzle.n);
		setDifficulty(difficulty);
		setFailure(null);
		try {
			const seed = engine.randomSeed();
			const { n } = puzzle;
			setPending({
				n,
				seed,
				difficulty,
				asked: difficulty,
				after: puzzle
			});
		} catch (error) {
			leave(puzzle);
			setFailure(engineFailure(error));
		}
	};
	const cancellable = pending !== null && slow === pending;
	const field = "min-h-10 rounded-md border border-gray-400 bg-white placeholder:text-gray-500 dark:border-slate-600 dark:bg-slate-800 dark:placeholder:text-slate-400";
	const seedErrorId = `${id}-seed-error`;
	return /* @__PURE__ */ jsxs("div", {
		ref: appRef,
		className: "zebra-app flex w-full flex-col items-center dark:text-slate-100",
		children: [game ? /* @__PURE__ */ jsx(Player, {
			puzzle: game.puzzle,
			solution: game.solution,
			initialBoard: game.board,
			onBoardChange: (board) => keepBoard(storage, game.puzzle, board),
			difficulty: game.difficulty,
			engine,
			messages: texts,
			showTitle,
			autoCrosses,
			onAutoCrossesChange: (on) => {
				setAutoCrosses(on);
				keepAutoCrosses(storage, on);
			},
			onNewPuzzle: () => {
				setPending(null);
				leave(game.puzzle);
			},
			onComplete,
			onNextPuzzle: () => goOn(game),
			nextPuzzlePending: pending !== null,
			onShowHowToPlay: (technique) => setShowHowToPlay({ technique }),
			notice: game.missed && /* @__PURE__ */ jsx("p", {
				role: "status",
				className: "mb-1 rounded-md bg-amber-100 px-3 py-1 text-center text-xs dark:bg-amber-900/30 dark:text-amber-100",
				children: texts.notExact(texts.difficulties[game.missed], texts.difficulties[game.difficulty])
			}),
			footer: lastSeed !== void 0 && /* @__PURE__ */ jsx("p", {
				className: "pt-2 text-center text-xs text-gray-600 zebra-beside:text-left dark:text-slate-400",
				children: texts.seedOf(lastSeed)
			})
		}, game.number) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
			showTitle && /* @__PURE__ */ jsx("h1", {
				className: "text-2xl font-bold",
				children: texts.title
			}),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				onClick: () => setShowHowToPlay({}),
				className: "mt-1 min-h-10 cursor-pointer px-2 text-sm text-blue-700 underline hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300",
				children: texts.howToPlay
			}),
			/* @__PURE__ */ jsxs("form", {
				onSubmit: submit,
				className: "mt-4 grid w-full max-w-xs grid-cols-[auto_1fr] items-center gap-3",
				children: [
					/* @__PURE__ */ jsx("label", {
						htmlFor: `${id}-size`,
						children: texts.size
					}),
					/* @__PURE__ */ jsx("select", {
						id: `${id}-size`,
						className: `${field} px-2`,
						value: size,
						onChange: (event) => setSize(Number(event.target.value)),
						children: PUZZLE_SIZES.map((n) => /* @__PURE__ */ jsx("option", {
							value: n,
							children: `${n}×${n}`
						}, n))
					}),
					/* @__PURE__ */ jsx("label", {
						htmlFor: `${id}-difficulty`,
						children: texts.difficulty
					}),
					/* @__PURE__ */ jsx("select", {
						id: `${id}-difficulty`,
						className: `${field} px-2`,
						value: difficulty,
						onChange: (event) => setDifficulty(event.target.value),
						children: DIFFICULTIES.map((name) => /* @__PURE__ */ jsx("option", {
							value: name,
							children: texts.difficulties[name]
						}, name))
					}),
					/* @__PURE__ */ jsx("label", {
						htmlFor: `${id}-seed`,
						children: texts.seed
					}),
					/* @__PURE__ */ jsx("input", {
						id: `${id}-seed`,
						className: `${field} min-w-0 px-3`,
						type: "text",
						inputMode: "numeric",
						autoComplete: "off",
						placeholder: texts.seedRandom,
						value: seedText,
						onChange: (event) => {
							setSeedText(event.target.value);
							if (failure?.kind === "seed") setFailure(null);
						},
						"aria-invalid": failure?.kind === "seed",
						"aria-describedby": failure?.kind === "seed" ? seedErrorId : void 0
					}),
					cancellable ? /* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: cancel,
						className: "col-span-2 mt-1 min-h-11 cursor-pointer touch-manipulation rounded-md border border-gray-400 bg-white px-4 font-semibold hover:bg-gray-200 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700",
						children: texts.cancel
					}, "cancel") : /* @__PURE__ */ jsx("button", {
						ref: generateRef,
						type: "submit",
						onClick: submit,
						disabled: pending !== null,
						className: "col-span-2 mt-1 min-h-11 cursor-pointer touch-manipulation rounded-md border border-blue-700 bg-blue-700 px-4 font-semibold text-white enabled:hover:bg-blue-800 dark:border-blue-500 dark:bg-blue-600 dark:enabled:hover:bg-blue-700 disabled:cursor-progress disabled:opacity-60",
						children: pending ? texts.generating : texts.generate
					}, "generate")
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mt-3 flex w-full max-w-xs flex-col gap-1 text-sm",
				children: [
					cancellable && /* @__PURE__ */ jsx("p", {
						role: "status",
						className: "text-center",
						children: texts.generating
					}),
					failure && /* @__PURE__ */ jsx("p", {
						role: "alert",
						id: seedErrorId,
						className: "text-red-700 dark:text-red-400",
						children: failure.kind === "seed" ? texts.seedInvalid : texts.generateFailed
					}),
					failure?.kind === "engine" && failure.message !== "" && /* @__PURE__ */ jsx("p", {
						className: "text-xs wrap-anywhere text-gray-600 dark:text-slate-400",
						children: failure.message
					}),
					lastSeed !== void 0 && !pending && /* @__PURE__ */ jsx("p", {
						className: "text-xs text-gray-600 dark:text-slate-400",
						children: texts.lastSeed(lastSeed)
					})
				]
			})
		] }), showHowToPlay && /* @__PURE__ */ jsx(HowToPlayModal, {
			messages: texts,
			technique: showHowToPlay.technique,
			onClose: () => setShowHowToPlay(false)
		})]
	});
}
// players/zebra-loop/engine/wasm.ts
/**
* The engine that runs in the browser, in the WebAssembly `zebra-loop-wasm`,
* which takes and returns JSON text.
*
* `load` resolves to the module once it can be called. It runs before every
* call, so it should load the module only once.
*/
function wasmEngine(load) {
	return {
		async generatePuzzle(n, seed, difficulty) {
			const { generate_puzzle } = await load();
			return JSON.parse(generate_puzzle(n, seed, difficulty));
		},
		async requestHint(puzzle, solution, board) {
			const { next_hint } = await load();
			const hint = next_hint(JSON.stringify(puzzle), JSON.stringify(solution), JSON.stringify(board));
			return JSON.parse(hint);
		},
		randomSeed: () => crypto.getRandomValues(/* @__PURE__ */ new BigUint64Array(1))[0]
	};
}
export { BoardView, DIFFICULTIES, DIRS, Grid, HowToPlayModal, LADDER, MAX_N, MIN_N, PUZZLE_SIZES, Player, PuzzleApp, PuzzleTextError, boardOf, countOf, createInitialState, decodePuzzle, defaultMessages, derive, encodePuzzle, gameReducer, hasWall, isBlack, marksOf, normalizeDifficultyParam, parseSeed, wasmEngine };
