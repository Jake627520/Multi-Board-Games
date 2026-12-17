import type { GameId } from "../game/types";

/**
 * One arcade game's own engine.
 *
 * The loop is input (discrete) and update (one fixed step). render returns a
 * drawing model and does not touch the DOM. pause is the lifecycle switch.
 * ai is optional: a game with no opponent omits it.
 *
 * This is not a GameEngine and not a PuzzleEngine. There is no legalMoves(),
 * no board-game save envelope, and no replay.
 */
export interface RealtimeEngine<State, Input, Frame> {
  readonly id: GameId;
  readonly name: string;
  /** Fixed simulation step, in milliseconds. Must be a positive finite number. */
  readonly stepMs: number;
  initialize(options?: unknown): State;
  input(state: State, input: Input): State;
  update(state: State, held: Input): State;
  render(state: State): Frame;
  pause(state: State, paused: boolean): State;
  /** True when the clock must not advance: paused, lost, or won. */
  suspended(state: State): boolean;
  /**
   * Optional opponent. Returns the input update should see for this step.
   * The runtime calls it. update itself does not call it again.
   */
  ai?(state: State, held: Input): Input;
  serialize(state: State): string;
  deserialize(serialized: string): State;
}

/** Platform wrapper. The game does not implement this; the registry builds it. */
export interface RealtimeRuntime<State = unknown, Input = unknown, Frame = unknown> {
  readonly kind: "realtime";
  readonly engine: RealtimeEngine<State, Input, Frame>;
}

export interface RealtimeClock<State> {
  readonly state: State;
  readonly accumulatorMs: number;
}

export function isRealtimeEngine(value: unknown): value is RealtimeEngine<unknown, unknown, unknown> {
  if (typeof value !== "object" || value === null) return false;
  const engine = value as Partial<RealtimeEngine<unknown, unknown, unknown>>;
  return (
    typeof engine.id === "string" &&
    typeof engine.name === "string" &&
    typeof engine.stepMs === "number" &&
    Number.isFinite(engine.stepMs) &&
    engine.stepMs > 0 &&
    typeof engine.initialize === "function" &&
    typeof engine.input === "function" &&
    typeof engine.update === "function" &&
    typeof engine.render === "function" &&
    typeof engine.pause === "function" &&
    typeof engine.suspended === "function" &&
    typeof engine.serialize === "function" &&
    typeof engine.deserialize === "function"
  );
}
