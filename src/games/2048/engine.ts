import type { PuzzleEngine, PuzzleValidation } from "../../core/puzzle/types";
import { nextRng } from "../../core/puzzle/random";
import { game2048Manifest } from "./manifest";

export type Direction = "up" | "down" | "left" | "right";

export type Game2048Input =
  | { readonly type: "move"; readonly direction: Direction }
  | { readonly type: "undo" }
  | { readonly type: "continue" };

export interface Game2048Snapshot {
  readonly board: readonly number[];
  readonly score: number;
  readonly phase: "playing" | "won" | "lost";
  readonly achieved: boolean;
  readonly continued: boolean;
  readonly rng: number;
}

export interface Game2048State extends Game2048Snapshot {
  readonly undo: readonly Game2048Snapshot[];
}

const SIZE = 4;
const CELLS = SIZE * SIZE;
const TARGET = 2048;
const UNDO_LIMIT = 50;
const DIRECTIONS: readonly Direction[] = ["up", "left", "right", "down"];

function at(row: number, col: number): number {
  return row * SIZE + col;
}

function slideLine(line: readonly number[]): { readonly line: number[]; readonly score: number } {
  const tiles = line.filter((value) => value !== 0);
  const merged: number[] = [];
  let score = 0;
  for (let i = 0; i < tiles.length; i += 1) {
    const current = tiles[i] ?? 0;
    if (i + 1 < tiles.length && tiles[i + 1] === current) {
      const value = current * 2;
      merged.push(value);
      score += value;
      i += 1;
    } else {
      merged.push(current);
    }
  }
  while (merged.length < SIZE) merged.push(0);
  return { line: merged, score };
}

function moveBoard(
  board: readonly number[],
  direction: Direction,
): { readonly board: number[]; readonly score: number; readonly moved: boolean } {
  const next = board.slice();
  let score = 0;
  const horizontal = direction === "left" || direction === "right";
  for (let major = 0; major < SIZE; major += 1) {
    const source: number[] = [];
    for (let minor = 0; minor < SIZE; minor += 1) {
      const row = horizontal ? major : minor;
      const col = horizontal ? minor : major;
      source.push(board[at(row, col)] ?? 0);
    }
    const towardStart = direction === "left" || direction === "up";
    const oriented = towardStart ? source : [...source].reverse();
    const slid = slideLine(oriented);
    const restored = towardStart ? slid.line : [...slid.line].reverse();
    for (let minor = 0; minor < SIZE; minor += 1) {
      const row = horizontal ? major : minor;
      const col = horizontal ? minor : major;
      next[at(row, col)] = restored[minor] ?? 0;
    }
    score += slid.score;
  }
  const moved = next.some((value, index) => value !== board[index]);
  return { board: next, score, moved };
}

function spawn(board: readonly number[], rng: number): { readonly board: number[]; readonly rng: number } {
  const empty: number[] = [];
  for (let index = 0; index < CELLS; index += 1) {
    if (board[index] === 0) empty.push(index);
  }
  if (empty.length === 0) return { board: board.slice(), rng };
  const pick = nextRng(rng);
  const roll = nextRng(pick.state);
  const cell = empty[Math.floor(pick.value * empty.length)] ?? empty[0] ?? 0;
  const next = board.slice();
  next[cell] = roll.value < 0.9 ? 2 : 4;
  return { board: next, rng: roll.state };
}

function hasMove(board: readonly number[]): boolean {
  return DIRECTIONS.some((direction) => moveBoard(board, direction).moved);
}

function highest(board: readonly number[]): number {
  return board.reduce((max, value) => (value > max ? value : max), 0);
}

function snapshot(state: Game2048State): Game2048Snapshot {
  return {
    board: state.board.slice(),
    score: state.score,
    phase: state.phase,
    achieved: state.achieved,
    continued: state.continued,
    rng: state.rng,
  };
}

function withUndo(state: Game2048State, previous: Game2048Snapshot): readonly Game2048Snapshot[] {
  return [...state.undo, previous].slice(-UNDO_LIMIT);
}

function readSeed(options: unknown): number {
  if (typeof options !== "object" || options === null) return 1;
  const seed = (options as { seed?: unknown }).seed;
  return typeof seed === "number" && Number.isFinite(seed) ? seed >>> 0 || 1 : 1;
}

function settle(board: readonly number[], achieved: boolean, continued: boolean): Game2048State["phase"] {
  if (!hasMove(board)) return "lost";
  if (achieved && !continued) return "won";
  return "playing";
}

const WEIGHTS = [15, 14, 13, 12, 8, 9, 10, 11, 7, 6, 5, 4, 0, 1, 2, 3];

function heuristic(board: readonly number[]): number {
  let empty = 0;
  let weighted = 0;
  let smooth = 0;
  for (let index = 0; index < CELLS; index += 1) {
    const value = board[index] ?? 0;
    if (value === 0) empty += 1;
    else weighted += Math.log2(value) * (WEIGHTS[index] ?? 0);
  }
  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      const value = Math.log2(board[at(row, col)] || 1);
      if (col + 1 < SIZE) smooth += Math.abs(value - Math.log2(board[at(row, col + 1)] || 1));
      if (row + 1 < SIZE) smooth += Math.abs(value - Math.log2(board[at(row + 1, col)] || 1));
    }
  }
  return empty * 16 + weighted * 2 - smooth;
}

function expectimax(board: readonly number[], depth: number, player: boolean): number {
  if (!player && depth <= 0) return heuristic(board);
  if (player) {
    let best = Number.NEGATIVE_INFINITY;
    for (const direction of DIRECTIONS) {
      const moved = moveBoard(board, direction);
      if (!moved.moved) continue;
      best = Math.max(best, expectimax(moved.board, depth - 1, false));
    }
    return best === Number.NEGATIVE_INFINITY ? heuristic(board) : best;
  }
  const empties: number[] = [];
  for (let index = 0; index < CELLS; index += 1) {
    if (board[index] === 0) empties.push(index);
  }
  if (empties.length === 0) return heuristic(board);
  let total = 0;
  const cellChance = 1 / empties.length;
  for (const cell of empties) {
    for (const [value, probability] of [
      [2, 0.9],
      [4, 0.1],
    ] as const) {
      const next = board.slice();
      next[cell] = value;
      total += cellChance * probability * expectimax(next, depth - 1, true);
    }
  }
  return total;
}

function suggestDirection(board: readonly number[]): Direction | null {
  let best: Direction | null = null;
  let bestValue = Number.NEGATIVE_INFINITY;
  for (const direction of DIRECTIONS) {
    const moved = moveBoard(board, direction);
    if (!moved.moved) continue;
    const value = expectimax(moved.board, 2, false);
    if (value > bestValue) {
      bestValue = value;
      best = direction;
    }
  }
  return best;
}

function isSnapshot(value: unknown): value is Game2048Snapshot {
  if (typeof value !== "object" || value === null) return false;
  const snapshotValue = value as Partial<Game2048Snapshot>;
  return (
    Array.isArray(snapshotValue.board) &&
    snapshotValue.board.length === CELLS &&
    snapshotValue.board.every((cell) => typeof cell === "number" && cell >= 0 && cell % 2 === 0) &&
    typeof snapshotValue.score === "number" &&
    (snapshotValue.phase === "playing" || snapshotValue.phase === "won" || snapshotValue.phase === "lost") &&
    typeof snapshotValue.achieved === "boolean" &&
    typeof snapshotValue.continued === "boolean" &&
    typeof snapshotValue.rng === "number"
  );
}

export function create2048Engine(): PuzzleEngine<Game2048State, Game2048Input> {
  const engine: PuzzleEngine<Game2048State, Game2048Input> = {
    id: game2048Manifest.id,
    name: game2048Manifest.name,
    initialize(options) {
      const rng = readSeed(options);
      const first = spawn(Array<number>(CELLS).fill(0), rng);
      const second = spawn(first.board, first.rng);
      return {
        board: second.board,
        score: 0,
        phase: "playing",
        achieved: false,
        continued: false,
        rng: second.rng,
        undo: [],
      };
    },
    input(state, input) {
      if (input.type === "undo") {
        const previous = state.undo[state.undo.length - 1];
        if (!previous) return state;
        return { ...previous, board: previous.board.slice(), undo: state.undo.slice(0, -1) };
      }
      if (input.type === "continue") {
        if (state.phase !== "won" || state.continued) return state;
        const phase = hasMove(state.board) ? "won" : "lost";
        return { ...state, continued: true, phase: phase === "lost" ? "lost" : "playing" };
      }
      if (state.phase === "lost" || (state.phase === "won" && !state.continued)) return state;
      const moved = moveBoard(state.board, input.direction);
      if (!moved.moved) return state;
      const spawned = spawn(moved.board, state.rng);
      const achieved = state.achieved || highest(spawned.board) >= TARGET;
      const continued = state.continued;
      return {
        board: spawned.board,
        score: state.score + moved.score,
        phase: settle(spawned.board, achieved, continued),
        achieved,
        continued,
        rng: spawned.rng,
        undo: withUndo(state, snapshot(state)),
      };
    },
    validate(state): PuzzleValidation {
      if (state.phase === "lost" && !state.achieved) return { ok: false, message: "沒有可走的步了。" };
      if (state.phase === "won") return { ok: true, message: "做出 2048 了。可以繼續，直到盤面鎖死。" };
      if (state.phase === "lost" && state.achieved) return { ok: true, message: "已經做出 2048，盤面沒有下一步了。" };
      return { ok: true };
    },
    complete(state) {
      return state.phase === "lost" || (state.phase === "won" && !state.continued);
    },
    suggest(state) {
      if (state.phase === "lost") return null;
      if (state.phase === "won" && !state.continued) return { type: "continue" };
      const direction = suggestDirection(state.board);
      return direction === null ? null : { type: "move", direction };
    },
    serialize(state) {
      return JSON.stringify(state);
    },
    deserialize(serialized) {
      const parsed: unknown = JSON.parse(serialized);
      if (!isSnapshot(parsed) || typeof parsed !== "object" || parsed === null) {
        throw new Error("Invalid 2048 save");
      }
      const undo = (parsed as { undo?: unknown }).undo;
      if (!Array.isArray(undo) || undo.some((entry) => !isSnapshot(entry))) {
        throw new Error("Invalid 2048 save");
      }
      return {
        ...(parsed as Game2048Snapshot),
        board: (parsed as Game2048Snapshot).board.slice(),
        undo: undo as Game2048Snapshot[],
      };
    },
  };
  return engine;
}

export const GAME_2048_TARGET = TARGET;
