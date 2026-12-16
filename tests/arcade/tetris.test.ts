import { describe, expect, it } from "vitest";
import { advanceRealtime } from "../../src/core/realtime/loop";
import { createTetrisEngine, gravitySteps, TETRIS_COLS, TETRIS_IDLE, TETRIS_ROWS } from "../../src/games/tetris/engine";

const engine = createTetrisEngine();

function cell(frameCells: readonly number[], row: number, col: number): number {
  return frameCells[row * TETRIS_COLS + col] ?? 0;
}

describe("tetris", () => {
  it("deals the same sequence from the same seed and keeps seven pieces in a bag", () => {
    const left = engine.initialize({ seed: 7 });
    const right = engine.initialize({ seed: 7 });
    expect(engine.render(left)).toEqual(engine.render(right));
    const well = left.wells[0];
    expect(well).toBeTruthy();
    if (!well?.active) throw new Error("expected a spawned piece");
    const firstBag = [well.active.id, well.next, ...well.bag];
    expect(firstBag).toHaveLength(7);
    expect(new Set(firstBag).size).toBe(7);
    const seen = new Set<string>(firstBag);
    let state = left;
    for (let i = 0; i < 7 && state.phase === "playing" && state.wells[0]?.active; i += 1) {
      seen.add(state.wells[0]?.active?.id ?? "");
      state = engine.input(state, { kind: "tap", player: 0, action: "hard" });
    }
    expect(seen.size).toBe(7);
  });

  it("moves, refuses a wall, rotates, and locks an O on the floor", () => {
    let state = engine.initialize({ seed: 3, piece: "O" });
    const startCol = state.wells[0]?.active?.col;
    state = engine.input(state, { kind: "tap", player: 0, action: "left" });
    expect(state.wells[0]?.active?.col).toBe((startCol ?? 0) - 1);
    for (let i = 0; i < 8; i += 1) state = engine.input(state, { kind: "tap", player: 0, action: "left" });
    expect(state.wells[0]?.active?.col).toBe(0);
    const rotated = engine.input(state, { kind: "tap", player: 0, action: "rotate" });
    expect(engine.render(rotated).wells[0]?.cells).toEqual(engine.render(state).wells[0]?.cells);
    state = engine.input(state, { kind: "tap", player: 0, action: "hard" });
    const painted = engine.render(state).wells[0]?.cells ?? [];
    expect(cell(painted, TETRIS_ROWS - 1, 0)).not.toBe(0);
    expect(cell(painted, TETRIS_ROWS - 1, 1)).not.toBe(0);
    expect(cell(painted, TETRIS_ROWS - 2, 0)).not.toBe(0);
    expect(state.wells[0]?.score).toBe(18 * 2);
    expect(state.wells[0]?.lines).toBe(0);
  });

  it("clears one line on the practice layout and four lines send three garbage rows", () => {
    const practice = engine.initialize({ seed: 1, preset: "line" });
    const cleared = engine.input(practice, { kind: "tap", player: 0, action: "hard" });
    expect(cleared.wells[0]?.lines).toBe(1);
    expect(cleared.wells[0]?.score).toBe(104);
    expect(cleared.phase).toBe("playing");

    const versus = engine.initialize({ seed: 1, mode: "versus", preset: "tetris" });
    const swept = engine.input(versus, { kind: "tap", player: 0, action: "hard" });
    expect(swept.wells[0]?.lines).toBe(4);
    expect(swept.wells[0]?.score).toBe(812);
    const opponent = swept.wells[1]?.cells ?? [];
    for (const row of [17, 18, 19]) {
      const filled = opponent.slice(row * TETRIS_COLS, (row + 1) * TETRIS_COLS).filter((value) => value !== 0);
      expect(filled).toHaveLength(TETRIS_COLS - 1);
    }
    expect(swept.wells[1]?.alive).toBe(true);
  });

  it("drops on a fixed gravity interval, speeds up after ten lines, and soft-drops faster", () => {
    expect(gravitySteps(1)).toBe(48);
    expect(gravitySteps(2)).toBe(43);
    expect(gravitySteps(10)).toBe(4);
    let state = engine.initialize({ seed: 4, piece: "T" });
    const row = state.wells[0]?.active?.row ?? 0;
    for (let i = 0; i < 47; i += 1) state = engine.update(state, TETRIS_IDLE);
    expect(state.wells[0]?.active?.row).toBe(row);
    state = engine.update(state, TETRIS_IDLE);
    expect(state.wells[0]?.active?.row).toBe(row + 1);

    let soft = engine.initialize({ seed: 4, piece: "T" });
    soft = engine.update(soft, { kind: "held", soft: [true, false] });
    soft = engine.update(soft, { kind: "held", soft: [true, false] });
    expect(soft.wells[0]?.active?.row).toBe(row + 1);
    expect(soft.wells[0]?.score).toBe(1);
  });

  it("pauses, resumes, and ends when the stack reaches the top", () => {
    let state = engine.initialize({ seed: 1, piece: "I" });
    state = engine.pause(state, true);
    const paused = state;
    expect(engine.suspended(paused)).toBe(true);
    expect(engine.update(paused, TETRIS_IDLE)).toBe(paused);
    expect(engine.input(paused, { kind: "tap", player: 0, action: "left" })).toBe(paused);
    state = engine.pause(paused, false);
    expect(state.phase).toBe("playing");
    expect(engine.input(state, { kind: "tap", player: 0, action: "pause" }).phase).toBe("paused");

    const topped = engine.initialize({ seed: 1, preset: "top" });
    expect(topped.phase).toBe("over");
    expect(engine.suspended(topped)).toBe(true);
    expect(engine.pause(topped, false).phase).toBe("over");
  });

  it("round-trips a save and does not move the second player in a solo game", () => {
    let state = engine.initialize({ seed: 9, mode: "versus", piece: "J" });
    state = engine.input(state, { kind: "tap", player: 1, action: "right" });
    expect(state.wells[1]?.active?.col).toBe((engine.initialize({ seed: 9, mode: "versus", piece: "J" }).wells[1]?.active?.col ?? 0) + 1);
    const restored = engine.deserialize(engine.serialize(state));
    expect(restored).toEqual(state);
    const solo = engine.initialize({ seed: 9, piece: "J" });
    expect(engine.input(solo, { kind: "tap", player: 1, action: "right" })).toBe(solo);
    expect(() => engine.deserialize("{")).toThrow();
  });

  it("does not let a long frame simulate more than the catch-up cap", () => {
    const state = engine.initialize({ seed: 1, piece: "I" });
    const clock = advanceRealtime(engine, { state, accumulatorMs: 0 }, 60_000, TETRIS_IDLE);
    expect(clock.state.tick - state.tick).toBeLessThanOrEqual(5);
  });
});
