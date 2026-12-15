import type { GameEngine, GameViewContext } from "../game/types";
import type { ImplementedRuntimeKind, PluginManifest } from "./manifest";
import { isImplementedRuntime } from "./manifest";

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
  | HiddenInfoRuntime<State, Move, ViewState>;

export function adaptEngine<State, Move, ViewState>(
  manifest: PluginManifest,
  engine: GameEngine<State, Move, ViewState>,
): GameRuntime<State, Move, ViewState> {
  if (!isImplementedRuntime(manifest.runtime)) {
    throw new Error(`Runtime "${manifest.runtime}" is not implemented`);
  }
  return adaptImplemented(manifest.runtime, manifest.id, engine);
}

function adaptImplemented<State, Move, ViewState>(
  kind: ImplementedRuntimeKind,
  id: string,
  engine: GameEngine<State, Move, ViewState>,
): GameRuntime<State, Move, ViewState> {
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
