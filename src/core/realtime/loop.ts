import type { RealtimeClock, RealtimeEngine } from "./types";

/**
 * A late frame simulates at most this many steps, then drops the rest.
 * Pause and game-over also drop accumulated time, so resume does not fast-forward.
 */
export const MAX_CATCHUP_STEPS = 5;

export function advanceRealtime<State, Input, Frame>(
  engine: RealtimeEngine<State, Input, Frame>,
  clock: RealtimeClock<State>,
  elapsedMs: number,
  held: Input,
): RealtimeClock<State> {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return clock;
  if (engine.suspended(clock.state)) {
    return clock.accumulatorMs === 0 ? clock : { state: clock.state, accumulatorMs: 0 };
  }
  const step = engine.stepMs;
  const capped = Math.min(elapsedMs, step * MAX_CATCHUP_STEPS);
  let accumulator = clock.accumulatorMs + capped;
  let state = clock.state;
  let steps = 0;
  while (accumulator >= step && steps < MAX_CATCHUP_STEPS && !engine.suspended(state)) {
    const sampled = engine.ai ? engine.ai(state, held) : held;
    state = engine.update(state, sampled);
    accumulator -= step;
    steps += 1;
  }
  if (engine.suspended(state) || accumulator < 0) accumulator = 0;
  else if (accumulator > step) accumulator = step;
  return { state, accumulatorMs: accumulator };
}
