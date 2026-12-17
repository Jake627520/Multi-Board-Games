import type { RealtimeEngine } from "../../core/realtime/types";
import { nextRng } from "../../core/realtime/random";
import { tetrisManifest } from "./manifest";

export const TETRIS_COLS = 10;
export const TETRIS_ROWS = 20;
export const TETRIS_STEP_MS = 16;
export const SOFT_DROP_STEPS = 2;
const HARD_DROP_SCORE = 2;
const SOFT_DROP_SCORE = 1;
const LINE_SCORE = [0, 100, 300, 500, 800] as const;

export const PIECE_IDS = ["I", "O", "T", "S", "Z", "J", "L"] as const;
export type PieceId = (typeof PIECE_IDS)[number];

const COLOR: Record<PieceId, number> = { I: 1, O: 2, T: 3, S: 4, Z: 5, J: 6, L: 7 };
const GARBAGE_COLOR = 8;

/** 31 steps × 16ms ≈ 500ms. A grounded piece locks when this elapses. */
export const TETRIS_LOCK_DELAY_STEPS = Math.round(500 / TETRIS_STEP_MS);
/** Successful grounded moves or rotations that may restart the lock timer. */
export const TETRIS_LOCK_RESETS = 15;

/**
 * Official SRS offsets as [dCol, dRow]. Guideline Y is up; this board's row
 * grows downward, so those Y values are negated. O does not kick.
 */
const JLSTZ_KICKS: Record<string, readonly (readonly [number, number])[]> = {
  "0>1": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "1>0": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "1>2": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "2>1": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "2>3": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  "3>2": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "3>0": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "0>3": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

const I_KICKS: Record<string, readonly (readonly [number, number])[]> = {
  "0>1": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  "1>0": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  "1>2": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  "2>1": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  "2>3": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  "3>2": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  "3>0": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  "0>3": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

const BASE: Record<PieceId, readonly (readonly number[])[]> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

function rotateCW(matrix: readonly (readonly number[])[]): number[][] {
  const n = matrix.length;
  const next = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (let row = 0; row < n; row += 1) {
    const source = matrix[row] ?? [];
    for (let col = 0; col < n; col += 1) {
      const target = next[col];
      if (target) target[n - 1 - row] = source[col] ?? 0;
    }
  }
  return next;
}

function allRotations(base: readonly (readonly number[])[]): readonly (readonly (readonly number[])[])[] {
  const rotations: (readonly (readonly number[])[])[] = [base];
  let current: readonly (readonly number[])[] = base;
  for (let i = 0; i < 3; i += 1) {
    current = rotateCW(current);
    rotations.push(current);
  }
  return rotations;
}

const SHAPES: Record<PieceId, readonly (readonly (readonly number[])[])[]> = {
  I: allRotations(BASE.I),
  O: allRotations(BASE.O),
  T: allRotations(BASE.T),
  S: allRotations(BASE.S),
  Z: allRotations(BASE.Z),
  J: allRotations(BASE.J),
  L: allRotations(BASE.L),
};

export interface ActivePiece {
  readonly id: PieceId;
  readonly rot: number;
  readonly row: number;
  readonly col: number;
}

export interface Well {
  readonly cells: readonly number[];
  readonly active: ActivePiece | null;
  readonly next: PieceId;
  readonly bag: readonly PieceId[];
  readonly score: number;
  readonly lines: number;
  readonly level: number;
  readonly alive: boolean;
  readonly dropTicks: number;
  /** Steps spent on the ground during the current lock. */
  readonly lockTicks: number;
  /** Grounded moves or rotations that have already restarted this lock. */
  readonly lockResets: number;
  readonly held: PieceId | null;
  /** True after Hold, until the active piece locks. */
  readonly holdUsed: boolean;
}

export interface TetrisState {
  readonly format: "tetris-v1";
  readonly mode: "solo" | "versus";
  readonly wells: readonly Well[];
  readonly phase: "playing" | "paused" | "over";
  readonly winner: 0 | 1 | null;
  readonly rng: number;
  readonly tick: number;
}

export type TetrisAction = "left" | "right" | "rotate" | "rotateCCW" | "hard" | "hold" | "pause";

export type TetrisInput =
  | { readonly kind: "tap"; readonly player: 0 | 1; readonly action: TetrisAction }
  | { readonly kind: "held"; readonly soft: readonly [boolean, boolean] };

export interface TetrisWellFrame {
  readonly cells: readonly number[];
  readonly score: number;
  readonly lines: number;
  readonly level: number;
  readonly next: PieceId;
  readonly held: PieceId | null;
  readonly alive: boolean;
}

export interface TetrisFrame {
  readonly phase: TetrisState["phase"];
  readonly mode: TetrisState["mode"];
  readonly winner: 0 | 1 | null;
  readonly wells: readonly TetrisWellFrame[];
}

export const TETRIS_IDLE: TetrisInput = { kind: "held", soft: [false, false] };

export function gravitySteps(level: number): number {
  return Math.max(4, 48 - (Math.max(1, level) - 1) * 5);
}

interface Cell {
  readonly row: number;
  readonly col: number;
}

function cellsOf(piece: ActivePiece): Cell[] {
  const shape = SHAPES[piece.id][piece.rot & 3] ?? SHAPES[piece.id][0] ?? [];
  const cells: Cell[] = [];
  for (let row = 0; row < shape.length; row += 1) {
    const line = shape[row] ?? [];
    for (let col = 0; col < line.length; col += 1) {
      if (line[col]) cells.push({ row: piece.row + row, col: piece.col + col });
    }
  }
  return cells;
}

function fits(board: readonly number[], piece: ActivePiece): boolean {
  return cellsOf(piece).every(
    (cell) => cell.row >= 0 && cell.row < TETRIS_ROWS && cell.col >= 0 && cell.col < TETRIS_COLS && board[cell.row * TETRIS_COLS + cell.col] === 0,
  );
}

function spawnCol(id: PieceId): number {
  return id === "O" ? 4 : 3;
}

function spawnPiece(id: PieceId): ActivePiece {
  return { id, rot: 0, row: 0, col: spawnCol(id) };
}

function shuffleBag(rng: number): { readonly rng: number; readonly bag: PieceId[] } {
  const bag: PieceId[] = [...PIECE_IDS];
  let state = rng >>> 0 || 1;
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const roll = nextRng(state);
    state = roll.state;
    const j = Math.floor(roll.value * (i + 1));
    const swap = bag[i];
    bag[i] = bag[j] ?? bag[i] ?? "T";
    bag[j] = swap ?? "T";
  }
  return { rng: state, bag };
}

function drawPiece(rng: number, bag: readonly PieceId[]): { readonly rng: number; readonly bag: PieceId[]; readonly piece: PieceId } {
  let state = rng >>> 0 || 1;
  let next = bag.slice();
  if (next.length === 0) {
    const shuffled = shuffleBag(state);
    state = shuffled.rng;
    next = shuffled.bag;
  }
  const piece = next[0] ?? "T";
  return { rng: state, bag: next.slice(1), piece };
}

function emptyWell(active: PieceId, next: PieceId, bag: readonly PieceId[]): Well {
  return {
    cells: Array<number>(TETRIS_COLS * TETRIS_ROWS).fill(0),
    active: spawnPiece(active),
    next,
    bag,
    score: 0,
    lines: 0,
    level: 1,
    alive: true,
    dropTicks: 0,
    lockTicks: 0,
    lockResets: 0,
    held: null,
    holdUsed: false,
  };
}

export function tetrisPreviewRows(id: PieceId): readonly (readonly number[])[] {
  return SHAPES[id][0] ?? [];
}

function paint(well: Well): number[] {
  const cells = well.cells.slice();
  if (well.active) {
    const color = COLOR[well.active.id];
    for (const cell of cellsOf(well.active)) {
      if (cell.row >= 0 && cell.row < TETRIS_ROWS && cell.col >= 0 && cell.col < TETRIS_COLS) {
        cells[cell.row * TETRIS_COLS + cell.col] = color;
      }
    }
  }
  return cells;
}

function clearLines(board: readonly number[]): { readonly cells: number[]; readonly cleared: number } {
  const kept: number[][] = [];
  let cleared = 0;
  for (let row = 0; row < TETRIS_ROWS; row += 1) {
    const line = board.slice(row * TETRIS_COLS, (row + 1) * TETRIS_COLS);
    if (line.every((cell) => cell !== 0)) cleared += 1;
    else kept.push(line);
  }
  while (kept.length < TETRIS_ROWS) kept.unshift(Array<number>(TETRIS_COLS).fill(0));
  return { cells: kept.flat(), cleared };
}

function place(board: readonly number[], piece: ActivePiece): number[] {
  const next = board.slice();
  const color = COLOR[piece.id];
  for (const cell of cellsOf(piece)) next[cell.row * TETRIS_COLS + cell.col] = color;
  return next;
}

function addGarbage(well: Well, count: number, hole: number): Well {
  if (count <= 0 || !well.alive) return well;
  const extra: number[] = [];
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < TETRIS_COLS; col += 1) extra.push(col === hole ? 0 : GARBAGE_COLOR);
  }
  const cells = well.cells.slice(count * TETRIS_COLS).concat(extra);
  if (!well.active) return { ...well, cells };
  let moved: ActivePiece | null = null;
  for (let give = 0; give <= count; give += 1) {
    const candidate = { ...well.active, row: well.active.row - count + give };
    if (fits(cells, candidate)) {
      moved = candidate;
      break;
    }
  }
  if (!moved) return { ...well, cells, active: null, alive: false, dropTicks: 0 };
  return { ...well, cells, active: moved };
}

function lockWell(well: Well, piece: ActivePiece): { readonly well: Well; readonly cleared: number } {
  const placed = clearLines(place(well.cells, piece));
  const lines = well.lines + placed.cleared;
  const score = well.score + (LINE_SCORE[placed.cleared] ?? 0) * well.level;
  const active = spawnPiece(well.next);
  const alive = fits(placed.cells, active);
  return {
    cleared: placed.cleared,
    well: {
      ...well,
      cells: placed.cells,
      active: alive ? active : null,
      score,
      lines,
      level: 1 + Math.floor(lines / 10),
      alive,
      dropTicks: 0,
      lockTicks: 0,
      lockResets: 0,
      holdUsed: false,
    },
  };
}

function withWellRng(state: TetrisState, index: number, well: Well, cleared: number): TetrisState {
  const drawn = drawPiece(state.rng, state.wells[index]?.bag ?? well.bag);
  const fixed: Well = { ...well, next: drawn.piece, bag: drawn.bag };
  const wells = state.wells.slice();
  wells[index] = fixed;
  let rng = drawn.rng;
  if (cleared > 1 && state.mode === "versus") {
    const roll = nextRng(rng);
    rng = roll.state;
    const other = index === 0 ? 1 : 0;
    const target = wells[other];
    if (target) wells[other] = addGarbage(target, cleared - 1, Math.floor(roll.value * TETRIS_COLS));
  }
  return settle({ ...state, wells, rng });
}

function settle(state: TetrisState): TetrisState {
  if (state.phase === "paused") return state;
  if (state.mode === "solo") {
    if (state.wells[0]?.alive === false) return { ...state, phase: "over", winner: null };
    return state.phase === "over" ? { ...state, phase: "playing" } : state;
  }
  const alive = state.wells.flatMap((well, index) => (well.alive ? [index] : []));
  if (alive.length <= 1) return { ...state, phase: "over", winner: (alive[0] as 0 | 1 | undefined) ?? null };
  return state.phase === "over" ? { ...state, phase: "playing" } : state;
}

function onGround(cells: readonly number[], piece: ActivePiece): boolean {
  return !fits(cells, { ...piece, row: piece.row + 1 });
}

function noteMotion(well: Well, piece: ActivePiece): Well {
  if (!onGround(well.cells, piece)) {
    return { ...well, active: piece, lockTicks: 0, lockResets: 0 };
  }
  if (well.lockResets >= TETRIS_LOCK_RESETS) return { ...well, active: piece };
  return { ...well, active: piece, lockTicks: 0, lockResets: well.lockResets + 1 };
}

function shift(well: Well, row: number, col: number): Well {
  if (!well.active || !well.alive) return well;
  const moved = { ...well.active, row: well.active.row + row, col: well.active.col + col };
  if (!fits(well.cells, moved)) return well;
  return noteMotion(well, moved);
}

function rotate(well: Well, direction: 1 | -1): Well {
  if (!well.active || !well.alive || well.active.id === "O") return well;
  const from = well.active.rot & 3;
  const to = (from + direction + 4) & 3;
  const table = well.active.id === "I" ? I_KICKS : JLSTZ_KICKS;
  const kicks = table[`${from}>${to}`] ?? [[0, 0]];
  for (const [col, row] of kicks) {
    const moved = { ...well.active, rot: to, row: well.active.row + row, col: well.active.col + col };
    if (fits(well.cells, moved)) return noteMotion(well, moved);
  }
  return well;
}

function holdWell(state: TetrisState, index: number): TetrisState {
  const well = state.wells[index];
  if (!well?.active || !well.alive || well.holdUsed) return state;
  const current = well.active.id;
  const incoming = well.held ?? well.next;
  const spawned = spawnPiece(incoming);
  const placed = fits(well.cells, spawned);
  const swapped: Well = {
    ...well,
    active: placed ? spawned : null,
    alive: placed,
    held: current,
    holdUsed: true,
    dropTicks: 0,
    lockTicks: 0,
    lockResets: 0,
  };
  if (!placed) return settle(replaceWell(state, index, swapped));
  if (well.held == null) return withWellRng(state, index, swapped, 0);
  return replaceWell(state, index, swapped);
}

function hardDrop(state: TetrisState, index: number): TetrisState {
  const well = state.wells[index];
  if (!well?.active || !well.alive || state.phase !== "playing") return state;
  let piece = well.active;
  let distance = 0;
  while (fits(well.cells, { ...piece, row: piece.row + 1 })) {
    piece = { ...piece, row: piece.row + 1 };
    distance += 1;
  }
  const scored = { ...well, score: well.score + distance * HARD_DROP_SCORE };
  const locked = lockWell(scored, piece);
  return withWellRng(state, index, locked.well, locked.cleared);
}

function dropOne(state: TetrisState, index: number, soft: boolean): TetrisState {
  const well = state.wells[index];
  if (!well?.active || !well.alive) return state;
  const moved = { ...well.active, row: well.active.row + 1 };
  if (!fits(well.cells, moved)) return state;
  const wells = state.wells.slice();
  wells[index] = {
    ...well,
    active: moved,
    score: well.score + (soft ? SOFT_DROP_SCORE : 0),
    dropTicks: 0,
    lockTicks: 0,
    lockResets: 0,
  };
  return { ...state, wells };
}

function replaceWell(state: TetrisState, index: number, well: Well): TetrisState {
  const wells = state.wells.slice();
  wells[index] = well;
  return { ...state, wells };
}

function readOptions(options: unknown): { readonly seed: number; readonly mode: "solo" | "versus"; readonly piece?: PieceId; readonly preset?: "line" | "tetris" | "top" } {
  const record = typeof options === "object" && options !== null ? (options as Record<string, unknown>) : {};
  const seed = typeof record.seed === "number" && Number.isFinite(record.seed) ? record.seed >>> 0 || 1 : 1;
  const mode = record.mode === "versus" ? "versus" : "solo";
  const piece = PIECE_IDS.find((id) => id === record.piece);
  const preset = record.preset === "line" || record.preset === "tetris" || record.preset === "top" ? record.preset : undefined;
  return { seed, mode, piece, preset };
}

function deal(seed: number, mode: "solo" | "versus", piece?: PieceId): TetrisState {
  let rng = seed >>> 0 || 1;
  const make = (): Well => {
    const first = drawPiece(rng, []);
    rng = first.rng;
    const active = piece ?? first.piece;
    const second = drawPiece(rng, first.bag);
    rng = second.rng;
    return emptyWell(active, second.piece, second.bag);
  };
  const wells = mode === "versus" ? [make(), make()] : [make()];
  return { format: "tetris-v1", mode, wells, phase: "playing", winner: null, rng, tick: 0 };
}

function fillRow(cells: number[], row: number, emptyCols: readonly number[], color: number): void {
  for (let col = 0; col < TETRIS_COLS; col += 1) {
    cells[row * TETRIS_COLS + col] = emptyCols.includes(col) ? 0 : color;
  }
}

function applyPreset(state: TetrisState, preset: "line" | "tetris" | "top"): TetrisState {
  const wells = state.wells.map((well) => {
    const cells = well.cells.slice();
    if (preset === "top") {
      cells.fill(1);
      return { ...well, cells, active: null, alive: false, dropTicks: 0 };
    }
    if (preset === "line") {
      fillRow(cells, TETRIS_ROWS - 1, [3, 4, 5, 6], 3);
      return { ...well, cells, active: { id: "I" as const, rot: 0, row: 16, col: 3 }, dropTicks: 0 };
    }
    for (let row = 16; row < TETRIS_ROWS; row += 1) fillRow(cells, row, [5], 2);
    return { ...well, cells, active: { id: "I" as const, rot: 1, row: 10, col: 3 }, dropTicks: 0 };
  });
  return settle({ ...state, wells });
}

function isPieceId(value: unknown): value is PieceId {
  return typeof value === "string" && (PIECE_IDS as readonly string[]).includes(value);
}

function readWell(value: unknown): Well | null {
  if (typeof value !== "object" || value === null) return null;
  const well = value as Partial<Well>;
  if (
    !Array.isArray(well.cells) ||
    well.cells.length !== TETRIS_COLS * TETRIS_ROWS ||
    !well.cells.every((cell) => typeof cell === "number") ||
    !isPieceId(well.next) ||
    !Array.isArray(well.bag) ||
    !well.bag.every((piece) => isPieceId(piece)) ||
    typeof well.score !== "number" ||
    typeof well.lines !== "number" ||
    typeof well.level !== "number" ||
    typeof well.alive !== "boolean" ||
    typeof well.dropTicks !== "number"
  ) {
    return null;
  }
  if (well.held != null && !isPieceId(well.held)) return null;
  if (well.holdUsed != null && typeof well.holdUsed !== "boolean") return null;
  if (well.lockTicks != null && typeof well.lockTicks !== "number") return null;
  if (well.lockResets != null && typeof well.lockResets !== "number") return null;
  return {
    cells: well.cells,
    active: well.active ?? null,
    next: well.next,
    bag: well.bag,
    score: well.score,
    lines: well.lines,
    level: well.level,
    alive: well.alive,
    dropTicks: well.dropTicks,
    lockTicks: well.lockTicks ?? 0,
    lockResets: well.lockResets ?? 0,
    held: well.held ?? null,
    holdUsed: well.holdUsed ?? false,
  };
}

export function createTetrisEngine(): RealtimeEngine<TetrisState, TetrisInput, TetrisFrame> {
  const engine: RealtimeEngine<TetrisState, TetrisInput, TetrisFrame> = {
    id: tetrisManifest.id,
    name: tetrisManifest.name,
    stepMs: TETRIS_STEP_MS,
    initialize(options) {
      const parsed = readOptions(options);
      const dealt = deal(parsed.seed, parsed.mode, parsed.piece);
      return parsed.preset ? applyPreset(dealt, parsed.preset) : dealt;
    },
    input(state, input) {
      if (input.kind !== "tap") return state;
      if (input.action === "pause") return engine.pause(state, state.phase !== "paused");
      if (state.phase !== "playing") return state;
      const index = input.player === 1 && state.mode === "versus" ? 1 : input.player === 0 ? 0 : -1;
      if (index < 0) return state;
      const well = state.wells[index];
      if (!well?.alive) return state;
      if (input.action === "left") return replaceWell(state, index, shift(well, 0, -1));
      if (input.action === "right") return replaceWell(state, index, shift(well, 0, 1));
      if (input.action === "rotate") return replaceWell(state, index, rotate(well, 1));
      if (input.action === "rotateCCW") return replaceWell(state, index, rotate(well, -1));
      if (input.action === "hold") return holdWell(state, index);
      return hardDrop(state, index);
    },
    update(state, held) {
      if (state.phase !== "playing") return state;
      const soft = held.kind === "held" ? held.soft : [false, false];
      let next: TetrisState = { ...state, tick: state.tick + 1 };
      for (let index = 0; index < next.wells.length; index += 1) {
        const well = next.wells[index];
        if (!well?.alive || !well.active) continue;
        if (onGround(well.cells, well.active)) {
          const ticks = well.lockTicks + 1;
          if (ticks >= TETRIS_LOCK_DELAY_STEPS) {
            const locked = lockWell(well, well.active);
            next = withWellRng(next, index, locked.well, locked.cleared);
          } else {
            next = replaceWell(next, index, { ...well, lockTicks: ticks });
          }
          if (next.phase !== "playing") break;
          continue;
        }
        const ticks = well.dropTicks + 1;
        const interval = soft[index] ? SOFT_DROP_STEPS : gravitySteps(well.level);
        if (ticks < interval) {
          next = replaceWell(next, index, { ...well, dropTicks: ticks });
          continue;
        }
        next = dropOne(next, index, Boolean(soft[index]));
        if (next.phase !== "playing") break;
      }
      return next;
    },
    render(state) {
      return {
        phase: state.phase,
        mode: state.mode,
        winner: state.winner,
        wells: state.wells.map((well) => ({
          cells: paint(well),
          score: well.score,
          lines: well.lines,
          level: well.level,
          next: well.next,
          held: well.held,
          alive: well.alive,
        })),
      };
    },
    pause(state, paused) {
      if (state.phase === "over") return state;
      if (paused) return state.phase === "paused" ? state : { ...state, phase: "paused" };
      return state.phase === "paused" ? { ...state, phase: "playing" } : state;
    },
    suspended(state) {
      return state.phase !== "playing";
    },
    serialize(state) {
      return JSON.stringify(state);
    },
    deserialize(serialized) {
      const parsed: unknown = JSON.parse(serialized);
      if (typeof parsed !== "object" || parsed === null) throw new Error("Invalid tetris save");
      const state = parsed as Partial<TetrisState>;
      if (state.format !== "tetris-v1" || (state.mode !== "solo" && state.mode !== "versus")) {
        throw new Error("Invalid tetris save");
      }
      if (state.phase !== "playing" && state.phase !== "paused" && state.phase !== "over") {
        throw new Error("Invalid tetris save");
      }
      if (!Array.isArray(state.wells)) throw new Error("Invalid tetris save");
      const wells = state.wells.map((well) => readWell(well));
      if (wells.some((well) => well === null)) throw new Error("Invalid tetris save");
      if (state.mode === "solo" && state.wells.length !== 1) throw new Error("Invalid tetris save");
      if (state.mode === "versus" && state.wells.length !== 2) throw new Error("Invalid tetris save");
      if (typeof state.rng !== "number" || typeof state.tick !== "number") throw new Error("Invalid tetris save");
      const winner = state.winner === 0 || state.winner === 1 ? state.winner : null;
      return {
        format: "tetris-v1",
        mode: state.mode,
        phase: state.phase,
        winner,
        rng: state.rng,
        tick: state.tick,
        wells: wells as Well[],
      };
    },
  };
  return engine;
}
