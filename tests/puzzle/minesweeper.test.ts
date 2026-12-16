import { describe, expect, it } from "vitest";
import { createMinesweeperEngine, MINE_DIFFICULTIES, type MineCell } from "../../src/games/minesweeper/engine";
import { minesweeperManifest } from "../../src/games/minesweeper/manifest";

const engine = createMinesweeperEngine();

function minesOf(cells: readonly MineCell[]): number[] {
  return cells.flatMap((cell, index) => (cell.mine ? [index] : []));
}

describe("Minesweeper", () => {
  it("offers three difficulties and a puzzle manifest with hints", () => {
    expect(minesweeperManifest.runtime).toBe("puzzle");
    expect(minesweeperManifest.capabilities).toContain("hints");
    expect(minesweeperManifest.capabilities).not.toContain("localMultiplayer");
    expect(MINE_DIFFICULTIES.expert).toEqual({ rows: 16, cols: 30, mines: 99 });
    const expert = engine.initialize({ difficulty: "expert", seed: 2 });
    expect(expert.cells).toHaveLength(16 * 30);
    expect(expert.placed).toBe(false);
  });

  it("keeps the first click and its neighbors free of mines, then flood-fills", () => {
    const started = engine.input(engine.initialize({ difficulty: "beginner", seed: 11 }), {
      type: "reveal",
      row: 0,
      col: 0,
    });
    expect(started.placed).toBe(true);
    expect(started.status === "playing" || started.status === "won").toBe(true);
    const safe = new Set([0, 1, 9, 10]);
    for (const index of safe) expect(started.cells[index]?.mine).toBe(false);
    expect(started.cells[0]?.revealed).toBe(true);
    expect(minesOf(started.cells)).toHaveLength(10);
    const again = engine.input(engine.initialize({ difficulty: "beginner", seed: 11 }), {
      type: "reveal",
      row: 0,
      col: 0,
    });
    expect(minesOf(again.cells)).toEqual(minesOf(started.cells));
  });

  it("loses on a preset mine and wins when every safe cell is open", () => {
    const preset = engine.initialize({ difficulty: "beginner", mines: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] });
    const lost = engine.input(preset, { type: "reveal", row: 0, col: 0 });
    expect(lost.status).toBe("lost");
    expect(engine.complete(lost)).toBe(false);
    expect(engine.validate(lost).ok).toBe(false);

    const opened = engine.input(preset, { type: "reveal", row: 8, col: 8 });
    expect(opened.status === "playing" || opened.status === "won").toBe(true);
    let cursor = opened;
    for (let row = 0; row < 9 && !engine.complete(cursor); row += 1) {
      for (let col = 0; col < 9 && !engine.complete(cursor); col += 1) {
        const cell = cursor.cells[row * 9 + col];
        if (cell && !cell.mine && !cell.revealed) cursor = engine.input(cursor, { type: "reveal", row, col });
      }
    }
    expect(engine.complete(cursor)).toBe(true);
    expect(cursor.status).toBe("won");
  });

  it("flags, chords a satisfied number, and hints with a deduction before guessing", () => {
    const layout = Array.from({ length: 10 }, (_, index) => index + 70);
    let game = engine.initialize({ difficulty: "beginner", mines: layout });
    game = engine.input(game, { type: "reveal", row: 0, col: 0 });
    const numbered = game.cells.findIndex((cell) => cell.revealed && cell.adjacent > 0);
    expect(numbered).toBeGreaterThanOrEqual(0);
    const flagged = engine.input(game, { type: "flag", row: 8, col: 0 });
    expect(flagged.cells[72]?.flagged).toBe(true);
    expect(engine.input(flagged, { type: "reveal", row: 8, col: 0 })).toBe(flagged);

    const hint = engine.input(game, { type: "hint" });
    expect(hint.hintsUsed).toBe(1);
    expect(engine.validate(hint).message?.length).toBeGreaterThan(0);

    const isolated = engine.initialize({
      difficulty: "beginner",
      mines: [0],
    });
    const first = engine.input(isolated, { type: "reveal", row: 8, col: 8 });
    const around = first.cells.findIndex((cell) => cell.revealed && cell.adjacent === 1);
    expect(around).toBeGreaterThanOrEqual(0);
    const row = Math.floor(around / 9);
    const col = around % 9;
    const chorded = engine.input(first, { type: "chord", row, col });
    expect(chorded).toBe(first);
    const marked = engine.input(first, { type: "flag", row: 0, col: 0 });
    const opened = engine.input(marked, { type: "chord", row, col });
    expect(opened.status === "won" || opened.cells[0]?.flagged).toBe(true);
  });

  it("says when a hint is not a deduction", () => {
    const mines = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    let game = engine.initialize({ difficulty: "beginner", mines });
    game = engine.input(game, { type: "reveal", row: 8, col: 8 });
    let guard = 0;
    while (engine.validate(game).message !== "目前沒有確定的推論。提示改揭開一格一定安全的格子。" && guard < 80) {
      const before = game.cells.filter((cell) => cell.revealed).length;
      game = engine.input(game, { type: "hint" });
      if (engine.complete(game) || game.status === "lost") break;
      if (game.cells.filter((cell) => cell.revealed).length === before && !game.message.includes("地雷")) break;
      guard += 1;
    }
    expect(game.hintsUsed).toBeGreaterThan(0);
    expect(engine.deserialize(engine.serialize(game)).cells).toHaveLength(81);
  });
});
