import { describe, expect, it } from "vitest";
import { advanceRealtime } from "../../src/core/realtime/loop";
import {
  createPongEngine,
  PONG_AI_SPEED,
  PONG_H,
  PONG_IDLE,
  PONG_PADDLE_H,
  PONG_STEP_MS,
  PONG_TARGET,
  PONG_W,
  type PongState,
} from "../../src/games/pong/engine";

const engine = createPongEngine();

function withState(patch: (state: PongState) => PongState): PongState {
  const base = engine.initialize({ seed: 4, mode: "pvp" });
  return engine.deserialize(JSON.stringify(patch(JSON.parse(engine.serialize(base)) as PongState)));
}

describe("pong", () => {
  it("serves the same opening ball from the same seed and waits to launch", () => {
    const left = engine.initialize({ seed: 6, mode: "pvp" });
    const right = engine.initialize({ seed: 6, mode: "pvp" });
    expect(left.ball).toEqual(right.ball);
    expect(left.ball.vy).toBe(0);
    expect(left.ball.vx).toBeGreaterThan(0);
    expect(left.phase).toBe("ready");
    const moved = engine.update(left, { kind: "held", left: -1, right: 1 });
    expect(moved.ball).toEqual(left.ball);
    expect(moved.left.y).toBeLessThan(left.left.y);
    expect(moved.right.y).toBeGreaterThan(left.right.y);
    expect(engine.input(moved, { kind: "launch" }).phase).toBe("playing");
  });

  it("bounces off the top wall and a paddle, and scores when the ball passes a side", () => {
    const top = withState((state) => ({
      ...state,
      phase: "playing",
      ball: { ...state.ball, x: 160, y: 2, vx: 40, vy: -100 },
    }));
    expect(engine.update(top, PONG_IDLE).ball.vy).toBeGreaterThan(0);

    const hit = withState((state) => ({
      ...state,
      phase: "playing",
      left: { y: 80 },
      ball: { x: 20, y: 100, vx: -180, vy: 10, r: 4 },
    }));
    const bounced = engine.update(hit, PONG_IDLE);
    expect(bounced.ball.vx).toBeGreaterThan(0);

    const passed = withState((state) => ({
      ...state,
      phase: "playing",
      right: { y: 0 },
      ball: { x: 322, y: 150, vx: 200, vy: 0, r: 4 },
    }));
    const scored = engine.update(passed, PONG_IDLE);
    expect(scored.score).toEqual([1, 0]);
    expect(scored.phase).toBe("ready");
  });

  it("ends at seven points and lets the AI chase only on its own half", () => {
    const matchPoint = withState((state) => ({
      ...state,
      phase: "playing",
      score: [PONG_TARGET - 1, 2],
      right: { y: 0 },
      ball: { x: 322, y: 160, vx: 220, vy: 0, r: 4 },
    }));
    const over = engine.update(matchPoint, PONG_IDLE);
    expect(over.phase).toBe("over");
    expect(over.winner).toBe(0);
    expect(engine.suspended(over)).toBe(true);
    expect(engine.pause(over, false)).toBe(over);

    const chasing = withState((state) => ({
      ...state,
      mode: "pve",
      phase: "playing",
      ball: { x: PONG_W * 0.75, y: 20, vx: 40, vy: 0, r: 4 },
      right: { y: (PONG_H - PONG_PADDLE_H) / 2 },
    }));
    const aim = engine.ai?.(chasing, PONG_IDLE);
    expect(aim).toMatchObject({ right: -1 });
    let clock = { state: chasing, accumulatorMs: 0 };
    for (let i = 0; i < 15; i += 1) clock = advanceRealtime(engine, clock, PONG_STEP_MS, PONG_IDLE);
    expect(clock.state.right.y).toBeLessThan(chasing.right.y);

    const waiting = withState((state) => ({
      ...state,
      mode: "pve",
      phase: "playing",
      ball: { x: 40, y: 20, vx: -40, vy: 0, r: 4 },
    }));
    expect(engine.ai?.(waiting, PONG_IDLE)).toMatchObject({ right: 0 });
    const stepped = engine.update(waiting, engine.ai?.(waiting, PONG_IDLE) ?? PONG_IDLE);
    expect(stepped.right.y).toBe(waiting.right.y);
    expect(PONG_AI_SPEED).toBeLessThan(180);
  });

  it("pauses a rally and restores it", () => {
    let state = engine.input(engine.initialize({ seed: 8, mode: "pvp" }), { kind: "launch" });
    const x = state.ball.x;
    state = engine.input(state, { kind: "pause" });
    expect(engine.suspended(state)).toBe(true);
    expect(engine.update(state, { kind: "held", left: 1, right: 1 }).ball.x).toBe(x);
    state = engine.pause(state, false);
    expect(state.phase).toBe("playing");
    expect(engine.update(state, PONG_IDLE).ball.x).not.toBe(x);
    expect(engine.deserialize(engine.serialize(state)).score).toEqual(state.score);
  });
});
