import type { RealtimeEngine } from "../../core/realtime/types";
import { nextRng } from "../../core/realtime/random";
import { snakeManifest } from "./manifest";

export const SNAKE_COLS = 20;
export const SNAKE_ROWS = 16;
export const SNAKE_STEP_MS = 16;
export const SNAKE_BASE_EVERY = 8;
export const SNAKE_MIN_EVERY = 3;

export type Direction = "up" | "down" | "left" | "right";

export interface GridCell {
  readonly row: number;
  readonly col: number;
}

export interface SnakeBody {
  readonly cells: readonly GridCell[];
  readonly dir: Direction;
  readonly queued: Direction;
  readonly alive: boolean;
  readonly score: number;
  readonly grow: number;
}

export interface SnakeState {
  readonly format: "snake-v1";
  readonly mode: "solo" | "versus";
  readonly snakes: readonly SnakeBody[];
  readonly food: GridCell | null;
  readonly phase: "playing" | "paused" | "over";
  readonly moveEvery: number;
  readonly ticks: number;
  readonly foods: number;
  readonly rng: number;
  readonly winner: 0 | 1 | null;
}

export type SnakeInput =
  | { readonly kind: "turn"; readonly player: 0 | 1; readonly dir: Direction }
  | { readonly kind: "pause" }
  | { readonly kind: "held" };

export interface SnakeFrame {
  readonly phase: SnakeState["phase"];
  readonly mode: SnakeState["mode"];
  readonly cols: number;
  readonly rows: number;
  readonly food: GridCell | null;
  readonly winner: 0 | 1 | null;
  readonly moveEvery: number;
  readonly snakes: readonly {
    readonly cells: readonly GridCell[];
    readonly dir: Direction;
    readonly alive: boolean;
    readonly score: number;
  }[];
}

const OPPOSITE: Record<Direction, Direction> = { up: "down", down: "up", left: "right", right: "left" };

function stepCell(cell: GridCell, dir: Direction): GridCell {
  if (dir === "up") return { row: cell.row - 1, col: cell.col };
  if (dir === "down") return { row: cell.row + 1, col: cell.col };
  if (dir === "left") return { row: cell.row, col: cell.col - 1 };
  return { row: cell.row, col: cell.col + 1 };
}

function keyOf(cell: GridCell): string {
  return `${cell.row},${cell.col}`;
}

function interval(foods: number): number {
  return Math.max(SNAKE_MIN_EVERY, SNAKE_BASE_EVERY - foods);
}

function snakeAt(row: number, col: number, dir: Direction): SnakeBody {
  const cells = [0, 1, 2].map((offset) => {
    if (dir === "right") return { row, col: col - offset };
    if (dir === "left") return { row, col: col + offset };
    if (dir === "down") return { row: row - offset, col };
    return { row: row + offset, col };
  });
  return { cells, dir, queued: dir, alive: true, score: 0, grow: 0 };
}

function placeFood(snakes: readonly SnakeBody[], rng: number, avoid: GridCell | null): { readonly food: GridCell | null; readonly rng: number } {
  const taken = new Set<string>();
  if (avoid) taken.add(keyOf(avoid));
  for (const snake of snakes) {
    if (!snake.alive) continue;
    for (const cell of snake.cells) taken.add(keyOf(cell));
  }
  const open: GridCell[] = [];
  for (let row = 0; row < SNAKE_ROWS; row += 1) {
    for (let col = 0; col < SNAKE_COLS; col += 1) {
      const cell = { row, col };
      if (!taken.has(keyOf(cell))) open.push(cell);
    }
  }
  if (open.length === 0) return { food: null, rng };
  const roll = nextRng(rng >>> 0 || 1);
  return { food: open[Math.floor(roll.value * open.length)] ?? open[0] ?? null, rng: roll.state };
}

function settle(state: SnakeState): SnakeState {
  if (state.phase === "paused") return state;
  const alive = state.snakes.flatMap((snake, index) => (snake.alive ? [index] : []));
  if (state.mode === "solo") {
    if (alive.length === 0) return { ...state, phase: "over", winner: null };
    return state;
  }
  if (alive.length <= 1) return { ...state, phase: "over", winner: (alive[0] as 0 | 1 | undefined) ?? null };
  return state;
}

function readOptions(options: unknown): { readonly seed: number; readonly mode: "solo" | "versus"; readonly preset?: "bite" } {
  const record = typeof options === "object" && options !== null ? (options as Record<string, unknown>) : {};
  const seed = typeof record.seed === "number" && Number.isFinite(record.seed) ? record.seed >>> 0 || 1 : 1;
  return { seed, mode: record.mode === "versus" ? "versus" : "solo", preset: record.preset === "bite" ? "bite" : undefined };
}

function isDir(value: unknown): value is Direction {
  return value === "up" || value === "down" || value === "left" || value === "right";
}

function isCell(value: unknown): value is GridCell {
  if (typeof value !== "object" || value === null) return false;
  const cell = value as Partial<GridCell>;
  return typeof cell.row === "number" && typeof cell.col === "number";
}

function isSnake(value: unknown): value is SnakeBody {
  if (typeof value !== "object" || value === null) return false;
  const snake = value as Partial<SnakeBody>;
  return (
    Array.isArray(snake.cells) &&
    snake.cells.length > 0 &&
    snake.cells.every((cell) => isCell(cell)) &&
    isDir(snake.dir) &&
    isDir(snake.queued) &&
    typeof snake.alive === "boolean" &&
    typeof snake.score === "number" &&
    typeof snake.grow === "number"
  );
}

export function createSnakeEngine(): RealtimeEngine<SnakeState, SnakeInput, SnakeFrame> {
  const engine: RealtimeEngine<SnakeState, SnakeInput, SnakeFrame> = {
    id: snakeManifest.id,
    name: snakeManifest.name,
    stepMs: SNAKE_STEP_MS,
    initialize(options) {
      const parsed = readOptions(options);
      const snakes =
        parsed.mode === "versus"
          ? [snakeAt(8, 3, "right"), snakeAt(8, 16, "left")]
          : [snakeAt(8, 3, "right")];
      const food = parsed.preset === "bite" ? { row: 8, col: 4 } : { row: 8, col: 10 };
      return {
        format: "snake-v1",
        mode: parsed.mode,
        snakes,
        food,
        phase: "playing",
        moveEvery: SNAKE_BASE_EVERY,
        ticks: 0,
        foods: 0,
        rng: parsed.seed,
        winner: null,
      };
    },
    input(state, input) {
      if (input.kind === "pause") return engine.pause(state, state.phase !== "paused");
      if (input.kind !== "turn" || state.phase !== "playing") return state;
      const index = input.player === 1 && state.mode === "versus" ? 1 : input.player === 0 ? 0 : -1;
      const snake = index >= 0 ? state.snakes[index] : undefined;
      if (!snake?.alive || OPPOSITE[snake.dir] === input.dir) return state;
      const snakes = state.snakes.slice();
      snakes[index] = { ...snake, queued: input.dir };
      return { ...state, snakes };
    },
    update(state, _held) {
      if (state.phase !== "playing") return state;
      const ticks = state.ticks + 1;
      if (ticks < state.moveEvery) return { ...state, ticks };
      const plans = state.snakes.map((snake) => {
        if (!snake.alive) return { snake, head: snake.cells[0] ?? { row: 0, col: 0 }, dir: snake.dir, growing: false, eats: false };
        const dir = OPPOSITE[snake.dir] === snake.queued ? snake.dir : snake.queued;
        const head = stepCell(snake.cells[0] ?? { row: 0, col: 0 }, dir);
        const eats = state.food !== null && head.row === state.food.row && head.col === state.food.col;
        return { snake, head, dir, growing: eats || snake.grow > 0, eats };
      });
      const blocked = new Set<string>();
      state.snakes.forEach((snake, index) => {
        if (!snake.alive) return;
        const plan = plans[index];
        const body = plan?.growing ? snake.cells : snake.cells.slice(0, -1);
        for (const cell of body) blocked.add(keyOf(cell));
      });
      const landed = new Map<string, number[]>();
      const dead = plans.map(() => false);
      plans.forEach((plan, index) => {
        if (!plan.snake.alive) {
          dead[index] = true;
          return;
        }
        const inside = plan.head.row >= 0 && plan.head.row < SNAKE_ROWS && plan.head.col >= 0 && plan.head.col < SNAKE_COLS;
        if (!inside || blocked.has(keyOf(plan.head))) dead[index] = true;
        const bucket = landed.get(keyOf(plan.head)) ?? [];
        bucket.push(index);
        landed.set(keyOf(plan.head), bucket);
      });
      for (const indexes of landed.values()) {
        const living = indexes.filter((index) => plans[index]?.snake.alive);
        if (living.length > 1) for (const index of living) dead[index] = true;
      }
      let foods = state.foods;
      let rng = state.rng;
      let food = state.food;
      let ate = false;
      const snakes = plans.map((plan, index) => {
        if (dead[index] || !plan.snake.alive) return { ...plan.snake, alive: false };
        const cells = [plan.head, ...(plan.growing ? plan.snake.cells : plan.snake.cells.slice(0, -1))];
        const score = plan.snake.score + (plan.eats ? 1 : 0);
        if (plan.eats) {
          foods += 1;
          ate = true;
        }
        return {
          ...plan.snake,
          cells,
          dir: plan.dir,
          queued: plan.dir,
          score,
          grow: plan.eats ? plan.snake.grow : Math.max(0, plan.snake.grow - 1),
        };
      });
      if (ate) {
        const placed = placeFood(snakes, rng, null);
        food = placed.food;
        rng = placed.rng;
      }
      return settle({
        ...state,
        snakes,
        food,
        foods,
        rng,
        ticks: 0,
        moveEvery: interval(foods),
      });
    },
    render(state) {
      return {
        phase: state.phase,
        mode: state.mode,
        cols: SNAKE_COLS,
        rows: SNAKE_ROWS,
        food: state.food,
        winner: state.winner,
        moveEvery: state.moveEvery,
        snakes: state.snakes.map((snake) => ({
          cells: snake.alive ? snake.cells : [],
          dir: snake.dir,
          alive: snake.alive,
          score: snake.score,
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
      if (typeof parsed !== "object" || parsed === null) throw new Error("Invalid snake save");
      const state = parsed as Partial<SnakeState>;
      if (state.format !== "snake-v1" || (state.mode !== "solo" && state.mode !== "versus")) throw new Error("Invalid snake save");
      if (state.phase !== "playing" && state.phase !== "paused" && state.phase !== "over") throw new Error("Invalid snake save");
      if (!Array.isArray(state.snakes) || !state.snakes.every((snake) => isSnake(snake))) throw new Error("Invalid snake save");
      if ((state.mode === "solo" && state.snakes.length !== 1) || (state.mode === "versus" && state.snakes.length !== 2)) {
        throw new Error("Invalid snake save");
      }
      if (state.food !== null && !isCell(state.food)) throw new Error("Invalid snake save");
      if (typeof state.moveEvery !== "number" || typeof state.ticks !== "number" || typeof state.rng !== "number") {
        throw new Error("Invalid snake save");
      }
      return state as SnakeState;
    },
  };
  return engine;
}
