import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useReducer, useRef, useState } from "react";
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
	difficulties: {
		easy: "Easy",
		medium: "Medium",
		hard: "Hard",
		expert: "Expert",
		master: "Master"
	},
	howToPlay: "How to Play",
	newPuzzle: "New puzzle",
	completed: "Completed!",
	close: "Close",
	cancel: "Cancel",
	/** The controls under the board. */
	controls: {
		clearMemo: "Clear candidates",
		fillMemo: "Fill memo",
		highlight: "Highlight",
		highlightNumber: "Highlight a number",
		highlighting: (value) => `Highlighting ${value}. Change highlight`,
		clearHighlight: "Clear highlight",
		undo: "Undo",
		redo: "Redo",
		reset: "Reset",
		check: "Check",
		hint: "Hint",
		/** How many times Check or Hint was used in this play. */
		used: (times) => `Used ${times} ${times === 1 ? "time" : "times"}`,
		resetTitle: "Reset puzzle?",
		resetMessage: "All entries and memo marks will be cleared. This cannot be undone."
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
		apply: "Apply",
		mistakes: "Fix incorrect entries first.",
		none: "No hint available.",
		failed: (message) => `Hint failed: ${message}`,
		autoFilledWithout: "Memo marks were filled in automatically while requesting the hint."
	},
	/** `<PuzzleApp>`'s form, and the seed below the puzzle it made. */
	generate: {
		heading: "Generate",
		size: "Size:",
		sizeName: (n) => `${n}x${n}`,
		seed: "Seed:",
		randomSeed: "random",
		difficulty: "Difficulty:",
		anyDifficulty: "Any",
		submit: "Generate",
		generating: "Generating...",
		/** With the engine's own message, whatever its language. */
		failed: (message) => message,
		/** `attempts` is null when the engine doesn't say how many it made. */
		notFound: (difficulty, n, attempts) => `Couldn't find a ${difficulty} puzzle for size ${n} in ${attempts === null ? "the configured number of" : attempts} attempts. Try another seed, a different size, or a lower difficulty.`,
		seedOf: (seed) => `Seed: ${seed}`,
		lastSeed: (seed) => `Last seed: ${seed}`
	},
	/** How to Play. The example's texts are about the grid that it shows. */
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
		gotIt: "Got it!"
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
/** Cells that the hint reasoning touches, gathered from actions + reason. */
function relevantCells(hint) {
	const seen = /* @__PURE__ */ new Set();
	const out = [];
	const push = (r, c) => {
		const key = `${r},${c}`;
		if (!seen.has(key)) {
			seen.add(key);
			out.push([r, c]);
		}
	};
	for (const action of hint.step.actions) push(action.row, action.col);
	const reason = hint.step.reason;
	switch (reason.kind) {
		case "single-candidate":
			push(reason.row, reason.col);
			break;
		case "set-in-line":
			reason.cells.forEach(([r, c]) => push(r, c));
			break;
		case "xy-chain-elimination":
			reason.chain.forEach(([r, c]) => push(r, c));
			break;
		case "als-xz-elimination":
			reason.als_a.forEach(([r, c]) => push(r, c));
			reason.als_b.forEach(([r, c]) => push(r, c));
			break;
		case "forcing-chain-elimination": push(reason.assumed_cell[0], reason.assumed_cell[1]);
	}
	return out;
}
/** Lines (rows/cols) the hint references, used for grid highlighting. */
function relevantLines(hint) {
	const reason = hint.step.reason;
	switch (reason.kind) {
		case "unique-in-line":
		case "set-in-line":
		case "permutation-elimination":
		case "dual-clue-permutation-elimination":
		case "visibility-forcing": return [reason.line];
		case "fish-pattern": return [...reason.base_lines, ...reason.cover_lines];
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
// players/skyscrapers/components/ClueCell.tsx
var arrows = {
	top: "↓",
	bottom: "↑",
	left: "→",
	right: "←"
};
function ClueCell({ value, direction }) {
	if (value === null) return /* @__PURE__ */ jsx("div", { className: "cell-size" });
	const isVertical = direction === "top" || direction === "bottom";
	const arrowEl = /* @__PURE__ */ jsx("span", {
		className: "text-xs opacity-50",
		children: arrows[direction]
	});
	return /* @__PURE__ */ jsxs("div", {
		className: `cell-size flex items-center justify-center gap-0.5 text-gray-500 dark:text-slate-400 font-medium ${isVertical ? "flex-col" : ""}`,
		children: [
			(direction === "bottom" || direction === "right") && arrowEl,
			/* @__PURE__ */ jsx("span", {
				className: "text-xl",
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
function BoardCell({ value, given, candidates, blocked, selected, sameValue, sameCandidate, hasError, completed, celebrate, hintTarget = false, hintLine = false, row, col, n, onClick }) {
	const base = "cell-size flex items-center justify-center border border-board-border dark:border-board-border-dark transition-colors duration-100 text-xl touch-manipulation";
	const fill = completed ? celebrate ? given ? "cell-rainbow [--rainbow-ink:var(--color-gray-800)]" : "cell-rainbow [--rainbow-ink:var(--color-blue-800)]" : "bg-completed-bg dark:bg-completed-bg-dark" : hasError ? "bg-error-bg dark:bg-error-bg-dark" : hintTarget ? "bg-amber-200 dark:bg-amber-700/50" : hintLine ? "bg-hint-line-bg dark:bg-hint-line-bg-dark" : sameValue ? HIGHLIGHT_FILL : sameCandidate ? "bg-highlight-bg dark:bg-highlight-bg-dark" : given ? "bg-given-bg dark:bg-given-bg-dark" : PLAIN_FILL;
	const ring = completed ? "" : selected ? "inset-ring-2 inset-ring-selected-ring dark:inset-ring-selected-ring-dark ring-3 ring-board-bg dark:ring-board-bg-dark ring-inset sm:inset-ring-3 sm:ring-5 z-10" : hintTarget ? "ring-2 ring-amber-500 ring-inset z-10" : "";
	const font = given ? "font-bold" : "font-normal";
	const ink = fill === "bg-highlight dark:bg-highlight-dark" ? HIGHLIGHT_INK : given ? "text-gray-800 dark:text-slate-100" : "text-blue-600 dark:text-blue-400";
	const memoInk = fill === PLAIN_FILL ? "text-gray-500 dark:text-slate-400" : "text-gray-600 dark:text-slate-300/80";
	const style = completed && celebrate ? { "--rainbow-delay": `${(row + col) * .15}s` } : void 0;
	return /* @__PURE__ */ jsx("div", {
		className: `${base} ${fill} ${ring} ${font} ${ink} ${onClick ? "cursor-pointer" : ""}`,
		style,
		onClick,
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
/**
* The board with its clues. `<Player>` plays on it, and a host can show a
* board on its own, such as each step of a replay.
*/
function PuzzleGrid({ puzzle, board, selectedCell = null, highlightValue = null, errors = NO_ERRORS, completed = false, celebrate = true, hint = null, onCellClick }) {
	const hintCells = /* @__PURE__ */ new Set();
	const hintRows = /* @__PURE__ */ new Set();
	const hintCols = /* @__PURE__ */ new Set();
	if (hint) {
		relevantCells(hint).forEach(([r, c]) => hintCells.add(`${r},${c}`));
		relevantLines(hint).forEach((line) => {
			if ("row" in line) hintRows.add(line.row);
			else hintCols.add(line.col);
		});
	}
	const { n, clues } = puzzle;
	const { rowVals, colVals } = computeRowColValues(board);
	const cells = [];
	for (let gridRow = 0; gridRow < n + 2; gridRow++) for (let gridCol = 0; gridCol < n + 2; gridCol++) {
		const key = `${gridRow}-${gridCol}`;
		if ((gridRow === 0 || gridRow === n + 1) && (gridCol === 0 || gridCol === n + 1)) {
			cells.push(/* @__PURE__ */ jsx("div", { className: "cell-size" }, key));
			continue;
		}
		if (gridRow === 0 && gridCol >= 1 && gridCol <= n) {
			cells.push(/* @__PURE__ */ jsx(ClueCell, {
				value: clues.top[gridCol - 1],
				direction: "top"
			}, key));
			continue;
		}
		if (gridRow === n + 1 && gridCol >= 1 && gridCol <= n) {
			cells.push(/* @__PURE__ */ jsx(ClueCell, {
				value: clues.bottom[gridCol - 1],
				direction: "bottom"
			}, key));
			continue;
		}
		if (gridCol === 0 && gridRow >= 1 && gridRow <= n) {
			cells.push(/* @__PURE__ */ jsx(ClueCell, {
				value: clues.left[gridRow - 1],
				direction: "left"
			}, key));
			continue;
		}
		if (gridCol === n + 1 && gridRow >= 1 && gridRow <= n) {
			cells.push(/* @__PURE__ */ jsx(ClueCell, {
				value: clues.right[gridRow - 1],
				direction: "right"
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
		const inHintLine = hintRows.has(r) || hintCols.has(c);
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
			onClick: onCellClick && (() => onCellClick(r, c))
		}, key));
	}
	return /* @__PURE__ */ jsx("div", {
		className: "grid gap-0 w-fit mx-auto select-none",
		style: {
			gridTemplateColumns: `auto repeat(${n}, 1fr) auto`,
			"--grid-cols": n + 2
		},
		children: cells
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
* Activation paths covered, matching native button semantics:
*   - Touch / pen tap → `onPointerDown` (preventDefault suppresses the
*     synthesized click).
*   - Mouse click    → `onClick`.
*   - Enter          → `onKeyDown`, with `e.repeat` ignored so holding the
*     key down doesn't re-fire.
*   - Space          → `onKeyUp` (W3C button activation timing).
*   - Programmatic `.click()` / assistive tech → `onClick` fallback.
*
* The handler that actually ran the action sets `suppressClickUntil` so the
* native click that follows touch/pen/key activation doesn't double-fire the
* action. The flag lives at module scope (not per-render closure) because
* React re-renders between event handlers and a fresh closure would lose it.
*/
var suppressClickUntil = 0;
function tapProps(action, disabled) {
	if (disabled) return {};
	const suppressNextClick = () => {
		suppressClickUntil = Date.now() + 500;
	};
	return {
		onPointerDown: (e) => {
			if (e.button !== 0) return;
			if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
			e.preventDefault();
			suppressNextClick();
			action();
		},
		onKeyDown: (e) => {
			if (e.key === "Enter" && !e.repeat) {
				e.preventDefault();
				suppressNextClick();
				action();
			} else if (e.key === " ") e.preventDefault();
		},
		onKeyUp: (e) => {
			if (e.key === " ") {
				e.preventDefault();
				suppressNextClick();
				action();
			}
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
function NumberPad({ n, board, currentValue, currentCandidates, answerDisabled, memoDisabled, onAnswer, onClearAnswer, onToggleCandidate, onClearCandidates }) {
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
			className: `flex ${rowGapClass} items-end justify-center flex-wrap max-w-[90vw]`,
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
	return /* @__PURE__ */ jsx("button", {
		type: "button",
		className: `${pillBase} ${active ? pillActive : pillDefault}`,
		onClick: onToggle,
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
* `CommonControls`, they only make sense for a puzzle filled with numbers.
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
		const onKeyDown = (e) => {
			if (e.key === "Escape") {
				e.stopPropagation();
				setHighlightOpen(false);
				return;
			}
			const a = document.activeElement;
			if (pillRef.current?.contains(a) || panelRef.current?.contains(a)) e.stopPropagation();
		};
		document.addEventListener("click", onClick);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("click", onClick);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [highlightOpen]);
	const handleSelect = (v) => {
		onHighlightChange(v === highlightValue ? null : v);
		setHighlightOpen(false);
	};
	const handleClear = () => {
		onHighlightChange(null);
		setHighlightOpen(false);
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
				children: /* @__PURE__ */ jsx(HighlightPill, {
					active: highlightValue !== null,
					value: highlightValue,
					open: highlightOpen,
					onToggle: () => setHighlightOpen((o) => !o)
				})
			})]
		}), highlightOpen && /* @__PURE__ */ jsx("div", {
			ref: panelRef,
			children: /* @__PURE__ */ jsx(HighlightPanel, {
				n,
				value: highlightValue,
				onSelect: handleSelect,
				onClear: handleClear
			})
		})]
	});
}
// players/skyscrapers/components/CommonControls.tsx
function Icon({ children }) {
	return /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 2,
		strokeLinecap: "round",
		strokeLinejoin: "round",
		className: "w-5 h-5",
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
var buttonBase = "flex flex-col items-center justify-center gap-0.5 h-14 px-1 min-[390px]:px-1.5 sm:px-2 text-xs whitespace-nowrap border rounded-md cursor-pointer touch-manipulation select-none";
var plainButton = `${buttonBase} min-w-14 border-gray-400 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed`;
var assistButton = `${buttonBase} min-w-15 sm:min-w-18 font-semibold border-amber-500 dark:border-amber-600 bg-amber-50 dark:bg-amber-900/30 text-amber-900 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-900/50 aria-busy:opacity-50 aria-busy:cursor-progress`;
/**
* Check or Hint, with how many times it was used in this play.
*
* The count sits beside the button rather than in it, so the button's name
* stays "Check" or "Hint" however often it is pressed; screen readers hear
* the count as its description.
*/
function AssistButton({ label, icon, used, onClick, busy }) {
	const t = useMessages();
	const usedId = useId();
	return /* @__PURE__ */ jsxs("div", {
		className: "relative",
		children: [/* @__PURE__ */ jsxs("button", {
			type: "button",
			className: assistButton,
			onClick,
			"aria-busy": busy,
			"aria-describedby": used > 0 ? usedId : void 0,
			children: [icon, label]
		}), used > 0 && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
			className: "pointer-events-none absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-600 dark:bg-amber-500 px-1 text-[11px] font-bold text-white dark:text-slate-900 tabular-nums",
			"aria-hidden": "true",
			children: used
		}), /* @__PURE__ */ jsx("span", {
			id: usedId,
			className: "sr-only",
			children: t.controls.used(used)
		})] })]
	});
}
/**
* The controls every puzzle has, whatever its rules, in one bar below the
* puzzle's own input: Undo, Redo and Reset on the left, which only change the
* board, and Check and Hint on the right, which tell the player something about
* the solution. A host may count those against a play (`onAction` reports each
* check, `onHintRequest` each hint), so they look different from the rest and
* show how many times they were used. A host can leave out Hint, or both
* (`assist` on `<Player>`).
*
* Nothing here knows Skyscrapers. The tools that belong to its number entry,
* Fill memo and Highlight, sit with the number pad instead (see
* `SkyscrapersTools`), so another puzzle could keep this bar as it is and
* bring its own tools.
*/
function CommonControls({ canUndo, onUndo, canRedo, onRedo, onReset, onCheck, onHint, hintPending, allowCheck, allowHint, checksUsed, hintsUsed }) {
	const t = useMessages();
	return /* @__PURE__ */ jsxs("div", {
		className: "flex w-full max-w-md flex-wrap items-center justify-between gap-2",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "flex gap-1 min-[390px]:gap-1.5 sm:gap-2",
			children: [
				/* @__PURE__ */ jsxs("button", {
					type: "button",
					className: plainButton,
					onClick: onUndo,
					disabled: !canUndo,
					children: [/* @__PURE__ */ jsx(UndoIcon, {}), t.controls.undo]
				}),
				/* @__PURE__ */ jsxs("button", {
					type: "button",
					className: plainButton,
					onClick: onRedo,
					disabled: !canRedo,
					children: [/* @__PURE__ */ jsx(RedoIcon, {}), t.controls.redo]
				}),
				/* @__PURE__ */ jsxs("button", {
					type: "button",
					className: plainButton,
					onClick: onReset,
					children: [/* @__PURE__ */ jsx(ResetIcon, {}), t.controls.reset]
				})
			]
		}), (allowCheck || allowHint) && /* @__PURE__ */ jsxs("div", {
			className: "flex gap-1 min-[390px]:gap-1.5 sm:gap-2",
			children: [allowCheck && /* @__PURE__ */ jsx(AssistButton, {
				label: t.controls.check,
				icon: /* @__PURE__ */ jsx(CheckIcon, {}),
				used: checksUsed,
				onClick: onCheck
			}), allowHint && /* @__PURE__ */ jsx(AssistButton, {
				label: t.controls.hint,
				icon: /* @__PURE__ */ jsx(HintIcon, {}),
				used: hintsUsed,
				onClick: onHint,
				busy: hintPending
			})]
		})]
	});
}
// players/skyscrapers/components/HintPanel.tsx
function problemText$1(problem, t) {
	switch (problem.kind) {
		case "mistakes": return t.hint.mistakes;
		case "none": return t.hint.none;
		case "failed": return t.hint.failed(problem.message);
	}
}
function reasonText(reason, t) {
	return (0, t.hint.reasons[reason.kind])?.(reason);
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
function HintPanel({ hint, error, autoFilledMemo, board, onApply, onClose }) {
	const t = useMessages();
	if (!hint && !error) return null;
	const btnClass = "px-3 py-1 text-sm border border-gray-400 dark:border-slate-600 rounded bg-white dark:bg-slate-800 cursor-pointer hover:bg-gray-200 dark:hover:bg-slate-700";
	const primaryBtn = "px-3 py-1 text-sm border border-blue-500 dark:border-blue-400 rounded bg-blue-500 dark:bg-blue-600 text-white cursor-pointer hover:bg-blue-600 dark:hover:bg-blue-700";
	if (error) return /* @__PURE__ */ jsxs("div", {
		className: "w-full max-w-md mt-3 p-3 border border-amber-400 bg-amber-50 dark:bg-amber-900/30 dark:border-amber-700 rounded",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "flex items-start justify-between gap-3",
			children: [/* @__PURE__ */ jsx("p", {
				className: "text-sm text-amber-800 dark:text-amber-200",
				children: problemText$1(error, t)
			}), /* @__PURE__ */ jsx("button", {
				onClick: onClose,
				className: btnClass,
				"aria-label": t.close,
				children: "✕"
			})]
		}), autoFilledMemo && /* @__PURE__ */ jsx("p", {
			className: "text-xs text-amber-700/90 dark:text-amber-300/80 mt-2",
			children: t.hint.autoFilledWithout
		})]
	});
	if (!hint) return null;
	const n = board.length;
	const diffs = candidateDiffs(hint, board);
	const isActionNoOp = (a) => {
		const cell = board[a.row][a.col];
		if (a.kind === "place") return cell.value === a.value;
		return cell.value !== null;
	};
	const allNoOp = hint.step.actions.every(isActionNoOp);
	return /* @__PURE__ */ jsxs("div", {
		className: "w-full max-w-md mt-3 p-3 border border-amber-400 bg-amber-50 dark:bg-amber-900/30 dark:border-amber-700 rounded text-sm",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "flex items-start justify-between gap-3 mb-2",
				children: [/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("div", {
						className: "font-semibold text-amber-900 dark:text-amber-200",
						children: t.hint.techniques[hint.step.technique]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "text-xs italic text-amber-700/80 dark:text-amber-300/70 mb-1",
						children: t.hint.descriptions[hint.step.technique]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "text-amber-800 dark:text-amber-100",
						children: t.hint.actions(hint.step.actions)
					})
				] }), /* @__PURE__ */ jsx("button", {
					onClick: onClose,
					className: btnClass,
					"aria-label": t.close,
					children: "✕"
				})]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "text-amber-700 dark:text-amber-200/90 mb-3",
				children: reasonText(hint.step.reason, t)
			}),
			autoFilledMemo && /* @__PURE__ */ jsx("p", {
				className: "text-xs text-amber-700/90 dark:text-amber-300/80 mb-3",
				children: t.hint.autoFilled
			}),
			diffs.length > 0 && /* @__PURE__ */ jsxs("div", {
				className: "mb-3",
				children: [/* @__PURE__ */ jsx("div", {
					className: "text-xs uppercase tracking-wide text-amber-700 dark:text-amber-300/80 mb-1",
					children: t.hint.candidates
				}), /* @__PURE__ */ jsx("div", {
					className: "space-y-1",
					children: diffs.map((d) => {
						const { value } = board[d.row][d.col];
						return /* @__PURE__ */ jsxs("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ jsx("span", {
								className: "font-mono text-xs w-12 text-amber-900 dark:text-amber-100",
								children: t.hint.cell(d.row, d.col)
							}), value !== null ? /* @__PURE__ */ jsx("span", {
								className: "text-xs text-amber-700 dark:text-amber-300/80",
								children: t.hint.confirmed(value)
							}) : d.userEmpty ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(CandidateChips, {
								diff: d,
								n
							}), /* @__PURE__ */ jsx("span", {
								className: "text-xs text-amber-700 dark:text-amber-300/80",
								children: t.hint.noMarks
							})] }) : /* @__PURE__ */ jsx(CandidateChips, {
								diff: d,
								n
							})]
						}, `${d.row},${d.col}`);
					})
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "flex gap-2 justify-end",
				children: /* @__PURE__ */ jsx("button", {
					onClick: onApply,
					disabled: allNoOp,
					className: allNoOp ? "px-3 py-1 text-sm border border-gray-300 dark:border-slate-700 rounded bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500 cursor-not-allowed" : primaryBtn,
					children: t.hint.apply
				})
			})
		]
	});
}
// players/skyscrapers/components/ConfirmDialog.tsx
function ConfirmDialog({ title, message, confirmLabel, cancelLabel, destructive = false, onConfirm, onCancel }) {
	const dialogRef = useRef(null);
	const closingByCleanup = useRef(false);
	const pendingAction = useRef(null);
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		dialog.showModal();
		return () => {
			if (!dialog.open) return;
			closingByCleanup.current = true;
			dialog.close();
		};
	}, []);
	const handleClose = () => {
		if (closingByCleanup.current) {
			closingByCleanup.current = false;
			return;
		}
		const action = pendingAction.current;
		pendingAction.current = null;
		if (action === "confirm") onConfirm();
		else onCancel();
	};
	const requestClose = (action) => {
		const dialog = dialogRef.current;
		pendingAction.current = action;
		if (dialog?.open) dialog.close();
	};
	return /* @__PURE__ */ jsx("dialog", {
		ref: dialogRef,
		onClose: handleClose,
		onClick: (e) => {
			if (e.target === e.currentTarget) requestClose("cancel");
		},
		className: "backdrop:bg-black/50 bg-transparent p-4 max-w-sm w-full m-auto",
		children: /* @__PURE__ */ jsxs("div", {
			className: "bg-white dark:bg-slate-800 rounded-lg p-6 text-gray-900 dark:text-gray-100",
			children: [
				/* @__PURE__ */ jsx("h2", {
					className: "text-lg font-semibold mb-2",
					children: title
				}),
				/* @__PURE__ */ jsx("p", {
					className: "text-sm leading-relaxed mb-5",
					children: message
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "flex justify-end gap-2",
					children: [/* @__PURE__ */ jsx("button", {
						onClick: () => requestClose("cancel"),
						className: "px-4 py-2 text-sm font-medium border border-gray-400 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 cursor-pointer hover:bg-gray-200 dark:hover:bg-slate-700",
						autoFocus: destructive,
						children: cancelLabel
					}), /* @__PURE__ */ jsx("button", {
						onClick: () => requestClose("confirm"),
						className: destructive ? "px-4 py-2 text-sm font-medium border border-red-600 dark:border-red-500 rounded-md bg-red-600 dark:bg-red-600 text-white cursor-pointer hover:bg-red-700 dark:hover:bg-red-700" : "px-4 py-2 text-sm font-medium border border-blue-500 dark:border-blue-400 rounded-md bg-blue-500 dark:bg-blue-600 text-white cursor-pointer hover:bg-blue-600 dark:hover:bg-blue-700",
						autoFocus: !destructive,
						children: confirmLabel
					})]
				})
			]
		})
	});
}
// players/skyscrapers/components/Player.tsx
var DOUBLE_TAP_MS = 350;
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
* Whether a key pressed on `target` is meant for something other than the
* board: a text field, select or contenteditable anywhere on the page, or an
* open dialog such as How to Play or the Reset confirmation. The shortcuts
* listen on window, so they hear those keys too, and must leave them alone:
* acting on them would change the board behind the field or dialog, and
* preventing their default would stop Backspace, Space, Tab and the arrows
* from working there.
*
* A dialog the player itself sits in doesn't count, so a host can show the
* whole player in a modal and keep its shortcuts, even when it mounts the
* player in a shadow root inside that modal.
*/
function isForAnotherElement(target, player) {
	if (!(target instanceof Element)) return false;
	if (target.matches("input, textarea, select") || target instanceof HTMLElement && target.isContentEditable) return true;
	const dialog = target.closest("dialog[open]");
	return dialog !== null && !containsAcrossShadowRoots(dialog, player);
}
/**
* Whether `node` is `ancestor` or inside it. Unlike `Node.contains`, this
* also looks through shadow roots, treating a shadow root's host as its
* parent.
*/
function containsAcrossShadowRoots(ancestor, node) {
	let current = node;
	while (current !== null) {
		if (ancestor.contains(current)) return true;
		const root = current.getRootNode();
		current = root instanceof ShadowRoot ? root.host : null;
	}
	return false;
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
function PuzzleSession({ puzzle, solution, engine, difficulty, assist = "hint", celebrate = true, onNewPuzzle, onShowHowToPlay, onComplete, onAction, onHintRequest }) {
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
		if (!liveRef.current) return;
		if (action.type === "CHECK") setChecksUsed((count) => count + 1);
		reducerDispatch(action);
		callHost(onActionRef.current, action);
	}, []);
	const allowCheck = assist !== "none";
	const allowHint = assist === "hint";
	const [hint, setHint] = useState(null);
	const [hintError, setHintError] = useState(null);
	const [hintAutoFilledMemo, setHintAutoFilledMemo] = useState(false);
	const [pendingHint, setPendingHint] = useState(null);
	const [filterValue, setFilterValue] = useState(null);
	const [confirmReset, setConfirmReset] = useState(false);
	const lastTapRef = useRef(null);
	const rootRef = useRef(null);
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
	const hintPending = pendingHint !== null && boardsEqual(pendingHint.board, state.board);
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
				setHint(null);
				setHintError(null);
				setHintAutoFilledMemo(false);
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
			setPendingHint(null);
			rawDispatch({ type: "CHECK" });
			setHint(null);
			setHintError({ kind: "mistakes" });
			setHintAutoFilledMemo(false);
			return;
		}
		setHint(null);
		setHintError(null);
		const filledBoard = withAllCandidatesFilled(state.board);
		const filledNow = filledBoard !== state.board;
		if (filledNow) rawDispatch({ type: "FILL_ALL_CANDIDATES" });
		const autoFilled = filledNow || hintPending && pendingHint?.autoFilled === true;
		const boardEdits = boardEditsRef.current;
		selectionChangedRef.current = false;
		setPendingHint({
			board: filledBoard,
			autoFilled
		});
		let result = null;
		let error = null;
		try {
			result = await engine.requestHint(puzzle, filledBoard);
			if (result === null) error = { kind: "none" };
		} catch (e) {
			error = {
				kind: "failed",
				message: e instanceof Error ? e.message : String(e)
			};
		} finally {
			if (hintRequestRef.current === request) setPendingHint(null);
		}
		if (hintRequestRef.current !== request) return;
		if (!liveRef.current) return;
		if (!allowHintRef.current) return;
		if (boardEditsRef.current !== boardEdits && !boardsEqual(boardRef.current, filledBoard)) return;
		setHint(result);
		setHintError(error);
		setHintAutoFilledMemo(autoFilled);
		if (result !== null && !selectionChangedRef.current) rawDispatch({ type: "DESELECT" });
	}, [
		engine,
		puzzle,
		solution,
		state.board,
		hintPending,
		pendingHint,
		rawDispatch
	]);
	const handleApplyHint = useCallback(() => {
		if (!hint) return;
		dispatch({
			type: "APPLY_HINT",
			actions: hint.step.actions,
			sync: {
				cells: relevantCells(hint),
				candidates: hint.candidates
			}
		});
	}, [hint, dispatch]);
	const handleCloseHint = useCallback(() => {
		setHint(null);
		setHintError(null);
		setHintAutoFilledMemo(false);
	}, []);
	const handleKeyDown = useCallback((e) => {
		if (isForAnotherElement(e.target, rootRef.current)) return;
		const n = puzzle.n;
		const key = e.key;
		const letter = key.toLowerCase();
		if ((e.ctrlKey || e.metaKey) && !e.shiftKey && letter === "z") {
			if (state.history.length === 0) return;
			e.preventDefault();
			dispatch({ type: "UNDO" });
			return;
		}
		if ((e.ctrlKey || e.metaKey) && e.shiftKey && letter === "z" || e.ctrlKey && !e.shiftKey && letter === "y") {
			if (state.undone.length === 0) return;
			e.preventDefault();
			dispatch({ type: "REDO" });
			return;
		}
		if (key === " ") {
			e.preventDefault();
			dispatch({
				type: "SET_INPUT_MODE",
				mode: state.inputMode === "answer" ? "candidate" : "answer"
			});
			return;
		}
		const digit = parseInt(key, 10);
		if (digit >= 1 && digit <= n) {
			if (state.selectedCell === null) setFilterValue((prev) => prev === digit ? null : digit);
			else if (state.inputMode === "candidate") dispatch({
				type: "TOGGLE_CANDIDATE",
				value: digit
			});
			else dispatch({
				type: "SET_VALUE",
				value: digit
			});
			return;
		}
		if (key === "0" || key === "Backspace" || key === "Delete") {
			if (state.selectedCell !== null && !state.board[state.selectedCell[0]][state.selectedCell[1]].given) {
				e.preventDefault();
				if (state.inputMode === "candidate") dispatch({ type: "CLEAR_CANDIDATES" });
				else dispatch({ type: "CLEAR_CELL" });
			}
			return;
		}
		if (key === "Escape") {
			if (state.selectedCell !== null) dispatch({ type: "DESELECT" });
			else setFilterValue(null);
			return;
		}
		if (state.selectedCell !== null) {
			const [r, c] = state.selectedCell;
			let nr = r;
			let nc = c;
			if (key === "ArrowUp") nr = Math.max(0, r - 1);
			else if (key === "ArrowDown") nr = Math.min(n - 1, r + 1);
			else if (key === "ArrowLeft") nc = Math.max(0, c - 1);
			else if (key === "ArrowRight") nc = Math.min(n - 1, c + 1);
			else if (key === "Tab") {
				e.preventDefault();
				for (let i = 1; i < n * n; i++) {
					const idx = (r * n + c + i) % (n * n);
					const tr = Math.floor(idx / n);
					const tc = idx % n;
					if (state.board[tr][tc].value === null && !state.board[tr][tc].given) {
						dispatch({
							type: "SELECT_CELL",
							row: tr,
							col: tc
						});
						return;
					}
				}
				return;
			} else return;
			if (nr !== r || nc !== c) {
				e.preventDefault();
				dispatch({
					type: "SELECT_CELL",
					row: nr,
					col: nc
				});
			}
		}
	}, [
		puzzle.n,
		state.selectedCell,
		state.board,
		state.inputMode,
		state.history.length,
		state.undone.length,
		dispatch
	]);
	useEffect(() => {
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [handleKeyDown]);
	const selectedCell = state.selectedCell !== null ? state.board[state.selectedCell[0]][state.selectedCell[1]] : null;
	const shownHint = allowHint ? hint : null;
	const shownHintError = allowHint ? hintError : null;
	return /* @__PURE__ */ jsxs("div", {
		ref: rootRef,
		className: "flex flex-col items-center p-5 sm:p-8",
		onClick: (e) => {
			if (e.target === e.currentTarget && state.selectedCell !== null) dispatch({ type: "DESELECT" });
		},
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "flex flex-wrap items-center gap-x-2 sm:gap-x-3 gap-y-1 mb-5 w-full max-w-md break-keep",
				children: [
					/* @__PURE__ */ jsx("h1", {
						className: "text-2xl font-bold",
						children: t.title
					}),
					difficulty && /* @__PURE__ */ jsx("span", {
						className: "text-xs px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700",
						children: t.difficulties[difficulty]
					}),
					onShowHowToPlay && /* @__PURE__ */ jsx("button", {
						onClick: onShowHowToPlay,
						className: "w-7 h-7 rounded-full border border-gray-400 dark:border-slate-500 text-sm font-bold text-gray-500 dark:text-gray-400 cursor-pointer hover:bg-gray-200 dark:hover:bg-slate-700",
						"aria-label": t.howToPlay,
						children: "?"
					}),
					onNewPuzzle && /* @__PURE__ */ jsx("div", {
						className: "grow basis-[min-content] text-right",
						children: /* @__PURE__ */ jsx("button", {
							onClick: onNewPuzzle,
							className: "text-sm text-blue-600 dark:text-blue-400 underline cursor-pointer hover:text-blue-800 dark:hover:text-blue-300",
							children: t.newPuzzle
						})
					})
				]
			}),
			state.completed && /* @__PURE__ */ jsx("p", {
				className: `dark:text-green-400 font-bold ${celebrate ? "text-green-600 text-xl mb-3 animate-bounce motion-reduce:animate-none" : "text-green-700 text-base leading-5 -mt-5"}`,
				children: t.completed
			}),
			/* @__PURE__ */ jsx(PuzzleGrid, {
				puzzle,
				board: state.board,
				selectedCell: state.selectedCell,
				highlightValue: filterValue,
				errors: state.errors,
				completed: state.completed,
				celebrate,
				hint: shownHint,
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
							if (state.selectedCell === null || state.selectedCell[0] !== row || state.selectedCell[1] !== col) dispatch({
								type: "SELECT_CELL",
								row,
								col
							});
							dispatch({
								type: "SET_VALUE",
								value: only
							});
							lastTapRef.current = null;
							return;
						}
					}
					lastTapRef.current = {
						r: row,
						c: col,
						t: now
					};
					if (state.selectedCell !== null && state.selectedCell[0] === row && state.selectedCell[1] === col) dispatch({ type: "DESELECT" });
					else dispatch({
						type: "SELECT_CELL",
						row,
						col
					});
				}
			}),
			/* @__PURE__ */ jsx(NumberPad, {
				n: puzzle.n,
				board: state.board,
				currentValue: selectedCell?.value ?? null,
				currentCandidates: selectedCell?.candidates ?? null,
				answerDisabled: selectedCell === null || selectedCell.given,
				memoDisabled: selectedCell === null || selectedCell.given || selectedCell.value !== null,
				onAnswer: (value) => dispatch({
					type: "SET_VALUE",
					value
				}),
				onClearAnswer: () => dispatch({ type: "CLEAR_CELL" }),
				onToggleCandidate: (value) => dispatch({
					type: "TOGGLE_CANDIDATE",
					value
				}),
				onClearCandidates: () => dispatch({ type: "CLEAR_CANDIDATES" })
			}),
			/* @__PURE__ */ jsx(SkyscrapersTools, {
				n: puzzle.n,
				highlightValue: filterValue,
				onHighlightChange: setFilterValue,
				onFillCandidates: () => dispatch({ type: "FILL_ALL_CANDIDATES" })
			}),
			/* @__PURE__ */ jsx("hr", { className: "my-4 w-full max-w-md border-gray-200 dark:border-slate-700" }),
			/* @__PURE__ */ jsx(CommonControls, {
				canUndo: state.history.length > 0,
				onUndo: () => dispatch({ type: "UNDO" }),
				canRedo: state.undone.length > 0,
				onRedo: () => dispatch({ type: "REDO" }),
				onReset: () => setConfirmReset(true),
				onCheck: () => dispatch({ type: "CHECK" }),
				onHint: handleHint,
				hintPending,
				allowCheck,
				allowHint,
				checksUsed,
				hintsUsed
			}),
			/* @__PURE__ */ jsx(HintPanel, {
				hint: shownHint,
				error: shownHintError,
				autoFilledMemo: hintAutoFilledMemo,
				board: state.board,
				onApply: handleApplyHint,
				onClose: handleCloseHint
			}),
			confirmReset && /* @__PURE__ */ jsx(ConfirmDialog, {
				title: t.controls.resetTitle,
				message: t.controls.resetMessage,
				confirmLabel: t.controls.reset,
				cancelLabel: t.cancel,
				destructive: true,
				onConfirm: () => {
					dispatch({ type: "RESET" });
					setConfirmReset(false);
				},
				onCancel: () => setConfirmReset(false)
			})
		]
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
	const dialogRef = useRef(null);
	const closingByCleanup = useRef(false);
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		dialog.showModal();
		return () => {
			if (!dialog.open) return;
			closingByCleanup.current = true;
			dialog.close();
		};
	}, []);
	const handleClose = () => {
		if (closingByCleanup.current) {
			closingByCleanup.current = false;
			return;
		}
		onClose();
	};
	const requestClose = () => {
		const dialog = dialogRef.current;
		if (dialog?.open) dialog.close();
	};
	return /* @__PURE__ */ jsx("dialog", {
		ref: dialogRef,
		onClose: handleClose,
		onClick: (e) => {
			if (e.target === e.currentTarget) requestClose();
		},
		className: "backdrop:bg-black/50 bg-transparent p-4 max-w-md w-full m-auto",
		children: /* @__PURE__ */ jsxs("div", {
			className: "bg-white dark:bg-slate-800 rounded-lg max-h-[85vh] overflow-y-auto p-6 relative text-gray-900 dark:text-gray-100",
			children: [
				/* @__PURE__ */ jsx("button", {
					onClick: requestClose,
					className: "absolute top-3 right-3 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 text-xl leading-none cursor-pointer",
					"aria-label": t.close,
					children: "×"
				}),
				/* @__PURE__ */ jsx("h2", {
					className: "text-xl font-bold mb-4",
					children: t.howToPlay
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "mb-4",
					children: [/* @__PURE__ */ jsx("h3", {
						className: "font-semibold mb-1",
						children: t.rules.goal
					}), /* @__PURE__ */ jsx("p", {
						className: "text-sm leading-relaxed",
						children: t.rules.goalText
					})]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "mb-4",
					children: [/* @__PURE__ */ jsx("h3", {
						className: "font-semibold mb-1",
						children: t.rules.clues
					}), /* @__PURE__ */ jsx("p", {
						className: "text-sm leading-relaxed",
						children: t.rules.cluesText
					})]
				}),
				/* @__PURE__ */ jsxs("section", {
					className: "mb-4",
					children: [
						/* @__PURE__ */ jsx("h3", {
							className: "font-semibold mb-2",
							children: t.rules.example
						}),
						/* @__PURE__ */ jsx("div", {
							className: "flex justify-center mb-3",
							children: /* @__PURE__ */ jsx(ExampleGrid, {})
						}),
						/* @__PURE__ */ jsx("p", {
							className: "text-sm leading-relaxed",
							children: t.rules.exampleText
						}),
						/* @__PURE__ */ jsx("ul", {
							className: "text-sm leading-relaxed list-disc ml-5 mt-1",
							children: t.rules.exampleBuildings.map((text, i) => /* @__PURE__ */ jsx("li", { children: text }, i))
						}),
						/* @__PURE__ */ jsx("p", {
							className: "text-sm mt-1",
							children: t.rules.exampleResult
						})
					]
				}),
				/* @__PURE__ */ jsx("button", {
					onClick: requestClose,
					className: "w-full mt-2 px-4 py-2 text-sm font-medium border border-gray-400 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 cursor-pointer hover:bg-gray-200 dark:hover:bg-slate-700",
					children: t.rules.gotIt
				})
			]
		})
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
/** Supported difficulty levels, matching the Rust `Difficulty` enum. */
var DIFFICULTIES = [
	"easy",
	"medium",
	"hard",
	"expert",
	"master"
];
/**
* Normalize a difficulty value coming from a URL/saved param.
*
* Returns the canonical {@link Difficulty} string, or `undefined` if the
* input is missing or not one of {@link DIFFICULTIES}. Matching is
* case-insensitive.
*/
function normalizeDifficultyParam(raw) {
	if (!raw) return void 0;
	const lower = raw.toLowerCase();
	return DIFFICULTIES.includes(lower) ? lower : void 0;
}
// players/skyscrapers/components/PuzzleApp.tsx
var SIZES = [
	4,
	5,
	6,
	7,
	8
];
function generateProblem(e, n, difficulty) {
	const message = e instanceof Error ? e.message : String(e);
	if (difficulty && message.includes("failed to generate puzzle at target")) return {
		kind: "not-found",
		difficulty,
		n,
		attempts: message.match(/(\d+)\s+attempts?/i)?.[1] ?? null
	};
	return {
		kind: "failed",
		message
	};
}
function problemText(problem, t) {
	return problem.kind === "not-found" ? t.generate.notFound(problem.difficulty, problem.n, problem.attempts) : t.generate.failed(problem.message);
}
/**
* The full single-puzzle app: generation form, `<Player>`, and the How to Play
* modal.
*
* What the host does with a puzzle, such as keeping it in the URL, stays there
* via plain callbacks. A host with nothing to keep in sync can leave every
* callback out.
*/
function PuzzleApp({ engine, initialRequest, onGenerated, onCleared, celebrate, onComplete, messages: t = defaultMessages }) {
	const [request] = useState(() => initialRequest ?? null);
	const [current, setCurrent] = useState(null);
	const [generating, setGenerating] = useState(request !== null);
	const [size, setSize] = useState(request?.n ?? 5);
	const [seedInput, setSeedInput] = useState(request ? request.seed.toString() : "");
	const [difficulty, setDifficulty] = useState(request?.difficulty ?? "");
	const [lastSeed, setLastSeed] = useState(null);
	const [lastDifficulty, setLastDifficulty] = useState(null);
	const [error, setError] = useState(null);
	const [showHowToPlay, setShowHowToPlay] = useState(false);
	useEffect(() => {
		if (!request) return;
		engine.generatePuzzle(request.n, request.seed, request.difficulty).then((result) => {
			setLastSeed(request.seed.toString());
			setLastDifficulty(result.difficulty);
			setCurrent(result);
		}).catch((e) => {
			setError(generateProblem(e, request.n, request.difficulty ? request.difficulty : null));
		}).finally(() => setGenerating(false));
	}, [engine, request]);
	const handleGenerate = async () => {
		setGenerating(true);
		setError(null);
		setLastDifficulty(null);
		const target = difficulty || null;
		try {
			const seed = seedInput.trim() ? BigInt(seedInput.trim()) : engine.randomSeed();
			const seedStr = seed.toString();
			setLastSeed(seedStr);
			const result = await engine.generatePuzzle(size, seed, target ?? void 0);
			setLastDifficulty(result.difficulty);
			setCurrent(result);
			onGenerated?.(size, seedStr, target);
		} catch (e) {
			setError(generateProblem(e, size, target));
		} finally {
			setGenerating(false);
		}
	};
	const handleNewPuzzle = () => {
		setCurrent(null);
		onCleared?.();
	};
	if (current) return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx(Player, {
			puzzle: current.puzzle,
			solution: current.solution,
			engine,
			difficulty: lastDifficulty,
			celebrate,
			messages: t,
			onNewPuzzle: handleNewPuzzle,
			onShowHowToPlay: () => setShowHowToPlay(true),
			onComplete
		}, `${current.puzzle.n}-${lastSeed}`),
		lastSeed && /* @__PURE__ */ jsx("p", {
			className: "text-center text-xs text-gray-500 dark:text-gray-400 -mt-2 mb-6",
			children: t.generate.seedOf(lastSeed)
		}),
		showHowToPlay && /* @__PURE__ */ jsx(HowToPlayModal, {
			onClose: () => setShowHowToPlay(false),
			messages: t
		})
	] });
	return /* @__PURE__ */ jsxs("div", {
		className: "flex flex-col items-center pt-10 px-5",
		children: [
			/* @__PURE__ */ jsx("h1", {
				className: "text-2xl font-bold mb-3",
				children: t.title
			}),
			/* @__PURE__ */ jsx("button", {
				onClick: () => setShowHowToPlay(true),
				className: "mb-6 text-sm text-blue-600 dark:text-blue-400 underline cursor-pointer hover:text-blue-800 dark:hover:text-blue-300",
				children: t.howToPlay
			}),
			showHowToPlay && /* @__PURE__ */ jsx(HowToPlayModal, {
				onClose: () => setShowHowToPlay(false),
				messages: t
			}),
			/* @__PURE__ */ jsxs("section", {
				className: "mb-8 w-full max-w-sm",
				children: [
					/* @__PURE__ */ jsx("h2", {
						className: "text-lg font-semibold mb-3",
						children: t.generate.heading
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "flex items-center gap-3 mb-3",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "size-select",
							className: "text-sm",
							children: t.generate.size
						}), /* @__PURE__ */ jsx("select", {
							id: "size-select",
							value: size,
							onChange: (e) => setSize(Number(e.target.value)),
							className: "px-3 py-1.5 border border-gray-400 dark:border-slate-600 rounded bg-white dark:bg-slate-800",
							children: SIZES.map((n) => /* @__PURE__ */ jsx("option", {
								value: n,
								children: t.generate.sizeName(n)
							}, n))
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "flex items-center gap-3 mb-3",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "seed-input",
							className: "text-sm",
							children: t.generate.seed
						}), /* @__PURE__ */ jsx("input", {
							id: "seed-input",
							type: "text",
							value: seedInput,
							onChange: (e) => setSeedInput(e.target.value),
							placeholder: t.generate.randomSeed,
							className: "flex-1 min-w-0 px-3 py-1.5 border border-gray-400 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-sm"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "flex items-center gap-3 mb-3",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "difficulty-select",
							className: "text-sm",
							children: t.generate.difficulty
						}), /* @__PURE__ */ jsxs("select", {
							id: "difficulty-select",
							value: difficulty,
							onChange: (e) => setDifficulty(e.target.value),
							className: "px-3 py-1.5 border border-gray-400 dark:border-slate-600 rounded bg-white dark:bg-slate-800",
							children: [/* @__PURE__ */ jsx("option", {
								value: "",
								children: t.generate.anyDifficulty
							}), DIFFICULTIES.map((d) => /* @__PURE__ */ jsx("option", {
								value: d,
								children: t.difficulties[d]
							}, d))]
						})]
					}),
					/* @__PURE__ */ jsx("button", {
						onClick: handleGenerate,
						disabled: generating,
						className: "w-full px-4 py-2 text-sm font-medium border border-gray-400 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 cursor-pointer hover:bg-gray-200 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed",
						children: generating ? t.generate.generating : t.generate.submit
					}),
					error && /* @__PURE__ */ jsx("p", {
						className: "mt-2 text-sm text-red-600",
						children: problemText(error, t)
					}),
					lastSeed && !current && /* @__PURE__ */ jsx("p", {
						className: "mt-2 text-xs text-gray-500",
						children: t.generate.lastSeed(lastSeed)
					})
				]
			})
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
* call, so it should load the module only once.
*/
function wasmEngine(load) {
	return {
		async generatePuzzle(n, seed, difficulty) {
			const { generate_puzzle } = await load();
			return convertPuzzleResult(generate_puzzle(n, seed, difficulty));
		},
		async requestHint(puzzle, board) {
			const { next_hint } = await load();
			return next_hint(rustPuzzle(puzzle), rustBoard(board, (cell) => cell.value), openCandidates(board)) ?? null;
		},
		randomSeed: () => crypto.getRandomValues(/* @__PURE__ */ new BigUint64Array(1))[0]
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
export { DIFFICULTIES, HowToPlayModal, Player, PuzzleApp, PuzzleGrid, computeRowColValues, convertPuzzleResult, createInitialState, decodePuzzle, defaultMessages, encodePuzzle, gameReducer, normalizeDifficultyParam, wasmEngine };
