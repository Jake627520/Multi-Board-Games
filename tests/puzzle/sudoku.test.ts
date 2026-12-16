import { describe, expect, it } from "vitest";
import { countSolutions, createSudokuEngine, generateSudoku, sudokuConflicts } from "../../src/games/sudoku/engine";
import { sudokuManifest } from "../../src/games/sudoku/manifest";

const engine = createSudokuEngine();

function filledValid(grid: readonly number[]): boolean {
  return countSolutions(grid, 2) === 1 && grid.every((value) => value >= 1 && value <= 9);
}

describe("Sudoku", () => {
  it("generates a unique puzzle and can count a second solution", () => {
    expect(sudokuManifest.capabilities).toEqual(["singlePlayer", "save", "undo", "hints", "offline"]);
    const generated = generateSudoku(21);
    expect(countSolutions(generated.puzzle, 2)).toBe(1);
    expect(filledValid(generated.solution)).toBe(true);
    expect(generated.puzzle.filter((value) => value !== 0).length).toBeLessThanOrEqual(81);
    expect(generated.puzzle.filter((value) => value !== 0).length).toBeGreaterThanOrEqual(36);

    const ambiguous = generated.solution.slice();
    const pattern = findDeadlyPattern(generated.solution);
    expect(pattern).not.toBeNull();
    if (!pattern) return;
    for (const index of pattern) ambiguous[index] = 0;
    expect(countSolutions(ambiguous, 2)).toBe(2);
  });

  it("rejects duplicate digits, notes a candidate, undoes, and hints a legal digit", () => {
    const puzzle = engine.initialize({ seed: 8 });
    expect(countSolutions(puzzle.grid, 2)).toBe(1);
    const editable = puzzle.grid.findIndex((value, index) => value === 0 && !puzzle.given[index]);
    expect(editable).toBeGreaterThanOrEqual(0);
    const noted = engine.input(puzzle, { type: "note", index: editable, digit: 5 });
    expect(noted.notes[editable]! & (1 << 5)).not.toBe(0);
    const undone = engine.input(noted, { type: "undo" });
    expect(undone.notes[editable]).toBe(0);

    const given = puzzle.given.findIndex(Boolean);
    expect(engine.input(puzzle, { type: "digit", index: given, digit: 9 })).toBe(puzzle);

    const wrong = puzzle.solution[editable] === 1 ? 2 : 1;
    const conflict = engine.input(puzzle, { type: "digit", index: editable, digit: wrong, now: 50 });
    const marks = sudokuConflicts(conflict.grid);
    if (marks.some(Boolean)) expect(engine.validate(conflict).ok).toBe(false);

    const hinted = engine.input(puzzle, { type: "hint", now: 60 });
    expect(hinted.hintsUsed).toBe(1);
    const changed = hinted.grid.findIndex((value, index) => value !== puzzle.grid[index]);
    expect(hinted.grid[changed]).toBe(puzzle.solution[changed]);
    expect(engine.validate(hinted).message?.length).toBeGreaterThan(0);
  });

  it("accepts the stored solution and rejects a full wrong grid", () => {
    const puzzle = engine.initialize({ seed: 13 });
    const solved = { ...puzzle, grid: puzzle.solution.slice(), finishedAt: 10 };
    expect(engine.complete(solved)).toBe(true);
    expect(engine.validate(solved).ok).toBe(true);

    const wrong = puzzle.solution.slice();
    const hole = puzzle.grid.findIndex((value) => value === 0);
    wrong[hole] = ((puzzle.solution[hole] ?? 1) % 9) + 1;
    const broken = { ...puzzle, grid: wrong };
    expect(engine.complete(broken)).toBe(false);
    expect(engine.deserialize(engine.serialize(puzzle)).seed).toBe(puzzle.seed);
  });
});

function findDeadlyPattern(solution: readonly number[]): number[] | null {
  for (let rowA = 0; rowA < 9; rowA += 1) {
    for (let rowB = rowA + 1; rowB < 9; rowB += 1) {
      for (let colA = 0; colA < 9; colA += 1) {
        for (let colB = colA + 1; colB < 9; colB += 1) {
          const boxA = Math.floor(rowA / 3) * 3 + Math.floor(colA / 3);
          const boxB = Math.floor(rowA / 3) * 3 + Math.floor(colB / 3);
          const boxC = Math.floor(rowB / 3) * 3 + Math.floor(colA / 3);
          const boxD = Math.floor(rowB / 3) * 3 + Math.floor(colB / 3);
          if (new Set([boxA, boxB, boxC, boxD]).size !== 2) continue;
          const a = solution[rowA * 9 + colA];
          const b = solution[rowA * 9 + colB];
          const c = solution[rowB * 9 + colA];
          const d = solution[rowB * 9 + colB];
          if (a !== d || b !== c || a === b) continue;
          return [rowA * 9 + colA, rowA * 9 + colB, rowB * 9 + colA, rowB * 9 + colB];
        }
      }
    }
  }
  return null;
}
