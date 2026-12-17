import { useCallback, useEffect, useRef, useState } from "react";
import type { PuzzleEngine } from "../../core/puzzle/types";
import { clearPuzzleSave, readPuzzleSave, writePuzzleSave } from "../../core/puzzle/storage";
import { playSound } from "../sound/sound-manager";

/**
 * Holds one puzzle's state in the board, and writes a puzzle save.
 * It does not open a GameSession, and it does not write mbg-save or mbg-autosave.
 */
export function usePuzzleSession<State, Input>(options: {
  readonly engine: PuzzleEngine<State, Input>;
  readonly createInitial: () => State;
  readonly started: (state: State) => boolean;
  readonly onProgressChange?: (inProgress: boolean) => void;
}): {
  readonly state: State;
  readonly commit: (next: State) => void;
  readonly restart: (next: State) => void;
  readonly getState: () => State;
} {
  const { engine, createInitial, started, onProgressChange } = options;
  const [state, setState] = useState<State>(() => {
    const saved = readPuzzleSave(engine.id);
    if (saved) {
      try {
        return engine.deserialize(saved.state);
      } catch {
        clearPuzzleSave(engine.id);
      }
    }
    return createInitial();
  });
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const playing = started(state) && !engine.complete(state);
    onProgressChange?.(playing);
    if (!started(state)) {
      clearPuzzleSave(engine.id);
      return;
    }
    writePuzzleSave(engine.id, engine.serialize(state), {
      started: true,
      completed: engine.complete(state),
    });
  }, [engine, onProgressChange, started, state]);

  const commit = useCallback((next: State) => {
    const previous = stateRef.current;
    stateRef.current = next;
    setState(next);
    if (previous === next) return;
    if (!engine.complete(previous) && engine.complete(next)) playSound("win");
    else playSound(engine.id === "memory" ? "flip" : "click");
  }, [engine]);

  const getState = useCallback(() => stateRef.current, []);

  const restart = useCallback(
    (next: State) => {
      clearPuzzleSave(engine.id);
      stateRef.current = next;
      setState(next);
    },
    [engine.id],
  );

  return { state, commit, restart, getState };
}
