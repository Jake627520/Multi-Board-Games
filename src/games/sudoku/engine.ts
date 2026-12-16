import type { PuzzleEngine, PuzzleValidation } from "../../core/puzzle/types";
import { nextRng } from "../../core/puzzle/random";
import { sudokuManifest } from "./manifest";

export interface SudokuUndo {
  readonly grid: readonly number[];
  readonly notes: readonly number[];
}

export interface SudokuState {
  readonly grid: readonly number[];
  readonly given: readonly boolean[];
  readonly notes: readonly number[];
  readonly solution: readonly number[];
  readonly undo: readonly SudokuUndo[];
  readonly startedAt: number | null;
  readonly finishedAt: number | null;
  readonly hintsUsed: number;
  readonly message: string;
  readonly seed: number;
}

export type SudokuInput =
  | { readonly type: "digit"; readonly index: number; readonly digit: number; readonly now?: number }
  | { readonly type: "note"; readonly index: number; readonly digit: number }
  | { readonly type: "hint"; readonly now?: number }
  | { readonly type: "undo" }
  | { readonly type: "check" }
  | { readonly type: "restart"; readonly seed?: number; readonly now?: number };

const DIGITS = 0x3fe;
const TARGET_CLUES = 36;
const UNDO_LIMIT = 100;

function loneDigit(mask: number): number {
  for (let digit = 1; digit <= 9; digit += 1) {
    if (mask === 1 << digit) return digit;
  }
  return 0;
}

function bitCount(mask: number): number {
  let count = 0;
  let value = mask;
  while (value !== 0) {
    value &= value - 1;
    count += 1;
  }
  return count;
}

export function sudokuPeers(index: number): number[] {
  const row = Math.floor(index / 9);
  const col = index % 9;
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  const found = new Set<number>();
  for (let offset = 0; offset < 9; offset += 1) {
    found.add(row * 9 + offset);
    found.add(offset * 9 + col);
    found.add((boxRow + Math.floor(offset / 3)) * 9 + (boxCol + (offset % 3)));
  }
  found.delete(index);
  return [...found];
}

export function sudokuUnits(): number[][] {
  const units: number[][] = [];
  for (let row = 0; row < 9; row += 1) units.push(Array.from({ length: 9 }, (_, col) => row * 9 + col));
  for (let col = 0; col < 9; col += 1) units.push(Array.from({ length: 9 }, (_, row) => row * 9 + col));
  for (let box = 0; box < 9; box += 1) {
    const row = Math.floor(box / 3) * 3;
    const col = (box % 3) * 3;
    const cells: number[] = [];
    for (let dr = 0; dr < 3; dr += 1) {
      for (let dc = 0; dc < 3; dc += 1) cells.push((row + dr) * 9 + (col + dc));
    }
    units.push(cells);
  }
  return units;
}

const UNITS = sudokuUnits();

export function countSolutions(grid: readonly number[], limit = 2): number {
  const rows = Array<number>(9).fill(0);
  const cols = Array<number>(9).fill(0);
  const boxes = Array<number>(9).fill(0);
  const empty: number[] = [];
  for (let index = 0; index < 81; index += 1) {
    const value = grid[index] ?? 0;
    const row = Math.floor(index / 9);
    const col = index % 9;
    const box = Math.floor(row / 3) * 3 + Math.floor(col / 3);
    if (value === 0) {
      empty.push(index);
      continue;
    }
    const bit = 1 << value;
    if (((rows[row] ?? 0) & bit) !== 0 || ((cols[col] ?? 0) & bit) !== 0 || ((boxes[box] ?? 0) & bit) !== 0) return 0;
    rows[row] = (rows[row] ?? 0) | bit;
    cols[col] = (cols[col] ?? 0) | bit;
    boxes[box] = (boxes[box] ?? 0) | bit;
  }
  let count = 0;
  const search = (position: number): void => {
    if (count >= limit) return;
    if (position === empty.length) {
      count += 1;
      return;
    }
    let best = position;
    let bestMask = 0;
    let bestCount = 10;
    for (let cursor = position; cursor < empty.length; cursor += 1) {
      const index = empty[cursor] ?? 0;
      const row = Math.floor(index / 9);
      const col = index % 9;
      const box = Math.floor(row / 3) * 3 + Math.floor(col / 3);
      const mask = DIGITS & ~((rows[row] ?? 0) | (cols[col] ?? 0) | (boxes[box] ?? 0));
      const bits = bitCount(mask);
      if (bits < bestCount) {
        best = cursor;
        bestMask = mask;
        bestCount = bits;
        if (bits === 0) break;
      }
    }
    if (bestCount === 0) return;
    const chosen = empty[position] ?? 0;
    empty[position] = empty[best] ?? 0;
    empty[best] = chosen;
    const index = empty[position] ?? 0;
    const row = Math.floor(index / 9);
    const col = index % 9;
    const box = Math.floor(row / 3) * 3 + Math.floor(col / 3);
    const mask =
      best === position ? bestMask : DIGITS & ~((rows[row] ?? 0) | (cols[col] ?? 0) | (boxes[box] ?? 0));
    for (let digit = 1; digit <= 9; digit += 1) {
      const bit = 1 << digit;
      if ((mask & bit) === 0) continue;
      rows[row] = (rows[row] ?? 0) | bit;
      cols[col] = (cols[col] ?? 0) | bit;
      boxes[box] = (boxes[box] ?? 0) | bit;
      search(position + 1);
      rows[row] = (rows[row] ?? 0) ^ bit;
      cols[col] = (cols[col] ?? 0) ^ bit;
      boxes[box] = (boxes[box] ?? 0) ^ bit;
      if (count >= limit) break;
    }
    empty[best] = empty[position] ?? 0;
    empty[position] = chosen;
  };
  search(0);
  return count;
}

function shuffle(indices: number[], rng: number): { readonly order: number[]; readonly rng: number } {
  let state = rng;
  for (let index = indices.length - 1; index > 0; index -= 1) {
    const roll = nextRng(state);
    state = roll.state;
    const swap = Math.floor(roll.value * (index + 1));
    const current = indices[index] ?? 0;
    indices[index] = indices[swap] ?? 0;
    indices[swap] = current;
  }
  return { order: indices, rng: state };
}

function fillSolution(seed: number): { readonly grid: number[]; readonly rng: number } {
  const grid = Array<number>(81).fill(0);
  const rows = Array<number>(9).fill(0);
  const cols = Array<number>(9).fill(0);
  const boxes = Array<number>(9).fill(0);
  let state = seed >>> 0 || 1;
  const visit = (index: number): boolean => {
    if (index === 81) return true;
    const row = Math.floor(index / 9);
    const col = index % 9;
    const box = Math.floor(row / 3) * 3 + Math.floor(col / 3);
    const used = (rows[row] ?? 0) | (cols[col] ?? 0) | (boxes[box] ?? 0);
    const digits: number[] = [];
    for (let digit = 1; digit <= 9; digit += 1) {
      if ((used & (1 << digit)) === 0) digits.push(digit);
    }
    const shuffled = shuffle(digits, state);
    state = shuffled.rng;
    for (const digit of shuffled.order) {
      const bit = 1 << digit;
      grid[index] = digit;
      rows[row] = (rows[row] ?? 0) | bit;
      cols[col] = (cols[col] ?? 0) | bit;
      boxes[box] = (boxes[box] ?? 0) | bit;
      if (visit(index + 1)) return true;
      grid[index] = 0;
      rows[row] = (rows[row] ?? 0) ^ bit;
      cols[col] = (cols[col] ?? 0) ^ bit;
      boxes[box] = (boxes[box] ?? 0) ^ bit;
    }
    return false;
  };
  if (!visit(0)) throw new Error("Failed to generate a Sudoku solution");
  return { grid, rng: state };
}

export function generateSudoku(seed: number): { readonly puzzle: number[]; readonly solution: number[] } {
  const filled = fillSolution(seed);
  const solution = filled.grid.slice();
  const puzzle = solution.slice();
  const order = shuffle(Array.from({ length: 81 }, (_, index) => index), filled.rng).order;
  let clues = 81;
  for (const index of order) {
    if (clues <= TARGET_CLUES) break;
    const previous = puzzle[index] ?? 0;
    puzzle[index] = 0;
    if (countSolutions(puzzle, 2) === 1) clues -= 1;
    else puzzle[index] = previous;
  }
  return { puzzle, solution };
}

export function candidateMask(grid: readonly number[], index: number): number {
  if ((grid[index] ?? 0) !== 0) return 0;
  let mask = DIGITS;
  for (const peer of sudokuPeers(index)) {
    const value = grid[peer] ?? 0;
    if (value !== 0) mask &= ~(1 << value);
  }
  return mask;
}

export function sudokuConflicts(grid: readonly number[]): boolean[] {
  const marks = Array<boolean>(81).fill(false);
  for (const unit of UNITS) {
    const seen = new Map<number, number[]>();
    for (const index of unit) {
      const value = grid[index] ?? 0;
      if (value === 0) continue;
      const list = seen.get(value) ?? [];
      list.push(index);
      seen.set(value, list);
    }
    for (const list of seen.values()) {
      if (list.length < 2) continue;
      for (const index of list) marks[index] = true;
    }
  }
  return marks;
}

function sameGrid(left: readonly number[], right: readonly number[]): boolean {
  return left.every((value, index) => value === right[index]);
}

function validation(state: SudokuState): PuzzleValidation {
  if (sudokuConflicts(state.grid).some(Boolean)) return { ok: false, message: "同一列、欄或宮有重複數字。" };
  const full = state.grid.every((value) => value !== 0);
  if (!full) return { ok: true, message: state.message || undefined };
  if (!sameGrid(state.grid, state.solution)) return { ok: false, message: "這不是這題的正解。" };
  return { ok: true, message: "正解。" };
}

function pushUndo(state: SudokuState): SudokuUndo[] {
  return [...state.undo, { grid: state.grid.slice(), notes: state.notes.slice() }].slice(-UNDO_LIMIT);
}

function clearNoteBit(notes: number[], index: number, digit: number): void {
  notes[index] = (notes[index] ?? 0) & ~(1 << digit);
}

function applyDigit(state: SudokuState, index: number, digit: number, now: number): SudokuState {
  if (index < 0 || index >= 81 || state.given[index]) return state;
  if (digit < 0 || digit > 9) return state;
  if ((state.grid[index] ?? 0) === digit && digit !== 0) return state;
  const grid = state.grid.slice();
  const notes = state.notes.slice();
  grid[index] = digit;
  notes[index] = 0;
  if (digit !== 0) {
    for (const peer of sudokuPeers(index)) clearNoteBit(notes, peer, digit);
  }
  const next: SudokuState = {
    ...state,
    grid,
    notes,
    undo: pushUndo(state),
    startedAt: state.startedAt ?? now,
    message: "",
    finishedAt: null,
  };
  if (next.grid.every((value) => value !== 0) && sameGrid(next.grid, next.solution)) {
    return { ...next, finishedAt: now, message: "正解。" };
  }
  return next;
}

interface Hint {
  readonly index: number;
  readonly digit: number;
  readonly logical: boolean;
}

function findHint(state: SudokuState): Hint | null {
  let fewest = 10;
  let fewestIndex = -1;
  for (let index = 0; index < 81; index += 1) {
    if ((state.grid[index] ?? 0) !== 0) continue;
    const mask = candidateMask(state.grid, index);
    const bits = bitCount(mask);
    if (bits === 1) {
      const digit = loneDigit(mask);
      if (digit !== 0) return { index, digit, logical: true };
    }
    if (bits > 0 && bits < fewest) {
      fewest = bits;
      fewestIndex = index;
    }
  }
  for (const unit of UNITS) {
    for (let digit = 1; digit <= 9; digit += 1) {
      const bit = 1 << digit;
      const places = unit.filter((index) => (state.grid[index] ?? 0) === 0 && (candidateMask(state.grid, index) & bit) !== 0);
      if (places.length === 1) return { index: places[0] ?? 0, digit, logical: true };
    }
  }
  if (fewestIndex < 0) return null;
  return { index: fewestIndex, digit: state.solution[fewestIndex] ?? 0, logical: false };
}

function createFresh(seed: number): SudokuState {
  const generated = generateSudoku(seed);
  return {
    grid: generated.puzzle,
    given: generated.puzzle.map((value) => value !== 0),
    notes: Array<number>(81).fill(0),
    solution: generated.solution,
    undo: [],
    startedAt: null,
    finishedAt: null,
    hintsUsed: 0,
    message: "",
    seed,
  };
}

function readSeed(options: unknown): number {
  if (typeof options !== "object" || options === null) return 1;
  const seed = (options as { seed?: unknown }).seed;
  return typeof seed === "number" && Number.isFinite(seed) ? seed >>> 0 || 1 : 1;
}

export function createSudokuEngine(): PuzzleEngine<SudokuState, SudokuInput> {
  return {
    id: sudokuManifest.id,
    name: sudokuManifest.name,
    initialize(options) {
      return createFresh(readSeed(options));
    },
    input(state, input) {
      if (input.type === "restart") return createFresh(input.seed ?? state.seed + 1);
      if (input.type === "undo") {
        const previous = state.undo[state.undo.length - 1];
        if (!previous) return state;
        return {
          ...state,
          grid: previous.grid.slice(),
          notes: previous.notes.slice(),
          undo: state.undo.slice(0, -1),
          finishedAt: null,
          message: "",
        };
      }
      if (input.type === "check") {
        const result = validation(state);
        return { ...state, message: result.message ?? "" };
      }
      if (input.type === "hint") {
        const hint = findHint(state);
        if (!hint || state.given[hint.index]) return state;
        const now = input.now ?? Date.now();
        const next = applyDigit(state, hint.index, hint.digit, now);
        if (next === state) return state;
        return {
          ...next,
          hintsUsed: state.hintsUsed + 1,
          message:
            next.finishedAt !== null
              ? "正解。"
              : hint.logical
                ? "這一格只剩一個合理數字。"
                : "簡單推論已經用完，這一格依正解填入。",
        };
      }
      if (input.type === "note") {
        if (state.given[input.index] || (state.grid[input.index] ?? 0) !== 0) return state;
        if (input.digit < 1 || input.digit > 9) return state;
        const notes = state.notes.slice();
        notes[input.index] = (notes[input.index] ?? 0) ^ (1 << input.digit);
        return { ...state, notes, undo: pushUndo(state), message: "" };
      }
      return applyDigit(state, input.index, input.digit, input.now ?? Date.now());
    },
    validate(state) {
      return validation(state);
    },
    complete(state) {
      return state.grid.every((value, index) => value !== 0 && value === state.solution[index]);
    },
    serialize(state) {
      return JSON.stringify(state);
    },
    deserialize(serialized) {
      const parsed: unknown = JSON.parse(serialized);
      if (typeof parsed !== "object" || parsed === null) throw new Error("Invalid Sudoku save");
      const state = parsed as Partial<SudokuState>;
      if (!Array.isArray(state.grid) || state.grid.length !== 81 || !Array.isArray(state.solution)) {
        throw new Error("Invalid Sudoku save");
      }
      return state as SudokuState;
    },
  };
}
