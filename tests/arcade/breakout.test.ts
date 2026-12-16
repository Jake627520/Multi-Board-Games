import { describe, expect, it } from "vitest";
import { advanceRealtime } from "../../src/core/realtime/loop";
import {
  BALL_R,
  BREAKOUT_H,
  BREAKOUT_STEP_MS,
  BREAKOUT_W,
  createBreakoutEngine,
  type BreakoutState,
} from "../../src/games/breakout/engine";

const engine = createBreakoutEngine();
const still = { kind: "held", dir: 0 } as const;

function withState(patch: (state: BreakoutState) => BreakoutState): BreakoutState {
  const base = engine.initialize();
  return engine.deserialize(JSON.stringify(patch(JSON.parse(engine.serialize(base)) as BreakoutState)));
}

describe("breakout", () => {
  it("sticks the ball to the paddle until launch, then bounces off a side wall", () => {
    let state = engine.initialize();
    expect(state.phase).toBe("ready");
    expect(state.lives).toBe(3);
    expect(state.level).toBe(1);
    expect(state.bricks.filter((brick) => brick.alive)).toHaveLength(32);
    const x = state.ball.x;
    state = engine.update(state, { kind: "held", dir: 1 });
    expect(state.ball.x).toBeGreaterThan(x);
    expect(state.ball.x).toBeCloseTo(state.paddle.x + state.paddle.w / 2, 5);
    state = engine.input(state, { kind: "launch" });
    expect(state.phase).toBe("playing");

    const walled = withState((current) => ({
      ...current,
      phase: "playing",
      ball: { ...current.ball, x: BALL_R + 0.2, y: 150, vx: -120, vy: -20 },
    }));
    const bounced = engine.update(walled, still);
    expect(bounced.ball.vx).toBeGreaterThan(0);
    expect(bounced.ball.x).toBeGreaterThanOrEqual(BALL_R);
  });

  it("scores when the ball hits a brick and reflects off the paddle", () => {
    const aimed = withState((current) => ({
      ...current,
      phase: "playing",
      bricks: [{ x: 100, y: 40, w: 28, h: 12, hp: 1, alive: true }],
      ball: { x: 114, y: 56, vx: 0, vy: -200, r: BALL_R },
    }));
    const hit = engine.update(aimed, still);
    expect(hit.score).toBe(10);
    expect(hit.level).toBe(2);
    expect(hit.phase).toBe("ready");
    expect(hit.bricks.filter((brick) => brick.alive)).toHaveLength(40);

    const paddle = withState((current) => ({
      ...current,
      phase: "playing",
      ball: { x: current.paddle.x + current.paddle.w, y: current.paddle.y - 1, vx: 10, vy: 160, r: BALL_R },
    }));
    const reflected = engine.update(paddle, still);
    expect(reflected.ball.vy).toBeLessThan(0);
    expect(reflected.ball.vx).toBeGreaterThan(0);
  });

  it("loses a life at the bottom, clears three levels, and keeps a two-hit brick", () => {
    const miss = withState((current) => ({
      ...current,
      phase: "playing",
      lives: 2,
      ball: { ...current.ball, x: 40, y: BREAKOUT_H - 1, vx: 0, vy: 80 },
    }));
    const lost = engine.update(miss, still);
    expect(lost.lives).toBe(1);
    expect(lost.phase).toBe("ready");

    const lastLife = withState((current) => ({
      ...current,
      phase: "playing",
      lives: 1,
      ball: { ...current.ball, x: 40, y: BREAKOUT_H - 1, vx: 0, vy: 80 },
    }));
    expect(engine.update(lastLife, still).phase).toBe("over");

    const level3 = engine.initialize();
    const tough = level3.bricks.filter((brick) => brick.hp === 2);
    expect(tough).toHaveLength(0);
    const toThird = withState((current) => ({
      ...current,
      level: 2,
      phase: "playing",
      bricks: current.bricks.map((brick) => ({ ...brick, alive: false })),
    }));
    const third = engine.update(toThird, still);
    expect(third.level).toBe(3);
    expect(third.bricks.filter((brick) => brick.hp === 2)).toHaveLength(8);
    const sturdy = withState((current) => ({
      ...current,
      phase: "playing",
      level: 3,
      bricks: [
        { x: 100, y: 40, w: 28, h: 12, hp: 2, alive: true },
        { x: 10, y: 80, w: 28, h: 12, hp: 1, alive: true },
      ],
      ball: { x: 114, y: 64, vx: 0, vy: -500, r: BALL_R },
    }));
    const chipped = engine.update(sturdy, still);
    expect(chipped.score).toBe(10);
    expect(chipped.bricks[0]).toMatchObject({ hp: 1, alive: true });
    expect(chipped.phase).toBe("playing");

    const finishing = withState((current) => ({
      ...current,
      level: 3,
      phase: "playing",
      bricks: [{ x: 100, y: 40, w: 28, h: 12, hp: 1, alive: true }],
      ball: { x: 114, y: 56, vx: 0, vy: -200, r: BALL_R },
    }));
    const won = engine.update(finishing, still);
    expect(won.phase).toBe("won");
    expect(won.score).toBe(10);
    expect(engine.suspended(won)).toBe(true);
  });

  it("pauses and resumes without moving the ball", () => {
    let state = engine.input(engine.initialize(), { kind: "launch" });
    const y = state.ball.y;
    state = engine.pause(state, true);
    expect(engine.update(state, { kind: "held", dir: 1 })).toBe(state);
    state = engine.input(state, { kind: "pause" });
    expect(state.phase).toBe("playing");
    const clock = advanceRealtime(engine, { state, accumulatorMs: 0 }, BREAKOUT_STEP_MS, still);
    expect(clock.state.ball.y).not.toBe(y);
    const restored = engine.deserialize(engine.serialize(clock.state));
    expect(restored.score).toBe(clock.state.score);
    expect(restored.ball.x).toBeCloseTo(clock.state.ball.x, 5);
  });

  it("builds a wider second level and stays inside the world width", () => {
    const first = engine.initialize();
    expect(first.bricks.every((brick) => brick.x >= 0 && brick.x + brick.w <= BREAKOUT_W)).toBe(true);
    const second = withState((current) => ({ ...current, level: 1, phase: "playing", bricks: current.bricks.map((brick) => ({ ...brick, alive: false })) }));
    const advanced = engine.update(second, still);
    expect(advanced.level).toBe(2);
    expect(advanced.phase).toBe("ready");
    expect(advanced.bricks.filter((brick) => brick.alive)).toHaveLength(40);
  });
});
