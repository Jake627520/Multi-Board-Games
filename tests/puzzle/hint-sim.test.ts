import { describe, expect, it } from "vitest";
import { createMinesweeperEngine } from "../../src/games/minesweeper/engine";
import { createSudokuEngine } from "../../src/games/sudoku/engine";

describe("hint simulation", () => {
  it("finishes beginner minesweeper and a sudoku by hints", () => {
    const mine = createMinesweeperEngine();
    for (const seed of [1, 2, 3, 11, 99]) {
      let state = mine.initialize({ difficulty: "beginner", seed });
      state = mine.input(state, { type: "reveal", row: 0, col: 0 });
      let steps = 0;
      while (!mine.complete(state) && state.status !== "lost" && steps < 200) {
        const next = mine.input(state, { type: "hint" });
        if (next === state) break;
        state = next;
        steps += 1;
      }
      const hiddenSafe = state.cells.filter((cell) => !cell.mine && !cell.revealed).length;
      expect({ seed, steps, status: state.status, hiddenSafe, message: state.message }).toMatchObject({
        status: "won",
        hiddenSafe: 0,
      });
    }
    const sudoku = createSudokuEngine();
    for (const seed of [1, 8, 13, 21]) {
      let state = sudoku.initialize({ seed });
      let steps = 0;
      while (!sudoku.complete(state) && steps < 90) {
        const next = sudoku.input(state, { type: "hint" });
        if (next === state) break;
        state = next;
        steps += 1;
      }
      expect(sudoku.complete(state), `sudoku seed ${seed} after ${steps}`).toBe(true);
    }
  });
});
