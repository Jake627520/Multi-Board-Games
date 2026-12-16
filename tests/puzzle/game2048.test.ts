import { describe, expect, it } from "vitest";
import { create2048Engine, type Game2048State } from "../../src/games/2048/engine";
import { game2048Manifest } from "../../src/games/2048/manifest";

const engine = create2048Engine();

function state(partial: Partial<Game2048State> & Pick<Game2048State, "board">): Game2048State {
  return {
    score: 0,
    phase: "playing",
    achieved: false,
    continued: false,
    rng: 1,
    undo: [],
    ...partial,
  };
}

describe("2048", () => {
  it("declares a puzzle manifest and does not implement board-game methods", () => {
    expect(game2048Manifest.runtime).toBe("puzzle");
    expect(game2048Manifest.capabilities).toEqual(["singlePlayer", "ai", "save", "undo", "offline"]);
    expect("getLegalMoves" in engine).toBe(false);
    expect("getCurrentPlayer" in engine).toBe(false);
  });

  it("starts with two tiles and a deterministic board for the same seed", () => {
    const first = engine.initialize({ seed: 7 });
    const second = engine.initialize({ seed: 7 });
    expect(first.board.filter((value) => value !== 0)).toHaveLength(2);
    expect(first.board.every((value) => value === 0 || value === 2 || value === 4)).toBe(true);
    expect(second).toEqual(first);
    expect(engine.complete(first)).toBe(false);
  });

  it("merges a line once per tile and scores the new tile", () => {
    const row = state({ board: [2, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
    const moved = engine.input(row, { type: "move", direction: "left" });
    expect(moved.board.slice(0, 4)).toEqual([4, 4, 0, 0]);
    expect(moved.score).toBe(8);
    expect(moved.board.filter((value) => value !== 0).length).toBe(3);
    expect(moved.undo).toHaveLength(1);
  });

  it("does not merge twice in one slide and does not change the board on a no-op", () => {
    const stacked = state({ board: [4, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
    const left = engine.input(stacked, { type: "move", direction: "left" });
    expect(left.board[0]).toBe(4);
    expect(left.board[1]).toBe(4);
    expect(left.score).toBe(4);

    const stuck = state({ board: [2, 4, 8, 16, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
    expect(engine.input(stuck, { type: "move", direction: "left" })).toBe(stuck);
  });

  it("undoes a move and can continue after 2048", () => {
    const almost = state({
      board: [1024, 1024, 2, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8],
    });
    const won = engine.input(almost, { type: "move", direction: "left" });
    expect(won.board[0]).toBe(2048);
    expect(won.achieved).toBe(true);
    expect(won.phase === "won" || won.phase === "lost").toBe(true);
    expect(engine.complete(won)).toBe(true);
    const undone = engine.input(won, { type: "undo" });
    expect(undone.board[0]).toBe(1024);
    expect(engine.complete(undone)).toBe(false);

    if (won.phase === "won") {
      expect(engine.suggest?.(won)).toEqual({ type: "continue" });
      const continued = engine.input(won, { type: "continue" });
      expect(continued.continued).toBe(true);
      expect(engine.complete(continued)).toBe(false);
      expect(engine.input(won, { type: "move", direction: "down" })).toBe(won);
    }
  });

  it("suggests a move that actually changes the board", () => {
    const current = engine.initialize({ seed: 3 });
    const suggestion = engine.suggest?.(current);
    expect(suggestion?.type).toBe("move");
    if (suggestion?.type !== "move") return;
    expect(engine.input(current, suggestion)).not.toBe(current);
  });

  it("round-trips a save and rejects a broken payload", () => {
    const current = engine.input(engine.initialize({ seed: 4 }), { type: "move", direction: "left" });
    expect(engine.deserialize(engine.serialize(current))).toEqual(current);
    expect(() => engine.deserialize("{}")).toThrow(/Invalid 2048 save/);
  });
});
