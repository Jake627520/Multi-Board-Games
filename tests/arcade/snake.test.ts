import { describe, expect, it } from "vitest";
import { createSnakeEngine, SNAKE_BASE_EVERY, SNAKE_MIN_EVERY, type SnakeState } from "../../src/games/snake/engine";

const engine = createSnakeEngine();
const held = { kind: "held" } as const;

function step(state: SnakeState, times = 1): SnakeState {
  let next = state;
  for (let i = 0; i < times; i += 1) next = engine.update(next, held);
  return next;
}

function atMove(state: SnakeState): SnakeState {
  return step(state, state.moveEvery - state.ticks);
}

describe("snake", () => {
  it("eats the opening food, grows, and speeds up without placing food on the snake", () => {
    let state = engine.initialize({ seed: 5 });
    expect(state.food).toEqual({ row: 8, col: 10 });
    expect(state.snakes[0]?.cells).toHaveLength(3);
    state = step(state, SNAKE_BASE_EVERY * 7);
    expect(state.snakes[0]?.score).toBe(1);
    expect(state.snakes[0]?.cells).toHaveLength(4);
    expect(state.moveEvery).toBe(SNAKE_BASE_EVERY - 1);
    const food = state.food;
    expect(food).not.toBeNull();
    expect(state.snakes[0]?.cells.some((cell) => cell.row === food?.row && cell.col === food?.col)).toBe(false);
    const again = engine.initialize({ seed: 5 });
    expect(step(again, SNAKE_BASE_EVERY * 7).food).toEqual(food);
  });

  it("turns, ignores a reversal, and hits a wall", () => {
    let state = engine.initialize({ seed: 1 });
    state = engine.input(state, { kind: "turn", player: 0, dir: "left" });
    expect(state.snakes[0]?.queued).toBe("right");
    state = engine.input(state, { kind: "turn", player: 0, dir: "up" });
    state = atMove(state);
    expect(state.snakes[0]?.dir).toBe("up");
    expect(state.snakes[0]?.cells[0]).toEqual({ row: 7, col: 3 });

    let crashing = engine.initialize({ seed: 1 });
    for (let guard = 0; guard < 40 && crashing.phase === "playing"; guard += 1) crashing = atMove(crashing);
    expect(crashing.phase).toBe("over");
    expect(crashing.snakes[0]?.alive).toBe(false);
    expect(crashing.snakes[0]?.score).toBeGreaterThanOrEqual(1);
  });

  it("lets a snake enter the cell its tail just left, and dies on its own body", () => {
    const chase = engine.deserialize(
      JSON.stringify({
        ...JSON.parse(engine.serialize(engine.initialize({ seed: 1 }))),
        ticks: SNAKE_BASE_EVERY - 1,
        food: { row: 0, col: 0 },
        snakes: [
          {
            cells: [
              { row: 5, col: 5 },
              { row: 5, col: 4 },
              { row: 6, col: 4 },
              { row: 6, col: 5 },
            ],
            dir: "right",
            queued: "down",
            alive: true,
            score: 0,
            grow: 0,
          },
        ],
      }),
    );
    const lived = engine.update(chase, held);
    expect(lived.phase).toBe("playing");
    expect(lived.snakes[0]?.cells[0]).toEqual({ row: 6, col: 5 });

    const crash = engine.deserialize(
      JSON.stringify({
        ...JSON.parse(engine.serialize(chase)),
        snakes: [
          {
            cells: [
              { row: 5, col: 5 },
              { row: 5, col: 4 },
              { row: 6, col: 4 },
              { row: 6, col: 5 },
              { row: 6, col: 6 },
              { row: 5, col: 6 },
            ],
            dir: "right",
            queued: "down",
            alive: true,
            score: 0,
            grow: 0,
          },
        ],
      }),
    );
    expect(engine.update(crash, held).phase).toBe("over");
  });

  it("resolves two snakes on the same tick, including a head-on cell", () => {
    const base = engine.initialize({ seed: 3, mode: "versus" });
    const body = (cells: { row: number; col: number }[], dir: "left" | "right") => ({
      cells,
      dir,
      queued: dir,
      alive: true,
      score: 0,
      grow: 0,
    });
    const headOn = engine.deserialize(
      JSON.stringify({
        ...JSON.parse(engine.serialize(base)),
        ticks: base.moveEvery - 1,
        food: { row: 1, col: 1 },
        snakes: [
          body([{ row: 5, col: 4 }, { row: 5, col: 3 }, { row: 5, col: 2 }], "right"),
          body([{ row: 5, col: 6 }, { row: 5, col: 7 }, { row: 5, col: 8 }], "left"),
        ],
      }),
    );
    const both = engine.update(headOn, held);
    expect(both.phase).toBe("over");
    expect(both.winner).toBeNull();
    expect(both.snakes.every((snake) => !snake.alive)).toBe(true);

    const bite = engine.initialize({ seed: 1, mode: "versus", preset: "bite" });
    expect(bite.food).toEqual({ row: 8, col: 4 });
    const eaten = step(bite, SNAKE_BASE_EVERY);
    expect(eaten.snakes[0]?.score).toBe(1);
    expect(eaten.snakes[1]?.alive).toBe(true);
  });

  it("pauses and resumes without moving, and the interval floors at the minimum", () => {
    let state = engine.initialize({ seed: 1 });
    state = engine.pause(state, true);
    expect(engine.update(state, held)).toBe(state);
    expect(engine.suspended(state)).toBe(true);
    state = engine.input(state, { kind: "pause" });
    expect(state.phase).toBe("playing");
    const fast = engine.deserialize(JSON.stringify({ ...JSON.parse(engine.serialize(state)), foods: 20, moveEvery: 3 }));
    expect(fast.moveEvery).toBe(SNAKE_MIN_EVERY);
    const restored = engine.deserialize(engine.serialize(state));
    expect(restored).toEqual(state);
  });
});
