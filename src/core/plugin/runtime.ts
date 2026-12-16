import type { GameEngine, GameViewContext } from "../game/types";
import { advanceRealtime } from "../realtime/loop";
import {
  isRealtimeEngine,
  type RealtimeClock,
  type RealtimeEngine,
  type RealtimeRuntime,
} from "../realtime/types";
import { isPuzzleEngine, type PuzzleEngine, type PuzzleRuntime } from "../puzzle/types";
import type { PluginManifest } from "./manifest";

/**
 * 回合制 adapter。`engine` 就是既有的 GameEngine，不另外要求一套方法。
 * 象棋與五子棋走這條。
 */
export interface TurnBasedRuntime<State, Move, ViewState = State> {
  readonly kind: "turn-based";
  readonly engine: GameEngine<State, Move, ViewState>;
}

/**
 * 不完全資訊 adapter。觀察入口只有 `observe`，而且必須是投影後的 view。
 * 暗棋走這條。這不是沙箱，也不表示 localStorage 裡的存檔是保密的。
 */
export interface HiddenInfoRuntime<State, Move, ViewState> {
  readonly kind: "hidden-info";
  readonly engine: GameEngine<State, Move, ViewState>;
  observe(state: State, context: GameViewContext): ViewState;
}

export type GameRuntime<State = unknown, Move = unknown, ViewState = unknown> =
  | TurnBasedRuntime<State, Move, ViewState>
  | HiddenInfoRuntime<State, Move, ViewState>
  | PuzzleRuntime<State, Move>
  | RealtimeRuntime<State, Move, ViewState>;

export interface RealtimeLoop<State, Input, Frame> extends RealtimeRuntime<State, Input, Frame> {
  advance(clock: RealtimeClock<State>, elapsedMs: number, held: Input): RealtimeClock<State>;
  pause(clock: RealtimeClock<State>): RealtimeClock<State>;
  resume(clock: RealtimeClock<State>): RealtimeClock<State>;
}

/**
 * 回合制 / 不完全資訊的包裝。
 * puzzle 不走這裡：謎題沒有 GameEngine，呼叫端要改用 adaptPuzzle。
 */
export function adaptEngine<State, Move, ViewState>(
  manifest: PluginManifest,
  engine: GameEngine<State, Move, ViewState>,
): TurnBasedRuntime<State, Move, ViewState> | HiddenInfoRuntime<State, Move, ViewState> {
  if (manifest.runtime !== "turn-based" && manifest.runtime !== "hidden-info") {
    throw new Error(`Runtime "${manifest.runtime}" does not use the board adapter`);
  }
  return adaptImplemented(manifest.runtime, manifest.id, engine);
}

/**
 * 謎題包裝。只要求 initialize / input / validate / complete（以及存檔用的序列化）。
 * 不檢查 legalMoves、回合或勝負玩家。suggest 可有可無。
 */
export function adaptPuzzle<State, Input>(
  manifest: PluginManifest,
  loaded: PuzzleEngine<State, Input> | unknown,
): PuzzleRuntime<State, Input> {
  if (manifest.runtime !== "puzzle") {
    throw new Error(`Runtime "${manifest.runtime}" is not a puzzle runtime`);
  }
  if (!isPuzzleEngine(loaded) || loaded.id !== manifest.id) {
    const found = typeof loaded === "object" && loaded !== null && "id" in loaded ? String(loaded.id) : "invalid";
    throw new Error(`Plugin "${manifest.id}" did not provide a puzzle engine (got ${found})`);
  }
  return { kind: "puzzle", engine: loaded as PuzzleEngine<State, Input> };
}

/**
 * 即時包裝。固定步長、暫停與恢復在這裡；遊戲自己提供 update / input / render。
 * ai 可有可無。不檢查 legalMoves，也不產生棋譜。
 */
export function adaptRealtime<State, Input, Frame>(
  manifest: PluginManifest,
  loaded: RealtimeEngine<State, Input, Frame> | unknown,
): RealtimeLoop<State, Input, Frame> {
  if (manifest.runtime !== "realtime") {
    throw new Error(`Runtime "${manifest.runtime}" is not a realtime runtime`);
  }
  if (!isRealtimeEngine(loaded) || loaded.id !== manifest.id) {
    const found = typeof loaded === "object" && loaded !== null && "id" in loaded ? String(loaded.id) : "invalid";
    throw new Error(`Plugin "${manifest.id}" did not provide a realtime engine (got ${found})`);
  }
  const engine = loaded as RealtimeEngine<State, Input, Frame>;
  return {
    kind: "realtime",
    engine,
    advance(clock, elapsedMs, held) {
      return advanceRealtime(engine, clock, elapsedMs, held);
    },
    pause(clock) {
      return { state: engine.pause(clock.state, true), accumulatorMs: 0 };
    },
    resume(clock) {
      return { state: engine.pause(clock.state, false), accumulatorMs: 0 };
    },
  };
}

function adaptImplemented<State, Move, ViewState>(
  kind: "turn-based" | "hidden-info",
  id: string,
  engine: GameEngine<State, Move, ViewState>,
): TurnBasedRuntime<State, Move, ViewState> | HiddenInfoRuntime<State, Move, ViewState> {
  if (kind === "turn-based") {
    return { kind: "turn-based", engine };
  }
  return {
    kind: "hidden-info",
    engine,
    observe(state, context) {
      const view = engine.projectView(state, context);
      if (Object.is(view, state)) {
        throw new Error(`Hidden-info runtime for ${id} returned the authoritative state`);
      }
      return view;
    },
  };
}
