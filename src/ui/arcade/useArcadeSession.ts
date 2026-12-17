import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { advanceRealtime } from "../../core/realtime/loop";
import { clearArcadeSave, readArcadeSave, readArcadeStats, writeArcadeSave, writeArcadeStats } from "../../core/realtime/storage";
import type { RealtimeEngine } from "../../core/realtime/types";

export interface ArcadeMarkers {
  readonly phase: string;
  readonly score: string;
  readonly detail: string;
  readonly mode: string;
}

/**
 * Fixed-step loop for one arcade board.
 * The canvas is painted every frame. React state updates when the visible
 * score, phase, or mode changes, so a running game does not re-render the shell at 60Hz.
 */
export function useArcadeSession<State, Input>(options: {
  readonly engine: RealtimeEngine<State, Input, unknown>;
  readonly createInitial: () => State;
  readonly heldRef: RefObject<Input>;
  readonly started: (state: State) => boolean;
  readonly completed: (state: State) => boolean;
  readonly resultOf: (state: State) => { readonly won: boolean; readonly score: number };
  readonly markers: (state: State) => ArcadeMarkers;
  readonly draw: (canvas: HTMLCanvasElement, state: State) => void;
  readonly onProgressChange?: (inProgress: boolean) => void;
  /** Called when the simulated state object changes, including frames that do not re-render. */
  readonly onStep?: (previous: State, next: State) => void;
  readonly rootRef: RefObject<HTMLElement | null>;
  readonly canvasRef: RefObject<HTMLCanvasElement | null>;
}): {
  readonly state: State;
  readonly apply: (input: Input) => void;
  readonly restart: (next: State) => void;
} {
  const { engine } = options;
  const [state, setState] = useState(options.createInitial);
  const [crash, setCrash] = useState<Error | null>(null);
  const clockRef = useRef({ state, accumulatorMs: 0 });
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const notedPlay = useRef(false);
  const notedWin = useRef(false);
  const initialStarted = useRef<boolean | null>(null);

  const persist = useCallback((current: State) => {
    const opts = optionsRef.current;
    const playing = opts.started(current);
    const done = opts.completed(current);
    opts.onProgressChange?.(playing && !done);
    if (!playing && !done) {
      clearArcadeSave(opts.engine.id);
      return;
    }
    writeArcadeSave(opts.engine.id, opts.engine.serialize(current), { started: playing, completed: done });
    if (initialStarted.current === null) initialStarted.current = playing;
    const result = opts.resultOf(current);
    const stats = readArcadeStats(opts.engine.id);
    let plays = stats.plays;
    let wins = stats.wins;
    if (playing && initialStarted.current === false && !notedPlay.current) {
      notedPlay.current = true;
      plays += 1;
    }
    if (done && result.won && !notedWin.current) {
      notedWin.current = true;
      wins += 1;
    }
    const bestScore = Math.max(stats.bestScore ?? 0, result.score);
    if (plays !== stats.plays || wins !== stats.wins || bestScore !== (stats.bestScore ?? 0)) {
      writeArcadeStats({ ...stats, plays, wins, bestScore });
    }
  }, []);

  const writeMarkers = (current: State) => {
    const opts = optionsRef.current;
    const root = opts.rootRef.current;
    if (!root) return;
    const markers = opts.markers(current);
    root.dataset.phase = markers.phase;
    root.dataset.score = markers.score;
    root.dataset.detail = markers.detail;
    root.dataset.mode = markers.mode;
  };

  const paint = useCallback((current: State, push: boolean) => {
    const opts = optionsRef.current;
    clockRef.current = { state: current, accumulatorMs: clockRef.current.accumulatorMs };
    const canvas = opts.canvasRef.current;
    if (canvas) opts.draw(canvas, current);
    writeMarkers(current);
    if (push) setState(current);
  }, []);

  // data-phase is not in the shell's JSX. Publish it in the commit, before a
  // test can observe the board element without the attribute. The passive
  // loop below keeps detail fresh between those commits.
  useLayoutEffect(() => {
    writeMarkers(state);
  }, [state]);

  const apply = useCallback(
    (input: Input) => {
      const previous = clockRef.current.state;
      const next = optionsRef.current.engine.input(previous, input);
      paint(next, true);
      persist(next);
      if (next !== previous) optionsRef.current.onStep?.(previous, next);
    },
    [paint, persist],
  );

  const restart = useCallback(
    (next: State) => {
      notedPlay.current = false;
      notedWin.current = false;
      initialStarted.current = false;
      clearArcadeSave(optionsRef.current.engine.id);
      clockRef.current = { state: next, accumulatorMs: 0 };
      paint(next, true);
      persist(next);
    },
    [paint, persist],
  );

  useEffect(() => {
    paint(clockRef.current.state, false);
    persist(clockRef.current.state);
    let raf = 0;
    let stopped = false;
    let last = performance.now();
    const tick = (now: number) => {
      if (stopped) return;
      const elapsed = Math.min(250, Math.max(0, now - last));
      last = now;
      try {
        const opts = optionsRef.current;
        const held = opts.heldRef.current;
        const previous = clockRef.current.state;
        if (held) {
          clockRef.current = advanceRealtime(opts.engine, clockRef.current, elapsed, held);
        }
        if (clockRef.current.state !== previous) opts.onStep?.(previous, clockRef.current.state);
        const before = opts.rootRef.current
          ? `${opts.rootRef.current.dataset.phase}|${opts.rootRef.current.dataset.score}|${opts.rootRef.current.dataset.mode}`
          : "";
        paint(clockRef.current.state, false);
        const after = opts.markers(clockRef.current.state);
        const nextSig = `${after.phase}|${after.score}|${after.mode}`;
        if (before !== nextSig) {
          setState(clockRef.current.state);
          persist(clockRef.current.state);
        }
      } catch (error) {
        stopped = true;
        setCrash(error instanceof Error ? error : new Error("Arcade loop failed"));
      }
      if (!stopped) raf = requestAnimationFrame(tick);
    };
    if (typeof requestAnimationFrame === "function") raf = requestAnimationFrame(tick);
    return () => {
      stopped = true;
      if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(raf);
      persist(clockRef.current.state);
    };
  }, [engine, paint, persist]);

  if (crash) throw crash;
  return { state, apply, restart };
}

export function readFreshOrSaved<State>(engine: RealtimeEngine<State, unknown, unknown>, fresh: () => State): State {
  const saved = readArcadeSave(engine.id);
  if (saved && !saved.completed) {
    try {
      return engine.deserialize(saved.state);
    } catch {
      clearArcadeSave(engine.id);
    }
  }
  return fresh();
}
