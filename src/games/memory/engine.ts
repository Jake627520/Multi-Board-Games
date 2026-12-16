import type { PuzzleEngine, PuzzleValidation } from "../../core/puzzle/types";
import { nextRng } from "../../core/puzzle/random";
import { memoryManifest } from "./manifest";

export const MEMORY_SYMBOLS = ["梅", "蘭", "竹", "菊", "松", "柏", "楓", "荷", "桃", "李", "杏", "梨", "柳", "槐", "桐", "杉", "榕", "桂"] as const;

export type MemorySize = "intro" | "small" | "classic" | "large";
export type MemoryMode = "solo" | "two";

export const MEMORY_SIZES: Record<MemorySize, { readonly pairs: number; readonly cols: number }> = {
  intro: { pairs: 2, cols: 2 },
  small: { pairs: 6, cols: 4 },
  classic: { pairs: 8, cols: 4 },
  large: { pairs: 18, cols: 6 },
};

export interface MemoryCard {
  readonly symbol: string;
  readonly face: "down" | "up" | "matched";
}

export interface MemoryState {
  readonly mode: MemoryMode;
  readonly size: MemorySize;
  readonly cols: number;
  readonly cards: readonly MemoryCard[];
  readonly opened: readonly number[];
  readonly phase: "choose" | "mismatch";
  readonly turn: 0 | 1;
  readonly scores: readonly [number, number];
  readonly moves: number;
  readonly startedAt: number | null;
  readonly finishedAt: number | null;
  readonly seed: number;
}

export type MemoryInput =
  | { readonly type: "flip"; readonly index: number; readonly now?: number }
  | { readonly type: "resolve"; readonly now?: number }
  | { readonly type: "restart"; readonly mode?: MemoryMode; readonly size?: MemorySize; readonly seed?: number; readonly now?: number };

interface MemoryOptions {
  readonly seed?: number;
  readonly mode?: MemoryMode;
  readonly size?: MemorySize;
  readonly now?: number;
}

function readOptions(options: unknown): MemoryOptions {
  if (typeof options !== "object" || options === null) return {};
  return options as MemoryOptions;
}

function shuffle<T>(items: readonly T[], rng: number): { readonly items: T[]; readonly rng: number } {
  const next = items.slice();
  let state = rng;
  for (let index = next.length - 1; index > 0; index -= 1) {
    const roll = nextRng(state);
    state = roll.state;
    const swap = Math.floor(roll.value * (index + 1));
    const current = next[index] as T;
    next[index] = next[swap] as T;
    next[swap] = current;
  }
  return { items: next, rng: state };
}

function deal(size: MemorySize, seed: number): MemoryCard[] {
  const spec = MEMORY_SIZES[size];
  const symbols = MEMORY_SYMBOLS.slice(0, spec.pairs);
  const deck = symbols.flatMap((symbol) => [
    { symbol, face: "down" as const },
    { symbol, face: "down" as const },
  ]);
  return shuffle(deck, seed).items;
}

function createFresh(options: MemoryOptions): MemoryState {
  const size = options.size ?? "classic";
  const mode = options.mode === "two" ? "two" : "solo";
  const seed = typeof options.seed === "number" ? options.seed >>> 0 || 1 : 1;
  return {
    mode,
    size,
    cols: MEMORY_SIZES[size].cols,
    cards: deal(size, seed),
    opened: [],
    phase: "choose",
    turn: 0,
    scores: [0, 0],
    moves: 0,
    startedAt: null,
    finishedAt: null,
    seed,
  };
}

export function createMemoryEngine(): PuzzleEngine<MemoryState, MemoryInput> {
  return {
    id: memoryManifest.id,
    name: memoryManifest.name,
    initialize(options) {
      const read = readOptions(options);
      return createFresh({ ...read, mode: read.mode === "two" ? "two" : "solo" });
    },
    input(state, input) {
      if (input.type === "restart") {
        return createFresh({
          mode: input.mode ?? state.mode,
          size: input.size ?? state.size,
          seed: input.seed ?? state.seed + 1,
          now: input.now,
        });
      }
      if (state.cards.every((card) => card.face === "matched")) return state;
      const now = typeof input === "object" && "now" in input && typeof input.now === "number" ? input.now : Date.now();
      if (input.type === "resolve") {
        if (state.phase !== "mismatch") return state;
        const cards = state.cards.map((card, index) =>
          state.opened.includes(index) ? { ...card, face: "down" as const } : card,
        );
        const turn = state.mode === "two" ? ((state.turn === 0 ? 1 : 0) as 0 | 1) : state.turn;
        return { ...state, cards, opened: [], phase: "choose", turn };
      }
      if (input.index < 0 || input.index >= state.cards.length) return state;
      const chosen = state.cards[input.index];
      if (!chosen || chosen.face !== "down") {
        if (state.phase === "mismatch") return thisResolve(state);
        return state;
      }
      let working = state;
      if (state.phase === "mismatch") working = thisResolve(state);
      const cards = working.cards.map((card, index) => (index === input.index ? { ...card, face: "up" as const } : card));
      const opened = [...working.opened, input.index];
      const startedAt = working.startedAt ?? now;
      if (opened.length < 2) {
        return { ...working, cards, opened, startedAt, phase: "choose" };
      }
      const first = cards[opened[0] ?? 0];
      const second = cards[opened[1] ?? 0];
      const moves = working.moves + 1;
      if (first && second && first.symbol === second.symbol) {
        const matched = cards.map((card, index) => (opened.includes(index) ? { ...card, face: "matched" as const } : card));
        const scores: [number, number] = [working.scores[0], working.scores[1]];
        scores[working.turn] += 1;
        const done = matched.every((card) => card.face === "matched");
        return {
          ...working,
          cards: matched,
          opened: [],
          phase: "choose",
          scores,
          moves,
          startedAt,
          finishedAt: done ? now : null,
        };
      }
      return { ...working, cards, opened, phase: "mismatch", moves, startedAt };
    },
    validate(state): PuzzleValidation {
      if (state.finishedAt !== null) {
        if (state.mode === "solo") return { ok: true, message: `完成，${state.moves} 步。` };
        const [left, right] = state.scores;
        if (left === right) return { ok: true, message: `平手，${left} : ${right}。` };
        const winner = left > right ? "甲" : "乙";
        return { ok: true, message: `${winner}勝，${left} : ${right}。` };
      }
      if (state.phase === "mismatch") return { ok: true, message: "這兩張不相同。" };
      return { ok: true };
    },
    complete(state) {
      return state.cards.every((card) => card.face === "matched");
    },
    serialize(state) {
      return JSON.stringify(state);
    },
    deserialize(serialized) {
      const parsed: unknown = JSON.parse(serialized);
      if (typeof parsed !== "object" || parsed === null) throw new Error("Invalid Memory save");
      const state = parsed as Partial<MemoryState>;
      if (!Array.isArray(state.cards) || state.cards.length < 2) throw new Error("Invalid Memory save");
      return state as MemoryState;
    },
  };
}

function thisResolve(state: MemoryState): MemoryState {
  const cards = state.cards.map((card, index) => (state.opened.includes(index) ? { ...card, face: "down" as const } : card));
  const turn = state.mode === "two" ? ((state.turn === 0 ? 1 : 0) as 0 | 1) : state.turn;
  return { ...state, cards, opened: [], phase: "choose", turn };
}
