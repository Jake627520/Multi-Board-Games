import type { GameId } from "../game/types";

/**
 * Result of checking a puzzle position.
 * `ok` means the position does not break that puzzle's constraints.
 * A position can be ok and still unfinished.
 */
export interface PuzzleValidation {
  readonly ok: boolean;
  readonly message?: string;
}

/**
 * One puzzle's own engine.
 *
 * The loop is initialize → input → validate → complete.
 * `suggest` is optional: a game that has no assistant simply omits it.
 * This is not a GameEngine. There is no legalMoves(), current player, or PvP turn.
 * serialize / deserialize persist this engine's own state. They do not produce
 * a board-game save envelope and they are not replay.
 */
export interface PuzzleEngine<State, Input> {
  readonly id: GameId;
  readonly name: string;
  initialize(options?: unknown): State;
  input(state: State, input: Input): State;
  validate(state: State): PuzzleValidation;
  complete(state: State): boolean;
  suggest?(state: State): Input | null;
  serialize(state: State): string;
  deserialize(serialized: string): State;
}

/** Platform wrapper. The game does not implement this; the registry builds it. */
export interface PuzzleRuntime<State = unknown, Input = unknown> {
  readonly kind: "puzzle";
  readonly engine: PuzzleEngine<State, Input>;
}

export function isPuzzleEngine(value: unknown): value is PuzzleEngine<unknown, unknown> {
  if (typeof value !== "object" || value === null) return false;
  const engine = value as Partial<PuzzleEngine<unknown, unknown>>;
  return (
    typeof engine.id === "string" &&
    typeof engine.name === "string" &&
    typeof engine.initialize === "function" &&
    typeof engine.input === "function" &&
    typeof engine.validate === "function" &&
    typeof engine.complete === "function" &&
    typeof engine.serialize === "function" &&
    typeof engine.deserialize === "function"
  );
}
