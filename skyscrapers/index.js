import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useReducer, useRef, useState } from "react";
import { C as PressButton, D as show, E as focusedNear, M as CheckResult, O as Controls, S as MadeOf, T as HelpDialog, _ as frameMessages, b as HintPanel, c as Notice, d as parseSeed, f as randomSeed, g as formMessages, h as difficultyNames, i as useGenerator, l as PresetChoice, m as dialogMessages, n as normalizeDifficultyParam, o as DifficultyChoice, p as controlsMessages, r as useViewFocus, s as GenerateForm, t as DIFFICULTIES, u as SizeChoice, v as NextPuzzleButton, w as ConfirmDialog, x as Header, y as Solved } from "../difficulty-CQyhoBhV.js";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// players/skyscrapers/messages/default-messages.tsx
/** A cell, by its row and column, counted from 1. */
function cell(row, col) {
	return `R${row + 1}C${col + 1}`;
}
function cells(cells, between = ", ") {
	return cells.map(([row, col]) => cell(row, col)).join(between);
}
function line(line) {
	return "row" in line ? `row ${line.row + 1}` : `column ${line.col + 1}`;
}
function lines(lines) {
	return lines.map(line).join(", ");
}
function clue(clue) {
	if ("top" in clue) return `top clue of column ${clue.top + 1}`;
	if ("bottom" in clue) return `bottom clue of column ${clue.bottom + 1}`;
	if ("left" in clue) return `left clue of row ${clue.left + 1}`;
	return `right clue of row ${clue.right + 1}`;
}
/** On which side of its line a clue is. */
function side(clue) {
	return Object.keys(clue)[0];
}
/** What a step does to the board. */
function actions(actions) {
	return actions.map(({ kind, row, col, value }) => kind === "place" ? `Place ${value} at ${cell(row, col)}` : `Eliminate ${value} from ${cell(row, col)}`).join(", ");
}
/**
* Every text the player shows, in English, the only language in this package.
* A host shows another language, or other words, by passing its own texts in
* the same shape as `messages`.
*
* A text with values in it is a function that builds the whole sentence, since
* another language may put them in another order.
*/
var defaultMessages = {
	title: "Skyscrapers",
	difficulties: difficultyNames,
	...frameMessages,
	...dialogMessages,
	resetMessage: "All entries and memo marks will be cleared. This cannot be undone.",
	leaveMessage: "The entries and memo marks on this board will be lost.",
	/** The board, for a screen reader. */
	board: {
		label: (n) => `Board, ${n} by ${n} cells`,
		/** A cell: what is in it, and the clues of its row and column. */
		cell: ({ row, col, value, memo, given, wrong, clues }) => {
			const parts = [cell(row, col), value ?? "empty"];
			if (memo.length > 0) parts.push(`memo ${memo.join(" ")}`);
			if (given) parts.push("given");
			if (wrong) parts.push("incorrect");
			const around = clues.map(({ side, value, broken }) => `${side} ${value}${broken ? " (not met)" : ""}`);
			return around.length === 0 ? parts.join(", ") : `${parts.join(", ")}; clues: ${around.join(", ")}`;
		}
	},
	/** The controls under the board. */
	controls: {
		/** After Space, which chooses what the number keys do. */
		numberKeys: (memo) => memo ? "The number keys write memo marks. Space ends that." : "The number keys enter numbers.",
		clearMemo: "Clear candidates",
		fillMemo: "Fill memo",
		highlight: "Highlight",
		highlightNumber: "Highlight a number",
		highlighting: (value) => `Highlighting ${value}. Change highlight`,
		clearHighlight: "Clear highlight",
		...controlsMessages
	},
	hint: {
		techniques: {
			"naked-singles": "Naked Single",
			"hidden-singles": "Hidden Single",
			"clue-pruning": "Clue Pruning",
			"visibility-analysis": "Visibility Analysis",
			"naked-sets": "Naked Set",
			"x-wing": "X-Wing",
			"xy-chain": "XY-Chain",
			"als-xz": "ALS-XZ",
			"prefix-permutation": "Prefix Permutation",
			"simple-permutation": "Simple Permutation",
			"permutation-enumeration": "Permutation Enumeration",
			"dual-clue-permutation": "Dual-Clue Permutation",
			"simple-forcing-chain": "Simple Forcing Chain",
			"full-forcing-chain": "Full Forcing Chain"
		},
		descriptions: {
			"naked-singles": "A cell has only one possible value left.",
			"hidden-singles": "A value fits in only one cell of a row or column.",
			"clue-pruning": "An edge clue rules out values that can't be placed without breaking visibility.",
			"visibility-analysis": "Combining a clue with placed buildings forces or forbids specific values.",
			"naked-sets": "A group of cells in a line shares exactly that many candidates, locking those values to those cells.",
			"x-wing": "A value's candidates form a rectangle across two rows/columns, so other cells in those columns/rows can't hold it.",
			"xy-chain": "A chain of cells with exactly two candidates each forces a value into one endpoint, so cells sharing a row or column with both ends can drop it.",
			"als-xz": "Two cell groups, each one short of being locked to a fixed set of values, share a common value, letting another shared value be eliminated from cells that share a row or column with both groups.",
			"prefix-permutation": "Reading out from an edge clue, the cells up to this one already fix how many buildings are visible so far. If every way of filling them makes the clue's count unreachable, the value is ruled out.",
			"simple-permutation": "Only one row/column permutation matches the clue, fixing some cells.",
			"permutation-enumeration": "Enumerating row/column permutations consistent with a clue rules out candidates that appear in none of them.",
			"dual-clue-permutation": "Combining two opposing clues on the same line rules out permutations and their candidates.",
			"simple-forcing-chain": "Assuming a value in a cell quickly leads to a contradiction, so it can be removed.",
			"full-forcing-chain": "Following a chain of forced consequences from a guess leads to a contradiction."
		},
		cell,
		actions,
		/**
		* Where to look, which stands under the description until the player asks
		* for more. It names no value that the step is about to place or eliminate,
		* but for a fish, which can't be found without one.
		*/
		places: {
			"single-candidate": ({ row, col }) => `Look at ${cell(row, col)}.`,
			"unique-in-line": (reason) => `Look at ${line(reason.line)}.`,
			"set-in-line": (reason) => `Look at ${line(reason.line)}.`,
			"fish-pattern": (reason) => `Look where ${reason.value} can go in ${lines(reason.base_lines)}.`,
			"permutation-elimination": (reason) => `Look at ${line(reason.line)} from its ${side(reason.clue)} clue.`,
			"dual-clue-permutation-elimination": (reason) => `Look at ${line(reason.line)} from both of its clues.`,
			"xy-chain-elimination": (reason) => `Follow the candidates along ${cells(reason.chain, " → ")}.`,
			"als-xz-elimination": (reason) => `Look at the groups {${cells(reason.als_a)}} and {${cells(reason.als_b)}}.`,
			"forcing-chain-elimination": (reason) => `Look at ${cell(...reason.assumed_cell)}.`,
			"initial-clue-constraint": (reason) => `Look at the ${clue(reason.clue)}.`,
			"visibility-forcing": (reason) => `Look at ${line(reason.line)} from its ${side(reason.clue)} clue.`
		},
		/** Why the solver took a step, in plain language. */
		reasons: {
			"single-candidate": ({ row, col }) => `${cell(row, col)} has only one remaining candidate.`,
			"unique-in-line": (reason) => `${reason.value} can only go in one cell of ${line(reason.line)}.`,
			"set-in-line": (reason) => `In ${line(reason.line)}, the values {${reason.values.join(", ")}} are confined to ${cells(reason.cells)}.`,
			"fish-pattern": (reason) => `Fish pattern on value ${reason.value}: candidates in ${lines(reason.base_lines)} are covered by ${lines(reason.cover_lines)}.`,
			"permutation-elimination": (reason) => `Permutation reasoning on ${line(reason.line)} (${clue(reason.clue)}) rules out the eliminated candidates.`,
			"dual-clue-permutation-elimination": (reason) => `Combining ${clue(reason.clue_a)} and ${clue(reason.clue_b)} on ${line(reason.line)} rules out the eliminated candidates.`,
			"xy-chain-elimination": (reason) => `XY-Chain ${cells(reason.chain, " → ")} forces ${reason.eliminated_value} into one of its endpoints, eliminating it from cells seeing both ends.`,
			"als-xz-elimination": (reason) => `ALS-XZ: groups {${cells(reason.als_a)}} and {${cells(reason.als_b)}} link through ${reason.rcc_value}, forcing ${reason.eliminated_value} into one of them — so ${reason.eliminated_value} is removed from cells seeing both.`,
			"forcing-chain-elimination": (reason) => `Assuming ${reason.assumed_value} at ${cell(...reason.assumed_cell)} leads to a contradiction, so it can be eliminated.`,
			"initial-clue-constraint": (reason) => `The ${clue(reason.clue)} forces this elimination from the start.`,
			"visibility-forcing": (reason) => `Visibility analysis on ${line(reason.line)} (${clue(reason.clue)}) forces this constraint.`
		},
		/** Above the candidates that the solver sees in each cell of the step. */
		candidates: "Expected candidates",
		confirmed: (value) => `confirmed = ${value}`,
		noMarks: "(no marks yet)",
		autoFilled: "Memo marks were filled in automatically so the hint could be computed.",
		fixFirst: (mistakes) => `Correct ${mistakes === 1 ? "it" : "them"} to get a hint.`,
		none: "No hint available.",
		failed: (message) => `Hint failed: ${message}`,
		autoFilledWithout: "Memo marks were filled in automatically while requesting the hint."
	},
	form: formMessages,
	/** How to play. The example's texts are about the grid that it shows. */
	rules: {
		goal: "Goal",
		goalText: /* @__PURE__ */ jsxs(Fragment$1, { children: [
			"Fill the grid so that each row and column contains every number from 1 to ",
			/* @__PURE__ */ jsx("em", { children: "n" }),
			" exactly once (where ",
			/* @__PURE__ */ jsx("em", { children: "n" }),
			" is the grid size)."
		] }),
		clues: "Clues",
		cluesText: /* @__PURE__ */ jsxs(Fragment$1, { children: [
			"Each number in the grid represents a building of that height. The clue numbers around the edges tell you how many buildings are",
			" ",
			/* @__PURE__ */ jsx("strong", { children: "visible" }),
			" when looking along that row or column from that direction. A taller building hides all shorter buildings behind it."
		] }),
		example: "Example",
		exampleText: /* @__PURE__ */ jsxs(Fragment$1, { children: [
			"Look at the highlighted row",
			" ",
			/* @__PURE__ */ jsx("strong", {
				className: "font-mono",
				children: "[2, 1, 4, 3]"
			}),
			" from the left (clue = ",
			/* @__PURE__ */ jsx("strong", { children: "2" }),
			"):"
		] }),
		/** What becomes of each building of the row, in order. */
		exampleBuildings: [
			/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("strong", { children: "2" }), " — visible (first building)"] }),
			/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("strong", { children: "1" }), " — hidden behind 2"] }),
			/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("strong", { children: "4" }), " — visible (taller than 2)"] }),
			/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("strong", { children: "3" }), " — hidden behind 4"] })
		],
		exampleResult: "2 buildings are visible, matching the clue.",
		keyboard: "Keyboard",
		keyboardText: "Click the board, or go to it with Tab, and move between the cells with the arrow keys. The number keys enter a number, and Backspace clears the cell. After Space they write memo marks, until you press it again. While no cell is selected, as after Esc, they highlight a number on the board. Ctrl+Z takes a step back."
	}
};
// players/skyscrapers/messages/context.ts
/** The texts of the components in `<Player>`, which sets its `messages`. */
var MessagesContext = createContext(defaultMessages);
/** Every text the player shows, as the host wants it. */
function useMessages() {
	return useContext(MessagesContext);
}
// players/skyscrapers/utils/validation.ts
function validateBoard(n, board) {
	const errors = /* @__PURE__ */ new Set();
	for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
		const v = board[r][c].value;
		if (v !== null && (v < 1 || v > n)) errors.add(`${r},${c}`);
	}
	for (let r = 0; r < n; r++) {
		const seen = /* @__PURE__ */ new Map();
		for (let c = 0; c < n; c++) {
			const v = board[r][c].value;
			if (v !== null) {
				if (!seen.has(v)) seen.set(v, []);
				seen.get(v).push(c);
			}
		}
		for (const cols of seen.values()) if (cols.length > 1) for (const c of cols) errors.add(`${r},${c}`);
	}
	for (let c = 0; c < n; c++) {
		const seen = /* @__PURE__ */ new Map();
		for (let r = 0; r < n; r++) {
			const v = board[r][c].value;
			if (v !== null) {
				if (!seen.has(v)) seen.set(v, []);
				seen.get(v).push(r);
			}
		}
		for (const rows of seen.values()) if (rows.length > 1) for (const r of rows) errors.add(`${r},${c}`);
	}
	return errors;
}
// players/skyscrapers/utils/board.ts
function computeRowColValues(board) {
	const n = board.length;
	const rowVals = Array.from({ length: n }, () => /* @__PURE__ */ new Set());
	const colVals = Array.from({ length: n }, () => /* @__PURE__ */ new Set());
	for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
		const v = board[r][c].value;
		if (v !== null) {
			rowVals[r].add(v);
			colVals[c].add(v);
		}
	}
	return {
		rowVals,
		colVals
	};
}
/**
* Returns a new board where every empty, non-given cell with no pencil marks
* has its candidate set populated to all values not present in the cell's row
* or column. Cells that already have any candidates are left untouched.
*
* If nothing changes, the original `board` reference is returned. Otherwise a
* fresh outer array is returned, but unchanged cells are reused by reference
* (structural sharing) — callers should treat the board as immutable and
* never mutate cells in place.
*/
function withAllCandidatesFilled(board) {
	const n = board.length;
	const { rowVals, colVals } = computeRowColValues(board);
	let changed = false;
	const next = board.map((row, r) => row.map((cell, c) => {
		if (cell.given) return cell;
		if (cell.value !== null) return cell;
		if (cell.candidates.size > 0) return cell;
		const candidates = /* @__PURE__ */ new Set();
		for (let v = 1; v <= n; v++) if (!rowVals[r].has(v) && !colVals[c].has(v)) candidates.add(v);
		if (candidates.size === 0) return cell;
		changed = true;
		return {
			...cell,
			candidates
		};
	}));
	return changed ? next : board;
}
/**
* Whether two boards of the same puzzle hold the same values and pencil
* marks, whether or not they are the same objects.
*/
function boardsEqual(a, b) {
	if (a === b) return true;
	return a.length === b.length && a.every((row, r) => row.length === b[r].length && row.every((cell, c) => {
		const other = b[r][c];
		return cell.value === other.value && cell.candidates.size === other.candidates.size && [...cell.candidates].every((v) => other.candidates.has(v));
	}));
}
function blockedValuesAt(board, row, col) {
	const n = board.length;
	const blocked = /* @__PURE__ */ new Set();
	for (let i = 0; i < n; i++) {
		const rv = board[row][i].value;
		if (rv !== null) blocked.add(rv);
		const cv = board[i][col].value;
		if (cv !== null) blocked.add(cv);
	}
	return blocked;
}
// players/skyscrapers/state/reducer.ts
function deepCopyBoard(board) {
	return board.map((row) => row.map((cell) => ({
		...cell,
		candidates: new Set(cell.candidates)
	})));
}
function snapshotOf({ board, errors, completed }) {
	return {
		board,
		errors,
		completed
	};
}
/** What a step that changes the board leaves to undo and to redo. */
function recorded(state) {
	return {
		history: [...state.history, snapshotOf(state)].slice(-100),
		undone: []
	};
}
function createInitialState(puzzle, solution) {
	return {
		puzzle,
		solution,
		board: puzzle.board.map((row) => row.map((cell) => ({
			...cell,
			candidates: /* @__PURE__ */ new Set()
		}))),
		selectedCell: null,
		errors: /* @__PURE__ */ new Set(),
		completed: false,
		inputMode: "answer",
		history: [],
		undone: []
	};
}
function checkCompleted(board, solution) {
	return board.every((row, r) => row.every((cell, c) => cell.value === solution[r][c]));
}
function gameReducer(state, action) {
	const { puzzle } = state;
	const n = puzzle.n;
	switch (action.type) {
		case "SELECT_CELL": {
			const { row, col } = action;
			return {
				...state,
				selectedCell: [row, col]
			};
		}
		case "DESELECT": return {
			...state,
			selectedCell: null
		};
		case "SET_VALUE": {
			if (state.selectedCell === null) return state;
			const [r, c] = state.selectedCell;
			if (state.board[r][c].given) return state;
			const newBoard = deepCopyBoard(state.board);
			newBoard[r][c] = {
				value: action.value,
				given: false,
				candidates: /* @__PURE__ */ new Set()
			};
			const errors = validateBoard(n, newBoard);
			return {
				...state,
				board: newBoard,
				errors,
				completed: checkCompleted(newBoard, state.solution),
				...recorded(state)
			};
		}
		case "CLEAR_CELL": {
			if (state.selectedCell === null) return state;
			const [r, c] = state.selectedCell;
			if (state.board[r][c].given) return state;
			const newBoard = deepCopyBoard(state.board);
			newBoard[r][c] = {
				value: null,
				given: false,
				candidates: /* @__PURE__ */ new Set()
			};
			const errors = validateBoard(n, newBoard);
			return {
				...state,
				board: newBoard,
				errors,
				completed: false,
				...recorded(state)
			};
		}
		case "TOGGLE_CANDIDATE": {
			if (state.selectedCell === null) return state;
			const [r, c] = state.selectedCell;
			const cell = state.board[r][c];
			if (cell.given || cell.value !== null) return state;
			const newBoard = deepCopyBoard(state.board);
			const candidates = newBoard[r][c].candidates;
			if (candidates.has(action.value)) candidates.delete(action.value);
			else candidates.add(action.value);
			return {
				...state,
				board: newBoard,
				...recorded(state)
			};
		}
		case "CLEAR_CANDIDATES": {
			if (state.selectedCell === null) return state;
			const [r, c] = state.selectedCell;
			if (state.board[r][c].given) return state;
			if (state.board[r][c].candidates.size === 0) return state;
			const newBoard = deepCopyBoard(state.board);
			newBoard[r][c].candidates = /* @__PURE__ */ new Set();
			return {
				...state,
				board: newBoard,
				...recorded(state)
			};
		}
		case "SET_INPUT_MODE": return {
			...state,
			inputMode: action.mode
		};
		case "RESET": return createInitialState(puzzle, state.solution);
		case "CHECK": {
			const errors = /* @__PURE__ */ new Set();
			for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
				const v = state.board[r][c].value;
				if (v !== null && v !== state.solution[r][c]) errors.add(`${r},${c}`);
			}
			return {
				...state,
				errors,
				completed: checkCompleted(state.board, state.solution)
			};
		}
		case "UNDO": {
			const before = state.history.at(-1);
			if (before === void 0) return state;
			return {
				...state,
				...before,
				history: state.history.slice(0, -1),
				undone: [...state.undone, snapshotOf(state)]
			};
		}
		case "REDO": {
			const after = state.undone.at(-1);
			if (after === void 0) return state;
			return {
				...state,
				...after,
				history: [...state.history, snapshotOf(state)],
				undone: state.undone.slice(0, -1)
			};
		}
		case "APPLY_HINT": {
			const newBoard = deepCopyBoard(state.board);
			if (action.sync) for (const [r, c] of action.sync.cells) {
				const cell = newBoard[r][c];
				if (cell.given || cell.value !== null) continue;
				cell.candidates = new Set(action.sync.candidates[r][c]);
			}
			for (const a of action.actions) {
				if (newBoard[a.row][a.col].given) continue;
				if (a.kind === "place") newBoard[a.row][a.col] = {
					value: a.value,
					given: false,
					candidates: /* @__PURE__ */ new Set()
				};
				else {
					if (newBoard[a.row][a.col].value !== null) continue;
					newBoard[a.row][a.col].candidates.delete(a.value);
				}
			}
			const errors = validateBoard(n, newBoard);
			return {
				...state,
				board: newBoard,
				errors,
				completed: checkCompleted(newBoard, state.solution),
				...recorded(state)
			};
		}
		case "FILL_ALL_CANDIDATES": {
			const newBoard = withAllCandidatesFilled(state.board);
			if (newBoard === state.board) return state;
			return {
				...state,
				board: newBoard,
				...recorded(state)
			};
		}
		default: return state;
	}
}
// players/skyscrapers/utils/hint.ts
/** The place where a hint says to look, which gives nothing away of what follows. */
function hintPlace(hint) {
	const { reason } = hint.step;
	return {
		cells: placeCells(reason),
		lines: reason.kind === "fish-pattern" ? reason.base_lines : relevantLines(hint),
		clues: relevantClues(hint)
	};
}
/** All that a hint is about, once it has said it. */
function hintWhole(hint) {
	return {
		cells: relevantCells(hint),
		lines: relevantLines(hint),
		clues: relevantClues(hint)
	};
}
/** The cells where the reasoning begins, for one that is not about a whole line. */
function placeCells(reason) {
	switch (reason.kind) {
		case "single-candidate": return [[reason.row, reason.col]];
		case "xy-chain-elimination": return reason.chain;
		case "als-xz-elimination": return [...reason.als_a, ...reason.als_b];
		case "forcing-chain-elimination": return [reason.assumed_cell];
		default: return [];
	}
}
/** Cells that the hint reasoning touches, gathered from actions + reason. */
function relevantCells(hint) {
	const { actions, reason } = hint.step;
	const cells = [...actions.map(({ row, col }) => [row, col]), ...reason.kind === "set-in-line" ? reason.cells : placeCells(reason)];
	return [...new Map(cells.map((cell) => [cell.join(), cell])).values()];
}
/** Lines (rows/cols) the hint references. */
function relevantLines(hint) {
	const reason = hint.step.reason;
	switch (reason.kind) {
		case "unique-in-line":
		case "set-in-line":
		case "permutation-elimination":
		case "dual-clue-permutation-elimination":
		case "visibility-forcing": return [reason.line];
		case "fish-pattern": return [...reason.base_lines, ...reason.cover_lines];
		case "initial-clue-constraint": return [lineOf(reason.clue)];
		default: return [];
	}
}
/** The row or column that a clue is about. */
function lineOf(clue) {
	if ("top" in clue) return { col: clue.top };
	if ("bottom" in clue) return { col: clue.bottom };
	if ("left" in clue) return { row: clue.left };
	return { row: clue.right };
}
/** Clue positions the hint references. */
function relevantClues(hint) {
	const reason = hint.step.reason;
	switch (reason.kind) {
		case "permutation-elimination":
		case "visibility-forcing":
		case "initial-clue-constraint": return [reason.clue];
		case "dual-clue-permutation-elimination": return [reason.clue_a, reason.clue_b];
		default: return [];
	}
}
/** Compute the per-cell candidate diff for cells the hint touches. */
function candidateDiffs(hint, board) {
	return relevantCells(hint).map(([r, c]) => {
		const expected = hint.candidates[r][c];
		const cell = board[r][c];
		const userSet = cell.candidates;
		const expectedSet = new Set(expected);
		return {
			row: r,
			col: c,
			expected,
			extra: [...userSet].filter((v) => !expectedSet.has(v)).sort(),
			missing: expected.filter((v) => !userSet.has(v)),
			userEmpty: userSet.size === 0 && cell.value === null,
			confirmed: cell.value !== null
		};
	});
}
// players/skyscrapers/utils/clues.ts
/**
* How many buildings are visible looking along `heights` from its first
* entry: each one taller than every building before it.
*/
function countVisible(heights) {
	let tallest = 0;
	let count = 0;
	for (const height of heights) if (height > tallest) {
		tallest = height;
		count++;
	}
	return count;
}
/**
* Every clue of a solved grid: how many buildings are visible looking into
* each column from the top and from the bottom, and into each row from the
* left and from the right. Counted as `Clues::from_solution` in
* skyscrapers-core counts them.
*/
function cluesFromSolution(solution) {
	const rows = solution;
	const cols = rows.map((_, c) => rows.map((row) => row[c]));
	const reversed = (line) => [...line].reverse();
	return {
		top: cols.map((col) => countVisible(col)),
		bottom: cols.map((col) => countVisible(reversed(col))),
		left: rows.map((row) => countVisible(row)),
		right: rows.map((row) => countVisible(reversed(row)))
	};
}
/**
* Which clues a board breaks. A clue is compared once its row or column holds
* every number. One that is full but holds a number twice breaks the other
* rule, and `validateBoard` marks it for that.
*/
function brokenClues({ clues }, board) {
	const rows = board.map((row) => row.map((cell) => cell.value ?? 0));
	const cols = rows.map((_, c) => rows.map((row) => row[c]));
	const visible = cluesFromSolution(rows);
	const broken = (side, lines) => lines.map((line, i) => clues[side][i] !== null && clues[side][i] !== visible[side][i] && !line.includes(0) && new Set(line).size === line.length);
	return {
		top: broken("top", cols),
		bottom: broken("bottom", cols),
		left: broken("left", rows),
		right: broken("right", rows)
	};
}
// players/skyscrapers/components/ClueCell.tsx
var arrows = {
	top: "↓",
	bottom: "↑",
	left: "→",
	right: "←"
};
function ClueCell({ value, direction, broken, hint, hidden }) {
	if (value === null) return /* @__PURE__ */ jsx("div", { className: "cell-size" });
	const fill = broken ? "bg-error-bg dark:bg-error-bg-dark text-red-700 dark:text-red-300" : hint ? "bg-amber-200 dark:bg-amber-700/50 text-gray-900 dark:text-slate-100" : "";
	const isVertical = direction === "top" || direction === "bottom";
	const arrowEl = /* @__PURE__ */ jsx("span", {
		className: "text-xs opacity-50",
		children: arrows[direction]
	});
	return /* @__PURE__ */ jsxs("div", {
		"aria-hidden": hidden || void 0,
		className: `cell-size flex items-center justify-center gap-0.5 text-gray-500 dark:text-slate-400 font-medium ${isVertical ? "flex-col" : ""}`,
		children: [
			(direction === "bottom" || direction === "right") && arrowEl,
			/* @__PURE__ */ jsx("span", {
				className: `text-xl -mx-1 px-1 rounded-md ${fill}`,
				children: value
			}),
			(direction === "top" || direction === "left") && arrowEl
		]
	});
}
// players/skyscrapers/utils/highlight.ts
/**
* How the highlighted digit looks wherever it appears: as a cell's value, as
* one of its memo digits, and on the Highlight control.
*/
var HIGHLIGHT_FILL = "bg-highlight dark:bg-highlight-dark";
var HIGHLIGHT_INK = "text-white dark:text-slate-950";
// players/skyscrapers/components/BoardCell.tsx
var PLAIN_FILL = "bg-board-bg dark:bg-board-bg-dark";
function CandidatesGrid({ candidates, blocked, n, ink }) {
	if (candidates.size === 0) return null;
	const cols = n <= 6 ? n : Math.ceil(n / 2);
	return /* @__PURE__ */ jsx("div", {
		className: "grid items-center justify-items-center leading-none",
		style: {
			gridTemplateColumns: `repeat(${cols}, 1fr)`,
			gridTemplateRows: n > 6 ? "repeat(2, 1fr)" : "1fr"
		},
		children: Array.from({ length: (n > 6 ? 2 : 1) * cols }, (_, i) => {
			const num = i + 1;
			const present = num <= n && candidates.has(num);
			const cls = present && (blocked?.has(num) ?? false) ? "text-candidate text-gray-300/50 line-through dark:text-slate-700/60" : `text-candidate ${ink}`;
			return /* @__PURE__ */ jsx("span", {
				className: cls,
				children: present ? num : ""
			}, i);
		})
	});
}
function BoardCell({ value, given, candidates, blocked, selected, sameValue, sameCandidate, hasError, completed, celebrate, hintTarget = false, hintLine = false, row, col, n, onClick, onFocus, tabStop = false, label }) {
	const base = "cell-size flex items-center justify-center border border-board-border dark:border-board-border-dark transition-colors duration-100 text-xl touch-manipulation";
	const fill = completed ? celebrate ? given ? "cell-rainbow [--rainbow-ink:var(--color-gray-800)]" : "cell-rainbow [--rainbow-ink:var(--color-blue-800)]" : "bg-completed-bg dark:bg-completed-bg-dark" : hasError ? "bg-error-bg dark:bg-error-bg-dark" : hintTarget ? "bg-amber-200 dark:bg-amber-700/50" : hintLine ? "bg-hint-line-bg dark:bg-hint-line-bg-dark" : sameValue ? HIGHLIGHT_FILL : sameCandidate ? "bg-highlight-bg dark:bg-highlight-bg-dark" : given ? "bg-given-bg dark:bg-given-bg-dark" : PLAIN_FILL;
	const ring = completed ? "" : selected ? "inset-ring-2 inset-ring-selected-ring dark:inset-ring-selected-ring-dark ring-3 ring-board-bg dark:ring-board-bg-dark ring-inset sm:inset-ring-3 sm:ring-5 z-10" : hintTarget ? "ring-2 ring-amber-500 ring-inset z-10" : "";
	const focus = completed ? "outline-none" : "focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-dashed focus-visible:outline-selected-ring dark:focus-visible:outline-selected-ring-dark in-data-quiet:outline-none!";
	const font = given ? "font-bold" : "font-normal";
	const ink = fill === "bg-highlight dark:bg-highlight-dark" ? HIGHLIGHT_INK : given ? "text-gray-800 dark:text-slate-100" : "text-blue-600 dark:text-blue-400";
	const memoInk = fill === PLAIN_FILL ? "text-gray-500 dark:text-slate-400" : "text-gray-600 dark:text-slate-300/80";
	const style = completed && celebrate ? { "--rainbow-delay": `${(row + col) * .15}s` } : void 0;
	return /* @__PURE__ */ jsx("div", {
		role: label === void 0 ? void 0 : "gridcell",
		"aria-label": label,
		tabIndex: label === void 0 ? void 0 : tabStop ? 0 : -1,
		className: `${base} ${fill} ${ring} ${focus} ${font} ${ink} ${onClick ? "cursor-pointer" : ""}`,
		style,
		onClick,
		onMouseDown: onClick && ((e) => e.preventDefault()),
		onFocus,
		children: value != null ? value : /* @__PURE__ */ jsx(CandidatesGrid, {
			candidates,
			blocked,
			n,
			ink: memoInk
		})
	});
}
// players/skyscrapers/components/PuzzleGrid.tsx
var NO_ERRORS = /* @__PURE__ */ new Set();
/** The name of a line or a clue in a set, such as "row 2" or "left 2". */
function nameOf(place) {
	return Object.entries(place)[0].join(" ");
}
/**
* The board with its clues. `<Player>` plays on it, and a host can show a
* board on its own, such as each step of a replay.
*/
function PuzzleGrid({ puzzle, board, selectedCell = null, highlightValue = null, errors = NO_ERRORS, completed = false, celebrate = true, hint = null, onCellClick, onCellFocus, lastCell = [0, 0], describedBy }) {
	const t = useMessages();
	const playable = onCellClick !== void 0;
	const [tabRow, tabCol] = selectedCell ?? lastCell;
	const hintCells = new Set(hint?.cells.map(([r, c]) => `${r},${c}`));
	const hintLines = new Set(hint?.lines.map(nameOf));
	const hintClues = new Set(hint?.clues.map(nameOf));
	const { n, clues } = puzzle;
	const { rowVals, colVals } = computeRowColValues(board);
	const broken = brokenClues(puzzle, board);
	const cluesOf = (r, c) => [
		"top",
		"bottom",
		"left",
		"right"
	].flatMap((side) => {
		const at = side === "top" || side === "bottom" ? c : r;
		const value = clues[side][at];
		return value === null ? [] : [{
			side,
			value,
			broken: broken[side][at]
		}];
	});
	const rows = [];
	for (let gridRow = 0; gridRow < n + 2; gridRow++) {
		const cells = [];
		for (let gridCol = 0; gridCol < n + 2; gridCol++) {
			const key = `${gridRow}-${gridCol}`;
			if ((gridRow === 0 || gridRow === n + 1) && (gridCol === 0 || gridCol === n + 1)) {
				cells.push(/* @__PURE__ */ jsx("div", { className: "cell-size" }, key));
				continue;
			}
			if (gridRow === 0 && gridCol >= 1 && gridCol <= n) {
				cells.push(/* @__PURE__ */ jsx(ClueCell, {
					value: clues.top[gridCol - 1],
					direction: "top",
					broken: broken.top[gridCol - 1],
					hint: hintClues.has(`top ${gridCol - 1}`),
					hidden: playable
				}, key));
				continue;
			}
			if (gridRow === n + 1 && gridCol >= 1 && gridCol <= n) {
				cells.push(/* @__PURE__ */ jsx(ClueCell, {
					value: clues.bottom[gridCol - 1],
					direction: "bottom",
					broken: broken.bottom[gridCol - 1],
					hint: hintClues.has(`bottom ${gridCol - 1}`),
					hidden: playable
				}, key));
				continue;
			}
			if (gridCol === 0 && gridRow >= 1 && gridRow <= n) {
				cells.push(/* @__PURE__ */ jsx(ClueCell, {
					value: clues.left[gridRow - 1],
					direction: "left",
					broken: broken.left[gridRow - 1],
					hint: hintClues.has(`left ${gridRow - 1}`),
					hidden: playable
				}, key));
				continue;
			}
			if (gridCol === n + 1 && gridRow >= 1 && gridRow <= n) {
				cells.push(/* @__PURE__ */ jsx(ClueCell, {
					value: clues.right[gridRow - 1],
					direction: "right",
					broken: broken.right[gridRow - 1],
					hint: hintClues.has(`right ${gridRow - 1}`),
					hidden: playable
				}, key));
				continue;
			}
			const r = gridRow - 1;
			const c = gridCol - 1;
			const cell = board[r][c];
			const isSelected = selectedCell !== null && selectedCell[0] === r && selectedCell[1] === c;
			const isSameValue = highlightValue !== null && cell.value !== null && cell.value === highlightValue;
			const isSameCandidate = highlightValue !== null && cell.value === null && cell.candidates.has(highlightValue) && !rowVals[r].has(highlightValue) && !colVals[c].has(highlightValue);
			const inHintCell = hintCells.has(`${r},${c}`);
			const inHintLine = hintLines.has(`row ${r}`) || hintLines.has(`col ${c}`);
			let blocked;
			if (cell.value === null && !cell.given && cell.candidates.size > 0) {
				blocked = /* @__PURE__ */ new Set();
				for (const v of rowVals[r]) blocked.add(v);
				for (const v of colVals[c]) blocked.add(v);
			}
			cells.push(/* @__PURE__ */ jsx(BoardCell, {
				value: cell.value,
				given: cell.given,
				candidates: cell.candidates,
				blocked,
				selected: isSelected,
				sameValue: isSameValue,
				sameCandidate: isSameCandidate,
				hasError: errors.has(`${r},${c}`),
				completed,
				celebrate,
				hintTarget: inHintCell,
				hintLine: inHintLine && !inHintCell,
				row: r,
				col: c,
				n,
				onClick: onCellClick && (() => onCellClick(r, c)),
				onFocus: onCellFocus && (() => onCellFocus(r, c)),
				tabStop: r === tabRow && c === tabCol,
				label: playable ? t.board.cell({
					row: r,
					col: c,
					value: cell.value,
					memo: [...cell.candidates].filter((v) => !blocked?.has(v)).sort((a, b) => a - b),
					given: cell.given,
					wrong: errors.has(`${r},${c}`),
					clues: cluesOf(r, c)
				}) : void 0
			}, key));
		}
		rows.push(/* @__PURE__ */ jsx("div", {
			role: playable && gridRow >= 1 && gridRow <= n ? "row" : void 0,
			className: "contents",
			children: cells
		}, gridRow));
	}
	return /* @__PURE__ */ jsx("div", {
		role: playable ? "grid" : void 0,
		"aria-label": playable ? t.board.label(n) : void 0,
		"aria-describedby": playable ? describedBy : void 0,
		className: "grid gap-0 w-fit mx-auto select-none",
		style: {
			gridTemplateColumns: `auto repeat(${n}, 1fr) auto`,
			"--grid-cols": n + 2
		},
		children: rows
	});
}
// players/skyscrapers/components/NumberPad.tsx
function RemainingBars({ remaining }) {
	if (remaining <= 0) return null;
	return /* @__PURE__ */ jsx("div", {
		className: "flex flex-col items-center gap-0.5 mb-1.5",
		children: Array.from({ length: remaining }, (_, i) => /* @__PURE__ */ jsx("div", { className: "w-4 h-0.5 bg-blue-400 dark:bg-blue-500 rounded-full" }, i))
	});
}
/**
* Tap-handler bundle that fires `action` on the actual touch/pen hit for
* touch/pen input, while leaving mouse and programmatic activations on the
* standard `click` path.
*
* Background: on iOS Safari, two rapid taps on adjacent buttons can route the
* second `click` to the previously-tapped button (gesture / focus heuristics
* inside WebKit), so a player tapping `4` then `5` sees `4` toggled twice and
* `5` ignored. Firing on `pointerdown` for touch/pen sidesteps that quirk —
* the OS hit-test at finger-down time picks the right button.
*
* Mouse input is intentionally excluded from the pointerdown path so the
* desktop convention of "activate on click, cancel by dragging off" still
* works; mouse activations flow through `onClick` normally.
*
* Activation paths covered:
*   - Touch / pen tap → `onPointerDown` (preventDefault suppresses the
*     synthesized click).
*   - Mouse click    → `onClick`.
*   - Programmatic `.click()` / assistive tech → `onClick` fallback.
*
* The keys of the player do what the pad does, so Tab leads past its buttons.
*
* A touch or pen tap sets `suppressClickUntil` so the native click that follows
* it doesn't double-fire the action. The flag lives at module scope (not
* per-render closure) because React re-renders between event handlers and a
* fresh closure would lose it.
*/
var suppressClickUntil = 0;
function tapProps(action, disabled) {
	if (disabled) return {};
	return {
		tabIndex: -1,
		onPointerDown: (e) => {
			if (e.button !== 0) return;
			if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
			e.preventDefault();
			suppressClickUntil = Date.now() + 500;
			action();
		},
		onClick: () => {
			if (Date.now() <= suppressClickUntil) {
				suppressClickUntil = 0;
				return;
			}
			action();
		}
	};
}
function EraserIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 2,
		strokeLinecap: "round",
		strokeLinejoin: "round",
		className: "w-5 h-5",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ jsx("path", { d: "M20 20H7L3 16c-.8-.8-.8-2 0-2.8L14.6 1.6c.8-.8 2-.8 2.8 0L21 5.2c.8.8.8 2 0 2.8L12 17" }), /* @__PURE__ */ jsx("path", { d: "M6 11l4 4" })]
	});
}
function NumberPad({ n, board, currentValue, currentCandidates, answerDisabled, memoDisabled, keysWriteMemo, onAnswer, onClearAnswer, onToggleCandidate, onClearCandidates }) {
	const t = useMessages();
	const placedCounts = /* @__PURE__ */ new Map();
	for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
		const v = board[r][c].value;
		if (v !== null) placedCounts.set(v, (placedCounts.get(v) ?? 0) + 1);
	}
	const isLarge = n >= 7;
	const sizeClass = n >= 8 ? "w-8 h-8 sm:w-12 sm:h-12" : n === 7 ? "w-9 h-9 sm:w-12 sm:h-12" : "w-10 h-10 sm:w-12 sm:h-12";
	const digitTextClass = n >= 8 ? "text-base sm:text-lg" : "text-lg";
	const clearTextClass = n >= 8 ? "text-lg sm:text-xl" : "text-xl";
	const rowGapClass = isLarge ? "gap-1 sm:gap-2" : "gap-1.5 sm:gap-2";
	const btnBase = `${sizeClass} border rounded-md transition-colors duration-100 touch-manipulation select-none`;
	const btnDefault = "border-gray-400 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 cursor-pointer";
	const btnActiveAnswer = "border-blue-500 dark:border-blue-400 bg-blue-100 dark:bg-blue-900/50 hover:bg-blue-200 dark:hover:bg-blue-900/70 cursor-pointer";
	const btnActiveCandidate = "border-teal-500 dark:border-teal-400 bg-teal-100 dark:bg-teal-900/50 hover:bg-teal-200 dark:hover:bg-teal-900/70 cursor-pointer";
	const btnDisabled = "border-gray-300 dark:border-slate-700 bg-gray-100 dark:bg-slate-900 text-gray-300 dark:text-slate-600 cursor-not-allowed";
	const answerButtons = [];
	for (let i = 1; i <= n; i++) {
		const remaining = n - (placedCounts.get(i) ?? 0);
		const stateClass = answerDisabled ? btnDisabled : !answerDisabled && currentValue === i ? btnActiveAnswer : btnDefault;
		answerButtons.push(/* @__PURE__ */ jsxs("div", {
			className: "flex flex-col items-center",
			children: [/* @__PURE__ */ jsx(RemainingBars, { remaining }), /* @__PURE__ */ jsx("button", {
				className: `${btnBase} ${digitTextClass} font-bold ${stateClass}`,
				disabled: answerDisabled,
				...tapProps(() => onAnswer(i), answerDisabled),
				children: i
			})]
		}, i));
	}
	answerButtons.push(/* @__PURE__ */ jsx("div", {
		className: "flex flex-col justify-end",
		children: /* @__PURE__ */ jsx("button", {
			className: `${btnBase} ${clearTextClass} ${answerDisabled ? btnDisabled : `${btnDefault} text-red-600 dark:text-red-400`}`,
			disabled: answerDisabled,
			...tapProps(onClearAnswer, answerDisabled),
			children: "×"
		})
	}, "clear"));
	const memoButtons = [];
	for (let i = 1; i <= n; i++) {
		const isActive = !memoDisabled && (currentCandidates?.has(i) ?? false);
		memoButtons.push(/* @__PURE__ */ jsx("button", {
			className: `${btnBase} ${digitTextClass} font-light ${memoDisabled ? btnDisabled : isActive ? btnActiveCandidate : `${btnDefault} text-gray-500 dark:text-slate-400`}`,
			disabled: memoDisabled,
			...tapProps(() => onToggleCandidate(i), memoDisabled),
			children: i
		}, i));
	}
	memoButtons.push(/* @__PURE__ */ jsx("button", {
		className: `${btnBase} flex items-center justify-center ${memoDisabled ? `${btnDisabled}` : `${btnDefault} text-red-600 dark:text-red-400`}`,
		disabled: memoDisabled,
		"aria-label": t.controls.clearMemo,
		...tapProps(onClearCandidates, memoDisabled),
		children: /* @__PURE__ */ jsx(EraserIcon, {})
	}, "clear"));
	return /* @__PURE__ */ jsxs("div", {
		className: "flex flex-col items-center gap-1.5 mt-8 mb-3",
		children: [/* @__PURE__ */ jsx("div", {
			className: `flex ${rowGapClass} items-end justify-center flex-wrap max-w-[90vw] ${keysWriteMemo ? "opacity-40" : ""}`,
			children: answerButtons
		}), /* @__PURE__ */ jsx("div", {
			className: `flex ${rowGapClass} justify-center flex-wrap max-w-[90vw]`,
			children: memoButtons
		})]
	});
}
// players/skyscrapers/components/HighlightSelector.tsx
function ClearIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 2,
		strokeLinecap: "round",
		strokeLinejoin: "round",
		className: "w-4 h-4",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ jsx("path", { d: "M18 6 6 18" }), /* @__PURE__ */ jsx("path", { d: "m6 6 12 12" })]
	});
}
var pillBase = "flex items-center justify-center gap-1.5 w-full px-3 py-1.5 text-sm border rounded-md transition-colors duration-100 touch-manipulation select-none cursor-pointer";
var pillDefault = "border-gray-400 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-600 dark:text-slate-300";
var pillActive = "border-highlight dark:border-highlight-dark bg-highlight-bg dark:bg-highlight-bg-dark";
var chipBase = "w-9 h-9 border rounded-md text-base font-medium transition-colors duration-100 touch-manipulation select-none cursor-pointer";
var chipDefault = "border-gray-400 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200";
var chipActive = `border-highlight dark:border-highlight-dark ${HIGHLIGHT_FILL} ${HIGHLIGHT_INK}`;
/**
* The button that opens the highlight picker. Shows "Highlight" when nothing is
* highlighted and the active number, filled as on the board, otherwise.
*
* Highlighting is decoupled from cell selection and value entry: the number
* pad's answer row is value-entry only, so highlighting a digit board-wide —
* including digits not yet placed anywhere — goes through this picker (or the
* keyboard digit shortcut when no cell is selected). Open state and dismissal
* live in SkyscrapersTools so the panel can expand full-width in the controls
* flow (see HighlightPanel) rather than overlaying the controls below.
*/
function HighlightPill({ active, value, open, onToggle }) {
	const t = useMessages();
	return /* @__PURE__ */ jsx(PressButton, {
		className: `${pillBase} ${active ? pillActive : pillDefault}`,
		onPress: onToggle,
		"aria-expanded": open,
		"aria-label": value !== null ? t.controls.highlighting(value) : t.controls.highlightNumber,
		children: active ? /* @__PURE__ */ jsx("span", {
			className: `rounded-[3px] px-1.5 font-semibold tabular-nums ${HIGHLIGHT_FILL} ${HIGHLIGHT_INK}`,
			children: value
		}) : /* @__PURE__ */ jsx("span", { children: t.controls.highlight })
	});
}
/**
* The 1..n chips (plus clear) for picking the highlighted number. Rendered
* in-flow by SkyscrapersTools, under Fill memo and Highlight, so it pushes the
* controls below down instead of overlapping them. Re-selecting the active
* number clears it.
*/
function HighlightPanel({ n, value, onSelect, onClear }) {
	const t = useMessages();
	const active = value !== null;
	return /* @__PURE__ */ jsxs("div", {
		role: "group",
		"aria-label": t.controls.highlightNumber,
		className: "flex flex-wrap justify-center gap-1.5 rounded-md border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 p-2",
		children: [Array.from({ length: n }, (_, i) => {
			const v = i + 1;
			const isActive = v === value;
			return /* @__PURE__ */ jsx("button", {
				type: "button",
				className: `${chipBase} ${isActive ? chipActive : chipDefault}`,
				onClick: () => onSelect(v),
				"aria-pressed": isActive,
				children: v
			}, v);
		}), /* @__PURE__ */ jsx("button", {
			type: "button",
			className: `${chipBase} flex items-center justify-center ${active ? `${chipDefault} text-red-600 dark:text-red-400` : "border-gray-300 dark:border-slate-700 text-gray-300 dark:text-slate-600 cursor-not-allowed"}`,
			onClick: onClear,
			disabled: !active,
			"aria-label": t.controls.clearHighlight,
			children: /* @__PURE__ */ jsx(ClearIcon, {})
		})]
	});
}
// players/skyscrapers/components/SkyscrapersTools.tsx
/**
* The tools that belong to Skyscrapers' number entry, under the number pad:
* Fill memo, which writes every possible candidate into the empty cells, and
* Highlight, which marks one digit across the board. Unlike the controls in
* `Controls`, they only make sense for a puzzle filled with numbers.
*/
function SkyscrapersTools({ n, highlightValue, onHighlightChange, onFillCandidates }) {
	const t = useMessages();
	const [highlightOpen, setHighlightOpen] = useState(false);
	const pillRef = useRef(null);
	const panelRef = useRef(null);
	useEffect(() => {
		if (!highlightOpen) return;
		const onClick = (e) => {
			const t = e.target;
			if (!pillRef.current?.contains(t) && !panelRef.current?.contains(t)) setHighlightOpen(false);
		};
		document.addEventListener("click", onClick);
		return () => document.removeEventListener("click", onClick);
	}, [highlightOpen]);
	const close = () => {
		pillRef.current?.querySelector("button")?.focus({ preventScroll: true });
		setHighlightOpen(false);
	};
	const handleSelect = (v) => {
		onHighlightChange(v === highlightValue ? null : v);
		close();
	};
	const handleClear = () => {
		onHighlightChange(null);
		close();
	};
	const handleKeyDown = (e) => {
		if (!highlightOpen) return;
		e.stopPropagation();
		if (e.key !== "Escape") return;
		e.preventDefault();
		close();
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "flex flex-col gap-2 w-full max-w-md",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "grid grid-cols-2 gap-2",
			children: [/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "px-3 py-1.5 text-sm border border-gray-400 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 cursor-pointer hover:bg-gray-200 dark:hover:bg-slate-700 touch-manipulation select-none",
				onClick: onFillCandidates,
				children: t.controls.fillMemo
			}), /* @__PURE__ */ jsx("div", {
				className: "flex",
				ref: pillRef,
				onKeyDown: handleKeyDown,
				children: /* @__PURE__ */ jsx(HighlightPill, {
					active: highlightValue !== null,
					value: highlightValue,
					open: highlightOpen,
					onToggle: () => setHighlightOpen((o) => !o)
				})
			})]
		}), highlightOpen && /* @__PURE__ */ jsx("div", {
			ref: panelRef,
			onKeyDown: handleKeyDown,
			children: /* @__PURE__ */ jsx(HighlightPanel, {
				n,
				value: highlightValue,
				onSelect: handleSelect,
				onClear: handleClear
			})
		})]
	});
}
// players/skyscrapers/components/HintText.tsx
/** What one of the sets of texts says of a reason. */
function tell(texts, reason) {
	return (0, texts[reason.kind])?.(reason);
}
/** The first part of a hint: what its technique goes by, and where to look. */
function HintPlace({ hint: { step }, filledMemo }) {
	const t = useMessages();
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("p", { children: t.hint.descriptions[step.technique] }),
		/* @__PURE__ */ jsx("p", { children: tell(t.hint.places, step.reason) }),
		filledMemo && /* @__PURE__ */ jsx("p", {
			className: "text-xs text-gray-600 dark:text-slate-400",
			children: t.hint.autoFilled
		})
	] });
}
/** Its second part: why, and what follows for the cells. */
function HintStep({ hint, board }) {
	const t = useMessages();
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("p", { children: tell(t.hint.reasons, hint.step.reason) }),
		/* @__PURE__ */ jsx("p", {
			className: "font-bold",
			children: t.hint.actions(hint.step.actions)
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "text-xs text-gray-600 dark:text-slate-400",
			children: [/* @__PURE__ */ jsx("p", { children: t.hint.candidates }), candidateDiffs(hint, board).map((diff) => {
				const { value } = board[diff.row][diff.col];
				return /* @__PURE__ */ jsxs("div", {
					className: "mt-1 flex items-center gap-2",
					children: [/* @__PURE__ */ jsx("span", {
						className: "w-12 text-gray-900 dark:text-slate-100",
						children: t.hint.cell(diff.row, diff.col)
					}), value !== null ? t.hint.confirmed(value) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(CandidateChips, {
						diff,
						n: board.length
					}), diff.userEmpty && t.hint.noMarks] })]
				}, `${diff.row},${diff.col}`);
			})]
		})
	] });
}
function CandidateChips({ diff, n }) {
	const expectedSet = new Set(diff.expected);
	const userSet = /* @__PURE__ */ new Set([...diff.extra, ...diff.expected.filter((v) => !diff.missing.includes(v))]);
	const all = [];
	for (let v = 1; v <= n; v++) all.push(v);
	return /* @__PURE__ */ jsx("div", {
		className: "flex flex-wrap gap-1",
		children: all.map((v) => {
			const inExpected = expectedSet.has(v);
			const inUser = userSet.has(v);
			let cls = "inline-flex items-center justify-center w-6 h-6 text-xs rounded border ";
			if (inExpected && inUser) cls += "bg-green-100 text-green-800 border-green-400 dark:bg-green-900/40 dark:text-green-200 dark:border-green-700";
			else if (inUser && !inExpected) cls += "bg-red-100 text-red-800 border-red-400 dark:bg-red-900/40 dark:text-red-200 dark:border-red-700";
			else if (inExpected && !inUser) cls += "bg-transparent text-gray-400 border-dashed border-gray-400 dark:text-slate-500 dark:border-slate-500";
			else return null;
			return /* @__PURE__ */ jsx("span", {
				className: cls,
				children: v
			}, v);
		})
	});
}
// players/skyscrapers/components/Player.tsx
var DOUBLE_TAP_MS = 350;
/** The rows and columns that each arrow key moves by. */
var ARROWS = {
	ArrowUp: [-1, 0],
	ArrowDown: [1, 0],
	ArrowLeft: [0, -1],
	ArrowRight: [0, 1]
};
/**
* The play surface for one puzzle.
*
* The session below reads `puzzle` and `solution` once, when it mounts, so it
* is remounted whenever they change to another puzzle; otherwise its board,
* history and completion would still belong to the previous one. The key is
* built from the puzzle's content rather than its object identity, so a host
* that rebuilds an equal puzzle on every render keeps the player's progress.
*/
function Player({ messages = defaultMessages, ...props }) {
	return /* @__PURE__ */ jsx(MessagesContext, {
		value: messages,
		children: /* @__PURE__ */ jsx(PuzzleSession, { ...props }, puzzleKey(props.puzzle, props.solution))
	});
}
function puzzleKey({ board, clues }, solution) {
	return JSON.stringify([
		board.map((row) => row.map((cell) => cell.given ? cell.value : null)),
		[
			clues.top,
			clues.bottom,
			clues.left,
			clues.right
		],
		solution
	]);
}
/**
* Calls one of the host's callbacks. An error it throws is reported, as an
* uncaught one would be, instead of being thrown into the player, where it
* would leave the input or the hint request that called it half done.
*/
function callHost(callback, ...args) {
	try {
		callback?.(...args);
	} catch (error) {
		if (typeof reportError === "function") reportError(error);
		else console.error(error);
	}
}
function PuzzleSession({ puzzle, solution, engine, difficulty, assist = "hint", celebrate = true, onNewPuzzle, onNextPuzzle, nextPuzzlePending = false, onShowHowToPlay, onComplete, onAction, onHintRequest }) {
	const t = useMessages();
	const [state, reducerDispatch] = useReducer(gameReducer, {
		puzzle,
		solution
	}, ({ puzzle, solution }) => createInitialState(puzzle, solution));
	const liveRef = useRef(false);
	useLayoutEffect(() => {
		liveRef.current = true;
		return () => {
			liveRef.current = false;
		};
	}, []);
	const onActionRef = useRef(onAction);
	const onHintRequestRef = useRef(onHintRequest);
	useEffect(() => {
		onActionRef.current = onAction;
		onHintRequestRef.current = onHintRequest;
	}, [onAction, onHintRequest]);
	const [checksUsed, setChecksUsed] = useState(0);
	const [hintsUsed, setHintsUsed] = useState(0);
	const rawDispatch = useCallback((action) => {
		if (action.type === "CHECK") setChecksUsed((count) => count + 1);
		reducerDispatch(action);
		callHost(onActionRef.current, action);
	}, []);
	const allowCheck = assist !== "none";
	const allowHint = assist === "hint";
	const [checkedBy, setCheckedBy] = useState(null);
	const [hint, setHint] = useState(null);
	const [noHint, setNoHint] = useState(null);
	const answerRef = useRef(null);
	useEffect(() => {
		if (checksUsed > 0) show(answerRef.current);
	}, [checksUsed]);
	useEffect(() => {
		if (noHint) show(answerRef.current);
	}, [noHint]);
	const [askedBoard, setAskedBoard] = useState(null);
	const [filterValue, setFilterValue] = useState(null);
	const [modeSwitched, setModeSwitched] = useState(false);
	const [asking, setAsking] = useState(null);
	const lastTapRef = useRef(null);
	const rootRef = useRef(null);
	const keysHelpId = useId();
	const hintRequestRef = useRef(0);
	const boardEditsRef = useRef(0);
	const boardRef = useRef(state.board);
	useLayoutEffect(() => {
		boardRef.current = state.board;
	}, [state.board]);
	const selectionChangedRef = useRef(false);
	const allowHintRef = useRef(allowHint);
	useLayoutEffect(() => {
		allowHintRef.current = allowHint;
	}, [allowHint]);
	const hintPending = askedBoard !== null && boardsEqual(askedBoard, state.board);
	const onCompleteRef = useRef(onComplete);
	const reportedRef = useRef(false);
	useEffect(() => {
		onCompleteRef.current = onComplete;
	}, [onComplete]);
	useEffect(() => {
		if (!state.completed) reportedRef.current = false;
		else if (!reportedRef.current) {
			reportedRef.current = true;
			onCompleteRef.current?.();
		}
	}, [state.completed]);
	const dispatch = useCallback((action) => {
		switch (action.type) {
			case "SET_VALUE":
			case "CLEAR_CELL":
			case "TOGGLE_CANDIDATE":
			case "CLEAR_CANDIDATES":
			case "RESET":
			case "APPLY_HINT":
			case "FILL_ALL_CANDIDATES":
			case "UNDO":
			case "REDO":
				boardEditsRef.current++;
				setCheckedBy(null);
				setHint(null);
				setNoHint(null);
				break;
			case "SELECT_CELL":
			case "DESELECT": selectionChangedRef.current = true;
		}
		rawDispatch(action);
	}, [rawDispatch]);
	const handleHint = useCallback(async () => {
		setHintsUsed((count) => count + 1);
		callHost(onHintRequestRef.current);
		const request = ++hintRequestRef.current;
		const errors = /* @__PURE__ */ new Set();
		const n = puzzle.n;
		for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
			const v = state.board[r][c].value;
			if (v !== null && !state.board[r][c].given && v !== solution[r][c]) errors.add(`${r},${c}`);
		}
		if (errors.size > 0) {
			setAskedBoard(null);
			rawDispatch({ type: "CHECK" });
			setCheckedBy("hint");
			setNoHint(null);
			return;
		}
		setCheckedBy(null);
		setNoHint(null);
		const filledBoard = withAllCandidatesFilled(state.board);
		const filledMemo = filledBoard !== state.board;
		if (filledMemo) rawDispatch({ type: "FILL_ALL_CANDIDATES" });
		const boardEdits = boardEditsRef.current;
		selectionChangedRef.current = false;
		setAskedBoard(filledBoard);
		let result = null;
		let failure = null;
		try {
			result = await engine.requestHint(puzzle, filledBoard);
		} catch (e) {
			failure = e instanceof Error ? e.message : String(e);
		} finally {
			if (hintRequestRef.current === request) setAskedBoard(null);
		}
		if (hintRequestRef.current !== request) return;
		if (!liveRef.current) return;
		if (!allowHintRef.current) return;
		if (boardEditsRef.current !== boardEdits && !boardsEqual(boardRef.current, filledBoard)) return;
		if (result === null) {
			setNoHint({
				failure,
				filledMemo
			});
			return;
		}
		setHint({
			result,
			part: 0,
			filledMemo
		});
		if (!selectionChangedRef.current) rawDispatch({ type: "DESELECT" });
	}, [
		engine,
		puzzle,
		solution,
		state.board,
		rawDispatch
	]);
	const shownHint = allowHint ? hint : null;
	const shownNoHint = allowHint ? noHint : null;
	const isSelected = (row, col) => state.selectedCell?.[0] === row && state.selectedCell[1] === col;
	const [lastCell, setLastCell] = useState([0, 0]);
	if (state.selectedCell !== null && state.selectedCell !== lastCell) setLastCell(state.selectedCell);
	const cellElements = () => Array.from(rootRef.current?.querySelectorAll("[role=gridcell]") ?? []);
	const givingFocusRef = useRef(false);
	const giveFocus = (element, options) => {
		if (element === null || focusedNear(element) === element) return;
		givingFocusRef.current = true;
		element.focus(options);
		givingFocusRef.current = false;
	};
	const focusCell = (row, col, options) => giveFocus(cellElements()[row * puzzle.n + col], options);
	const focusBoard = () => {
		if (state.selectedCell === null) giveFocus(rootRef.current);
		else focusCell(...state.selectedCell, { preventScroll: true });
	};
	/** Does what a button of the number pad is for. */
	const onPad = (action) => {
		dispatch(action);
		focusBoard();
	};
	const focusMarkedRef = useRef(true);
	/** What the keys do while the player has the focus, or something in it. */
	const handleKeyDown = (event) => {
		if (event.defaultPrevented) return;
		const { key } = event;
		const target = event.target;
		const dialog = target.closest("dialog");
		if (dialog !== null && rootRef.current?.contains(dialog)) return;
		if (event.ctrlKey || event.metaKey || event.altKey) {
			const letter = event.altKey ? "" : key.toLowerCase();
			const undo = letter === "z" && !event.shiftKey;
			const redo = event.shiftKey ? letter === "z" : letter === "y" && event.ctrlKey;
			if (undo && state.history.length > 0 || redo && state.undone.length > 0) {
				event.preventDefault();
				dispatch({ type: undo ? "UNDO" : "REDO" });
			}
			return;
		}
		const arrow = ARROWS[key];
		if (arrow) {
			event.preventDefault();
			const { n } = puzzle;
			const focused = cellElements().findIndex((cell) => cell === target);
			const from = state.selectedCell ?? (focused >= 0 ? [Math.floor(focused / n), focused % n] : null);
			const [row, col] = from ? from.map((at, i) => Math.min(Math.max(at + arrow[i], 0), n - 1)) : lastCell;
			if (!isSelected(row, col)) dispatch({
				type: "SELECT_CELL",
				row,
				col
			});
			focusCell(row, col);
			return;
		}
		if (key === " ") {
			if (target.closest("button") !== null && (focusMarkedRef.current || target.closest("[data-slot=hint]") !== null)) return;
			event.preventDefault();
			if (event.repeat) return;
			dispatch({
				type: "SET_INPUT_MODE",
				mode: state.inputMode === "answer" ? "candidate" : "answer"
			});
			setModeSwitched(true);
			focusBoard();
			return;
		}
		if (key === "Escape") {
			if (shownHint) setHint(null);
			else if (state.selectedCell !== null) dispatch({ type: "DESELECT" });
			else if (filterValue !== null) setFilterValue(null);
			else return;
			event.preventDefault();
			return;
		}
		const clears = key === "0" || key === "Backspace" || key === "Delete";
		const digit = Number(key);
		if (!clears && !(digit >= 1 && digit <= puzzle.n)) return;
		event.preventDefault();
		if (event.repeat) return;
		if (state.selectedCell === null) {
			if (!clears) setFilterValue((prev) => prev === digit ? null : digit);
			return;
		}
		const [row, col] = state.selectedCell;
		const memo = state.inputMode === "candidate";
		if (!clears) dispatch({
			type: memo ? "TOGGLE_CANDIDATE" : "SET_VALUE",
			value: digit
		});
		else if (!state.board[row][col].given) dispatch({ type: memo ? "CLEAR_CANDIDATES" : "CLEAR_CELL" });
		focusBoard();
	};
	const hasEntries = state.board.some((row) => row.some((cell) => !cell.given && (cell.value !== null || cell.candidates.size > 0)));
	const applyHint = (hint) => dispatch({
		type: "APPLY_HINT",
		actions: hint.step.actions,
		sync: {
			cells: relevantCells(hint),
			candidates: hint.candidates
		}
	});
	const selectedCell = state.selectedCell !== null ? state.board[state.selectedCell[0]][state.selectedCell[1]] : null;
	return /* @__PURE__ */ jsxs("div", {
		ref: rootRef,
		role: "group",
		"aria-label": t.title,
		tabIndex: -1,
		"data-takes-keys": "",
		className: "flex flex-col items-center p-5 outline-none sm:p-8",
		onPointerDownCapture: ({ currentTarget }) => currentTarget.setAttribute("data-quiet", ""),
		onKeyDownCapture: ({ currentTarget }) => currentTarget.removeAttribute("data-quiet"),
		onKeyDown: handleKeyDown,
		onFocus: (e) => {
			focusMarkedRef.current = e.target.matches(":focus-visible");
		},
		onClick: (e) => {
			if (e.target === e.currentTarget && state.selectedCell !== null) dispatch({ type: "DESELECT" });
		},
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "mb-5 w-full",
				children: /* @__PURE__ */ jsx(Header, {
					messages: t,
					title: t.title,
					difficulty: difficulty ? t.difficulties[difficulty] : void 0,
					onShowHowToPlay,
					onNewPuzzle: onNewPuzzle && (() => {
						if (hasEntries && !state.completed) setAsking("leave");
						else onNewPuzzle();
					})
				})
			}),
			/* @__PURE__ */ jsx(PuzzleGrid, {
				puzzle,
				board: state.board,
				selectedCell: state.selectedCell,
				highlightValue: filterValue,
				errors: state.errors,
				completed: state.completed,
				celebrate,
				hint: shownHint && (shownHint.part === 0 ? hintPlace : hintWhole)(shownHint.result),
				lastCell,
				onCellFocus: (row, col) => {
					if (!givingFocusRef.current && !isSelected(row, col)) dispatch({
						type: "SELECT_CELL",
						row,
						col
					});
				},
				describedBy: keysHelpId,
				onCellClick: (row, col) => {
					const cell = state.board[row][col];
					const now = Date.now();
					const prev = lastTapRef.current;
					if (prev !== null && prev.r === row && prev.c === col && now - prev.t <= DOUBLE_TAP_MS && !cell.given && cell.value === null && cell.candidates.size > 0) {
						const blocked = blockedValuesAt(state.board, row, col);
						const effective = [];
						for (const v of cell.candidates) if (!blocked.has(v)) effective.push(v);
						if (effective.length === 1) {
							const only = effective[0];
							if (!isSelected(row, col)) dispatch({
								type: "SELECT_CELL",
								row,
								col
							});
							dispatch({
								type: "SET_VALUE",
								value: only
							});
							focusCell(row, col, { preventScroll: true });
							lastTapRef.current = null;
							return;
						}
					}
					lastTapRef.current = {
						r: row,
						c: col,
						t: now
					};
					if (isSelected(row, col)) {
						dispatch({ type: "DESELECT" });
						giveFocus(rootRef.current, { preventScroll: true });
					} else {
						dispatch({
							type: "SELECT_CELL",
							row,
							col
						});
						focusCell(row, col, { preventScroll: true });
					}
				}
			}),
			/* @__PURE__ */ jsx("p", {
				id: keysHelpId,
				hidden: true,
				children: t.rules.keyboardText
			}),
			allowHint && /* @__PURE__ */ jsx(HintPanel, {
				messages: t.controls,
				hint: shownHint && {
					name: t.hint.techniques[shownHint.result.step.technique],
					part: shownHint.part,
					parts: 2,
					text: shownHint.part === 0 ? /* @__PURE__ */ jsx(HintPlace, {
						hint: shownHint.result,
						filledMemo: shownHint.filledMemo
					}) : /* @__PURE__ */ jsx(HintStep, {
						hint: shownHint.result,
						board: state.board
					}),
					action: {
						label: t.controls.hintApply,
						onPress: () => applyHint(shownHint.result)
					}
				},
				onPart: (part) => setHint((open) => open && {
					...open,
					part
				}),
				onClose: () => setHint(null),
				player: rootRef
			}),
			/* @__PURE__ */ jsx(NumberPad, {
				n: puzzle.n,
				board: state.board,
				keysWriteMemo: state.inputMode === "candidate",
				currentValue: selectedCell?.value ?? null,
				currentCandidates: selectedCell?.candidates ?? null,
				answerDisabled: selectedCell === null || selectedCell.given,
				memoDisabled: selectedCell === null || selectedCell.given || selectedCell.value !== null,
				onAnswer: (value) => onPad({
					type: "SET_VALUE",
					value
				}),
				onClearAnswer: () => onPad({ type: "CLEAR_CELL" }),
				onToggleCandidate: (value) => onPad({
					type: "TOGGLE_CANDIDATE",
					value
				}),
				onClearCandidates: () => onPad({ type: "CLEAR_CANDIDATES" })
			}),
			/* @__PURE__ */ jsx(SkyscrapersTools, {
				n: puzzle.n,
				highlightValue: filterValue,
				onHighlightChange: setFilterValue,
				onFillCandidates: () => dispatch({ type: "FILL_ALL_CANDIDATES" })
			}),
			/* @__PURE__ */ jsx("hr", { className: "my-4 w-full max-w-md border-gray-200 dark:border-slate-700" }),
			/* @__PURE__ */ jsx(Controls, {
				messages: t.controls,
				canUndo: state.history.length > 0,
				onUndo: () => dispatch({ type: "UNDO" }),
				canReset: hasEntries,
				onReset: () => setAsking("reset"),
				check: allowCheck && {
					onPress: () => {
						dispatch({ type: "CHECK" });
						setCheckedBy("check");
					},
					used: checksUsed,
					disabled: state.completed
				},
				hint: allowHint && {
					onPress: handleHint,
					used: hintsUsed,
					disabled: state.completed || shownHint !== null,
					busy: hintPending
				}
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mt-2 flex min-h-5 w-full max-w-md items-center justify-center gap-4",
				children: [/* @__PURE__ */ jsxs("p", {
					ref: answerRef,
					role: "status",
					className: "scroll-mb-2 text-center text-sm",
					children: [
						checkedBy && /* @__PURE__ */ jsx(CheckResult, {
							messages: t.controls,
							mistakes: state.errors.size,
							more: checkedBy === "hint" ? t.hint.fixFirst(state.errors.size) : void 0
						}, checksUsed),
						shownNoHint && /* @__PURE__ */ jsxs(Fragment$1, { children: [shownNoHint.failure === null ? t.hint.none : t.hint.failed(shownNoHint.failure), shownNoHint.filledMemo && t.controls.sentenceGap + t.hint.autoFilledWithout] }),
						state.completed && /* @__PURE__ */ jsx(Solved, { messages: t.controls }),
						modeSwitched && !checkedBy && !shownNoHint && !state.completed && /* @__PURE__ */ jsx("span", {
							className: state.inputMode === "answer" ? "sr-only" : "",
							children: t.controls.numberKeys(state.inputMode === "candidate")
						})
					]
				}), state.completed && onNextPuzzle && /* @__PURE__ */ jsx(NextPuzzleButton, {
					label: nextPuzzlePending ? t.form.generating : t.controls.nextPuzzle,
					onPress: onNextPuzzle,
					busy: nextPuzzlePending
				})]
			}),
			asking === "reset" && /* @__PURE__ */ jsx(ConfirmDialog, {
				title: t.resetTitle,
				message: t.resetMessage,
				confirmLabel: t.controls.reset,
				cancelLabel: t.cancel,
				onConfirm: () => {
					setAsking(null);
					dispatch({ type: "RESET" });
				},
				onCancel: () => setAsking(null)
			}),
			asking === "leave" && /* @__PURE__ */ jsx(ConfirmDialog, {
				title: t.leaveTitle,
				message: t.leaveMessage,
				confirmLabel: t.leaveConfirm,
				cancelLabel: t.cancel,
				onConfirm: () => {
					setAsking(null);
					onNewPuzzle?.();
				},
				onCancel: () => setAsking(null)
			})
		]
	});
}
// players/skyscrapers/components/HowToPlayModal.tsx
var EXAMPLE_GRID = [
	[
		4,
		3,
		2,
		1
	],
	[
		2,
		1,
		4,
		3
	],
	[
		1,
		2,
		3,
		4
	],
	[
		3,
		4,
		1,
		2
	]
];
var CLUES = cluesFromSolution(EXAMPLE_GRID);
var HIGHLIGHT_ROW = 1;
function HowToPlayModal({ onClose, messages: t = defaultMessages }) {
	return /* @__PURE__ */ jsxs(HelpDialog, {
		messages: t,
		onClose,
		children: [
			/* @__PURE__ */ jsxs("section", { children: [/* @__PURE__ */ jsx("h3", {
				className: "mb-1 text-base font-semibold",
				children: t.rules.goal
			}), /* @__PURE__ */ jsx("p", { children: t.rules.goalText })] }),
			/* @__PURE__ */ jsxs("section", { children: [/* @__PURE__ */ jsx("h3", {
				className: "mb-1 text-base font-semibold",
				children: t.rules.clues
			}), /* @__PURE__ */ jsx("p", { children: t.rules.cluesText })] }),
			/* @__PURE__ */ jsxs("section", { children: [
				/* @__PURE__ */ jsx("h3", {
					className: "mb-2 text-base font-semibold",
					children: t.rules.example
				}),
				/* @__PURE__ */ jsx("div", {
					className: "mb-3 flex justify-center",
					children: /* @__PURE__ */ jsx(ExampleGrid, {})
				}),
				/* @__PURE__ */ jsx("p", { children: t.rules.exampleText }),
				/* @__PURE__ */ jsx("ul", {
					className: "mt-1 ml-5 list-disc",
					children: t.rules.exampleBuildings.map((text, i) => /* @__PURE__ */ jsx("li", { children: text }, i))
				}),
				/* @__PURE__ */ jsx("p", {
					className: "mt-1",
					children: t.rules.exampleResult
				})
			] }),
			/* @__PURE__ */ jsxs("section", { children: [/* @__PURE__ */ jsx("h3", {
				className: "mb-1 text-base font-semibold",
				children: t.rules.keyboard
			}), /* @__PURE__ */ jsx("p", { children: t.rules.keyboardText })] })
		]
	});
}
function ExampleGrid() {
	const cellSize = "w-9 h-9";
	const clueSize = "w-9 h-9";
	const clueCell = (value) => /* @__PURE__ */ jsx("div", {
		className: `${clueSize} flex items-center justify-center text-xs text-gray-500 dark:text-gray-400 font-medium`,
		children: value ?? ""
	});
	const boardCell = (value, highlight) => /* @__PURE__ */ jsx("div", {
		className: `${cellSize} flex items-center justify-center border border-gray-400 dark:border-slate-500 text-sm font-bold ${highlight ? "bg-blue-100 dark:bg-blue-900/40" : "bg-white dark:bg-slate-700"}`,
		children: value
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "inline-grid gap-0",
		style: { gridTemplateColumns: `repeat(6, auto)` },
		children: [
			/* @__PURE__ */ jsx("div", {}),
			CLUES.top.map((v, i) => /* @__PURE__ */ jsx("div", { children: clueCell(v) }, `t${i}`)),
			/* @__PURE__ */ jsx("div", {}),
			EXAMPLE_GRID.map((row, r) => /* @__PURE__ */ jsxs("div", {
				className: "contents",
				children: [
					clueCell(CLUES.left[r]),
					row.map((v, c) => /* @__PURE__ */ jsx("div", { children: boardCell(v, r === HIGHLIGHT_ROW) }, `c${r}${c}`)),
					clueCell(CLUES.right[r])
				]
			}, `r${r}`)),
			/* @__PURE__ */ jsx("div", {}),
			CLUES.bottom.map((v, i) => /* @__PURE__ */ jsx("div", { children: clueCell(v) }, `b${i}`)),
			/* @__PURE__ */ jsx("div", {})
		]
	});
}
// players/skyscrapers/engine/types.ts
/** The board sizes that `<PuzzleApp>` offers. */
var PUZZLE_SIZES = [
	4,
	5,
	6,
	7,
	8
];
/** The puzzles that its form recommends. It starts with the first one. */
var PRESETS = [
	{
		tier: "beginner",
		size: 4,
		difficulty: "easy"
	},
	{
		tier: "intermediate",
		size: 5,
		difficulty: "hard"
	},
	{
		tier: "advanced",
		size: 6,
		difficulty: "expert"
	}
];
// players/skyscrapers/components/PuzzleApp.tsx
/** Why no puzzle came, in words. */
function problemText({ request, error }, t) {
	const { difficulty, seed } = request;
	const message = error instanceof Error ? error.message : String(error);
	return difficulty && message.includes("failed to generate puzzle at target") ? t.form.notFound(t.difficulties[difficulty], seed?.toString() ?? null) : t.form.failed;
}
/**
* The full single-puzzle app: generation form, `<Player>`, and the How to play
* modal.
*
* What the host does with a puzzle, such as keeping it in the URL, stays there
* via plain callbacks. A host with nothing to keep in sync can leave every
* callback out.
*/
function PuzzleApp({ engine, initialRequest, onGenerated, onCleared, celebrate, onComplete, messages: t = defaultMessages }) {
	const [size, setSize] = useState(PUZZLE_SIZES.find((n) => n === initialRequest?.n) ?? PRESETS[0].size);
	const [difficulty, setDifficulty] = useState(initialRequest ? initialRequest.difficulty ?? null : PRESETS[0].difficulty);
	const [game, setGame] = useState(null);
	const [showHowToPlay, setShowHowToPlay] = useState(false);
	const appRef = useRef(null);
	const takeFocusAlong = useViewFocus(appRef, game, showHowToPlay);
	/** Gives the screen back to the form, if a puzzle has it. */
	const leave = () => {
		if (!game) return;
		takeFocusAlong();
		setGame(null);
		onCleared?.();
	};
	const generator = useGenerator({
		first: initialRequest && {
			...initialRequest,
			difficulty,
			from: "link"
		},
		generate: async ({ n, seed: asked, difficulty }, signal) => {
			const seed = asked ?? engine.randomSeed();
			return {
				...await engine.generatePuzzle(n, seed, difficulty ?? void 0, { signal }),
				seed: seed.toString(),
				asked: difficulty
			};
		},
		onGenerated: (game, { n, from }) => {
			takeFocusAlong();
			setGame(game);
			if (from !== "link") onGenerated?.(n, game.seed, game.asked);
		},
		onSlow: leave,
		onFailed: leave
	});
	const howToPlay = showHowToPlay && /* @__PURE__ */ jsx(HowToPlayModal, {
		onClose: () => setShowHowToPlay(false),
		messages: t
	});
	if (game) return /* @__PURE__ */ jsxs("div", {
		ref: appRef,
		tabIndex: -1,
		className: "outline-none",
		children: [
			/* @__PURE__ */ jsx(Player, {
				puzzle: game.puzzle,
				solution: game.solution,
				engine,
				difficulty: game.difficulty,
				celebrate,
				messages: t,
				onNewPuzzle: () => {
					generator.stop();
					leave();
				},
				onNextPuzzle: () => generator.start({
					n: game.puzzle.n,
					seed: null,
					difficulty: game.asked,
					from: "next"
				}),
				nextPuzzlePending: generator.request !== null,
				onShowHowToPlay: () => setShowHowToPlay(true),
				onComplete
			}, `${game.puzzle.n}-${game.seed}`),
			/* @__PURE__ */ jsx("div", {
				className: "-mt-2 mb-6",
				children: /* @__PURE__ */ jsx(MadeOf, {
					messages: t,
					choices: [t.form.sizeName(game.puzzle.n)],
					difficulty: game.asked && t.difficulties[game.asked],
					seed: game.seed
				})
			}),
			howToPlay
		]
	});
	return /* @__PURE__ */ jsxs("div", {
		ref: appRef,
		tabIndex: -1,
		className: "px-5 pt-5 pb-10 outline-none sm:pt-8",
		children: [
			/* @__PURE__ */ jsx("h1", {
				className: "mb-4 text-center text-2xl font-bold",
				children: t.title
			}),
			generator.request?.from === "link" ? /* @__PURE__ */ jsx(Notice, {
				button: generator.slow && {
					label: t.cancel,
					onPress: () => {
						generator.stop();
						onCleared?.();
					}
				},
				children: t.form.preparing
			}) : /* @__PURE__ */ jsx(GenerateForm, {
				messages: t,
				generator,
				problem: generator.failed && problemText(generator.failed, t),
				onGenerate: (seed) => generator.start({
					n: size,
					seed,
					difficulty,
					from: "form"
				}),
				onShowHowToPlay: () => setShowHowToPlay(true),
				children: /* @__PURE__ */ jsxs(PresetChoice, {
					messages: t,
					names: t.difficulties,
					presets: PRESETS,
					value: PRESETS.find((preset) => preset.size === size && preset.difficulty === difficulty),
					onChange: (preset) => {
						setSize(preset.size);
						setDifficulty(preset.difficulty);
					},
					picked: [[t.form.sizeName(size)], difficulty && t.difficulties[difficulty]],
					children: [/* @__PURE__ */ jsx(SizeChoice, {
						messages: t,
						sizes: PUZZLE_SIZES,
						value: size,
						onChange: setSize
					}), /* @__PURE__ */ jsx(DifficultyChoice, {
						messages: t,
						names: t.difficulties,
						difficulties: DIFFICULTIES,
						value: difficulty,
						onChange: setDifficulty
					})]
				})
			}),
			howToPlay
		]
	});
}
// players/skyscrapers/engine/puzzle-result.ts
/** Convert a raw Rust-side puzzle result into the player's domain `Puzzle`. */
function convertPuzzleResult(raw) {
	const { puzzle: wp, solution: ws } = raw;
	return {
		puzzle: {
			n: wp.board.n,
			board: wp.board.cells.map((row) => row.map((value) => ({
				value: value ?? null,
				given: value != null,
				candidates: /* @__PURE__ */ new Set()
			}))),
			clues: {
				top: wp.clues.top.map((v) => v ?? null),
				bottom: wp.clues.bottom.map((v) => v ?? null),
				left: wp.clues.left.map((v) => v ?? null),
				right: wp.clues.right.map((v) => v ?? null)
			}
		},
		solution: ws.cells,
		difficulty: raw.difficulty ?? null
	};
}
// players/skyscrapers/engine/wasm.ts
/**
* The engine that runs in the browser, in the WebAssembly
* `skyscrapers-generator`.
*
* `load` resolves to the module once it can be called. It runs before every
* call, so it should load the module only once. The functions may answer with a
* promise, as they do where they call a web worker.
*/
function wasmEngine(load) {
	return {
		async generatePuzzle(n, seed, difficulty, { signal } = {}) {
			const { generate_puzzle } = await load();
			return convertPuzzleResult(await generate_puzzle(n, seed, difficulty, signal));
		},
		async requestHint(puzzle, board) {
			const { next_hint } = await load();
			return await next_hint(rustPuzzle(puzzle), rustBoard(board, (cell) => cell.value), openCandidates(board)) ?? null;
		},
		randomSeed
	};
}
/** The JSON shape of Rust's `Board`, with `value` of each cell. */
function rustBoard(board, value) {
	return {
		n: board.length,
		cells: board.map((row) => row.map(value))
	};
}
/** The JSON shape of Rust's `Puzzle`. */
function rustPuzzle({ n, board, clues }) {
	return {
		board: rustBoard(board, (cell) => cell.given ? cell.value : null),
		clues: {
			n,
			...clues
		}
	};
}
/**
* The memo marks of each cell, for the solver. Values that already stand in
* the same row or column are left out: the player shows those marks grayed
* out, so they count as eliminated, and without them the solver skips the
* trivial steps that would only eliminate them. The marks on the board stay as
* they are.
*/
function openCandidates(board) {
	const { rowVals, colVals } = computeRowColValues(board);
	return board.map((row, r) => row.map((cell, c) => [...cell.candidates].filter((v) => !rowVals[r].has(v) && !colVals[c].has(v)).sort((a, b) => a - b)));
}
// players/skyscrapers/utils/encoding.ts
function decodePuzzle(encoded) {
	if (!/^\d+$/.test(encoded)) throw new Error("Encoded string must contain only digits");
	const n = parseInt(encoded[0], 10);
	if (n < 5 || n > 9) throw new Error(`Invalid board size: ${n}. Must be 5–9`);
	const expectedLength = 1 + 4 * n + n * n;
	if (encoded.length !== expectedLength) throw new Error(`Invalid length: expected ${expectedLength}, got ${encoded.length}`);
	let pos = 1;
	const readClues = () => {
		const clues = [];
		for (let i = 0; i < n; i++) {
			const v = parseInt(encoded[pos++], 10);
			if (v < 0 || v > n) throw new Error(`Invalid clue value: ${v}. Must be 0–${n}`);
			clues.push(v === 0 ? null : v);
		}
		return clues;
	};
	const top = readClues();
	const bottom = readClues();
	const left = readClues();
	const right = readClues();
	const board = [];
	for (let r = 0; r < n; r++) {
		const row = [];
		for (let c = 0; c < n; c++) {
			const v = parseInt(encoded[pos++], 10);
			if (v < 0 || v > n) throw new Error(`Invalid cell value: ${v}. Must be 0–${n}`);
			row.push({
				value: v === 0 ? null : v,
				given: v !== 0,
				candidates: /* @__PURE__ */ new Set()
			});
		}
		board.push(row);
	}
	return {
		n,
		board,
		clues: {
			top,
			bottom,
			left,
			right
		}
	};
}
function encodePuzzle(puzzle) {
	const { n, board, clues } = puzzle;
	let result = String(n);
	const encodeClues = (arr) => {
		for (const v of arr) result += String(v ?? 0);
	};
	encodeClues(clues.top);
	encodeClues(clues.bottom);
	encodeClues(clues.left);
	encodeClues(clues.right);
	for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) result += String(board[r][c].value ?? 0);
	return result;
}
export { DIFFICULTIES, HowToPlayModal, PUZZLE_SIZES, Player, PuzzleApp, PuzzleGrid, computeRowColValues, convertPuzzleResult, createInitialState, decodePuzzle, defaultMessages, encodePuzzle, gameReducer, normalizeDifficultyParam, parseSeed, wasmEngine };
