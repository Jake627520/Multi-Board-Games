import type { PuzzleEngine, PuzzleValidation } from "../../core/puzzle/types";
import { nextRng } from "../../core/puzzle/random";
import { minesweeperManifest } from "./manifest";

export type Difficulty = "beginner" | "intermediate" | "expert";

export const MINE_DIFFICULTIES: Record<Difficulty, { readonly rows: number; readonly cols: number; readonly mines: number }> = {
  beginner: { rows: 9, cols: 9, mines: 10 },
  intermediate: { rows: 16, cols: 16, mines: 40 },
  expert: { rows: 16, cols: 30, mines: 99 },
};

export interface MineCell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

export interface MinesweeperState {
  readonly difficulty: Difficulty;
  readonly rows: number;
  readonly cols: number;
  readonly mineCount: number;
  readonly cells: readonly MineCell[];
  readonly placed: boolean;
  readonly status: "ready" | "playing" | "won" | "lost";
  readonly startedAt: number | null;
  readonly finishedAt: number | null;
  readonly hintsUsed: number;
  readonly message: string;
  readonly seed: number;
  readonly rng: number;
}

export type MinesweeperInput =
  | { readonly type: "reveal"; readonly row: number; readonly col: number }
  | { readonly type: "flag"; readonly row: number; readonly col: number }
  | { readonly type: "chord"; readonly row: number; readonly col: number }
  | { readonly type: "hint" }
  | { readonly type: "restart"; readonly difficulty?: Difficulty; readonly seed?: number; readonly now?: number };

interface MineOptions {
  readonly seed?: number;
  readonly difficulty?: Difficulty;
  readonly mines?: readonly number[];
  readonly now?: number;
}

function readOptions(options: unknown): MineOptions {
  if (typeof options !== "object" || options === null) return {};
  return options as MineOptions;
}

function blankCells(count: number): MineCell[] {
  return Array.from({ length: count }, () => ({ mine: false, revealed: false, flagged: false, adjacent: 0 }));
}

function neighbors(rows: number, cols: number, index: number): number[] {
  const row = Math.floor(index / cols);
  const col = index % cols;
  const found: number[] = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nextRow = row + dr;
      const nextCol = col + dc;
      if (nextRow < 0 || nextCol < 0 || nextRow >= rows || nextCol >= cols) continue;
      found.push(nextRow * cols + nextCol);
    }
  }
  return found;
}

function withAdjacency(cells: readonly MineCell[], rows: number, cols: number): MineCell[] {
  return cells.map((cell, index) => ({
    ...cell,
    adjacent: neighbors(rows, cols, index).reduce((count, neighbor) => count + (cells[neighbor]?.mine ? 1 : 0), 0),
  }));
}

function shuffle(indices: readonly number[], rng: number): { readonly order: number[]; readonly rng: number } {
  const order = indices.slice();
  let state = rng;
  for (let index = order.length - 1; index > 0; index -= 1) {
    const next = nextRng(state);
    state = next.state;
    const swap = Math.floor(next.value * (index + 1));
    const current = order[index] ?? 0;
    order[index] = order[swap] ?? 0;
    order[swap] = current;
  }
  return { order, rng: state };
}

function layMines(
  rows: number,
  cols: number,
  mineCount: number,
  forbidden: ReadonlySet<number>,
  rng: number,
): { readonly cells: MineCell[]; readonly rng: number } {
  const total = rows * cols;
  let pool = Array.from({ length: total }, (_, index) => index).filter((index) => !forbidden.has(index));
  if (pool.length < mineCount) {
    const clicked = [...forbidden][0];
    pool = Array.from({ length: total }, (_, index) => index).filter((index) => index !== clicked);
  }
  const shuffled = shuffle(pool, rng);
  const mines = new Set(shuffled.order.slice(0, mineCount));
  const cells = blankCells(total).map((cell, index) => ({ ...cell, mine: mines.has(index) }));
  return { cells: withAdjacency(cells, rows, cols), rng: shuffled.rng };
}

function fromLayout(rows: number, cols: number, mines: readonly number[]): MineCell[] {
  const chosen = new Set(mines);
  const cells = blankCells(rows * cols).map((cell, index) => ({ ...cell, mine: chosen.has(index) }));
  return withAdjacency(cells, rows, cols);
}

function cloneCells(cells: readonly MineCell[]): MineCell[] {
  return cells.map((cell) => ({ ...cell }));
}

function revealIndex(cells: readonly MineCell[], rows: number, cols: number, start: number): { readonly cells: MineCell[]; readonly exploded: boolean } {
  const next = cloneCells(cells);
  const startCell = next[start];
  if (!startCell || startCell.revealed || startCell.flagged) return { cells: next, exploded: false };
  if (startCell.mine) {
    for (const cell of next) {
      if (cell.mine) cell.revealed = true;
    }
    return { cells: next, exploded: true };
  }
  const queue = [start];
  const seen = new Set<number>([start]);
  while (queue.length > 0) {
    const index = queue.shift() ?? 0;
    const cell = next[index];
    if (!cell || cell.flagged) continue;
    cell.revealed = true;
    if (cell.adjacent !== 0) continue;
    for (const neighbor of neighbors(rows, cols, index)) {
      const around = next[neighbor];
      if (!around || around.revealed || around.flagged || around.mine || seen.has(neighbor)) continue;
      seen.add(neighbor);
      queue.push(neighbor);
    }
  }
  return { cells: next, exploded: false };
}

function allSafeRevealed(cells: readonly MineCell[]): boolean {
  return cells.every((cell) => cell.mine || cell.revealed);
}

function finish(state: MinesweeperState, cells: readonly MineCell[], exploded: boolean, now: number): MinesweeperState {
  if (exploded) {
    return { ...state, cells, placed: true, status: "lost", finishedAt: now, message: "踩到地雷了。" };
  }
  if (allSafeRevealed(cells)) {
    const flagged = cells.map((cell) => (cell.mine ? { ...cell, flagged: true } : cell));
    return {
      ...state,
      cells: flagged,
      placed: true,
      status: "won",
      finishedAt: now,
      message: "全部安全格都揭開了。",
    };
  }
  return { ...state, cells, placed: true, status: "playing", message: "" };
}

function deduction(state: MinesweeperState): { readonly index: number; readonly action: "reveal" | "flag" } | null {
  for (let index = 0; index < state.cells.length; index += 1) {
    const cell = state.cells[index];
    if (!cell || !cell.revealed || cell.adjacent === 0) continue;
    const around = neighbors(state.rows, state.cols, index);
    const flagged = around.filter((neighbor) => state.cells[neighbor]?.flagged);
    const hidden = around.filter((neighbor) => {
      const other = state.cells[neighbor];
      return other !== undefined && !other.revealed && !other.flagged;
    });
    if (flagged.length === cell.adjacent && hidden.length > 0) {
      return { index: hidden[0] ?? 0, action: "reveal" };
    }
  }
  for (let index = 0; index < state.cells.length; index += 1) {
    const cell = state.cells[index];
    if (!cell || !cell.revealed || cell.adjacent === 0) continue;
    const around = neighbors(state.rows, state.cols, index);
    const flagged = around.filter((neighbor) => state.cells[neighbor]?.flagged);
    const hidden = around.filter((neighbor) => {
      const other = state.cells[neighbor];
      return other !== undefined && !other.revealed && !other.flagged;
    });
    if (hidden.length > 0 && hidden.length + flagged.length === cell.adjacent) {
      return { index: hidden[0] ?? 0, action: "flag" };
    }
  }
  return null;
}

function clock(options: MineOptions, fallback: number | null): number {
  return typeof options.now === "number" ? options.now : (fallback ?? Date.now());
}

function createFresh(options: MineOptions): MinesweeperState {
  const difficulty = options.difficulty ?? "beginner";
  const spec = MINE_DIFFICULTIES[difficulty];
  const seed = typeof options.seed === "number" ? options.seed >>> 0 || 1 : 1;
  const preset = Array.isArray(options.mines);
  return {
    difficulty,
    rows: spec.rows,
    cols: spec.cols,
    mineCount: preset ? options.mines?.length ?? spec.mines : spec.mines,
    cells: preset ? fromLayout(spec.rows, spec.cols, options.mines ?? []) : blankCells(spec.rows * spec.cols),
    placed: preset,
    status: "ready",
    startedAt: null,
    finishedAt: null,
    hintsUsed: 0,
    message: "",
    seed,
    rng: seed,
  };
}

function inBounds(state: MinesweeperState, row: number, col: number): boolean {
  return row >= 0 && col >= 0 && row < state.rows && col < state.cols;
}

export function createMinesweeperEngine(): PuzzleEngine<MinesweeperState, MinesweeperInput> {
  return {
    id: minesweeperManifest.id,
    name: minesweeperManifest.name,
    initialize(options) {
      return createFresh(readOptions(options));
    },
    input(state, input) {
      if (input.type === "restart") {
        return createFresh({ difficulty: input.difficulty ?? state.difficulty, seed: input.seed ?? state.seed + 1, now: input.now });
      }
      if (state.status === "won" || state.status === "lost") return state;
      const now = Date.now();
      if (input.type === "hint") {
        if (!state.placed || state.status === "ready") return { ...state, message: "先揭開一格，提示才有數字可以推論。" };
        const found = deduction(state);
        if (found) {
          if (found.action === "flag") {
            const cells = cloneCells(state.cells);
            const cell = cells[found.index];
            if (cell) cell.flagged = true;
            return { ...state, cells, hintsUsed: state.hintsUsed + 1, message: "這一格一定是地雷。" };
          }
          const opened = revealIndex(state.cells, state.rows, state.cols, found.index);
          const settled = finish(state, opened.cells, opened.exploded, now);
          return {
            ...settled,
            hintsUsed: state.hintsUsed + 1,
            message:
              settled.status === "won" || settled.status === "lost"
                ? settled.message
                : "依周圍的數字，這一格是安全的。",
          };
        }
        const safe = state.cells.findIndex((cell) => !cell.mine && !cell.revealed && !cell.flagged);
        if (safe < 0) return state;
        const opened = revealIndex(state.cells, state.rows, state.cols, safe);
        const settled = finish(state, opened.cells, opened.exploded, now);
        return {
          ...settled,
          hintsUsed: state.hintsUsed + 1,
          message:
            settled.status === "won" || settled.status === "lost"
              ? settled.message
              : "目前沒有確定的推論。提示改揭開一格一定安全的格子。",
        };
      }
      if (!inBounds(state, input.row, input.col)) return state;
      const index = input.row * state.cols + input.col;
      if (input.type === "flag") {
        const cell = state.cells[index];
        if (!cell || cell.revealed) return state;
        const cells = cloneCells(state.cells);
        const target = cells[index];
        if (!target) return state;
        target.flagged = !target.flagged;
        return { ...state, cells, message: "" };
      }
      if (input.type === "chord") {
        const cell = state.cells[index];
        if (!cell || !cell.revealed || cell.adjacent === 0) return state;
        const around = neighbors(state.rows, state.cols, index);
        const flags = around.filter((neighbor) => state.cells[neighbor]?.flagged).length;
        if (flags !== cell.adjacent) return state;
        let cells = cloneCells(state.cells);
        let exploded = false;
        for (const neighbor of around) {
          const other = cells[neighbor];
          if (!other || other.revealed || other.flagged) continue;
          const opened = revealIndex(cells, state.rows, state.cols, neighbor);
          cells = opened.cells;
          if (opened.exploded) {
            exploded = true;
            break;
          }
        }
        const startedAt = state.startedAt ?? now;
        return { ...finish({ ...state, startedAt }, cells, exploded, now) };
      }
      const cell = state.cells[index];
      if (!cell || cell.revealed || cell.flagged) return state;
      let working = state;
      if (!state.placed) {
        const forbidden = new Set<number>([index, ...neighbors(state.rows, state.cols, index)]);
        const laid = layMines(state.rows, state.cols, state.mineCount, forbidden, state.rng);
        working = { ...state, cells: laid.cells, rng: laid.rng, placed: true, mineCount: state.mineCount };
      }
      const opened = revealIndex(working.cells, working.rows, working.cols, index);
      const startedAt = working.startedAt ?? now;
      return finish({ ...working, startedAt, status: "playing" }, opened.cells, opened.exploded, now);
    },
    validate(state): PuzzleValidation {
      if (state.status === "lost") return { ok: false, message: state.message || "踩到地雷了。" };
      if (state.message) return { ok: true, message: state.message };
      return { ok: true };
    },
    complete(state) {
      return state.status === "won";
    },
    serialize(state) {
      return JSON.stringify(state);
    },
    deserialize(serialized) {
      const parsed: unknown = JSON.parse(serialized);
      if (typeof parsed !== "object" || parsed === null) throw new Error("Invalid Minesweeper save");
      const state = parsed as Partial<MinesweeperState>;
      const spec = state.difficulty ? MINE_DIFFICULTIES[state.difficulty] : undefined;
      if (!spec || !Array.isArray(state.cells) || state.cells.length !== spec.rows * spec.cols) {
        throw new Error("Invalid Minesweeper save");
      }
      return state as MinesweeperState;
    },
  };
}
