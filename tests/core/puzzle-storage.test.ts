import { afterEach, describe, expect, it } from "vitest";
import { hasAutosave } from "../../src/core/persistence/autosave";
import { listSaves } from "../../src/core/persistence/local-storage";
import {
  clearPuzzleSave,
  hasPuzzleProgress,
  puzzleSaveKey,
  readPuzzleSave,
  readPuzzleStats,
  writePuzzleSave,
  writePuzzleStats,
  type PuzzleStats,
} from "../../src/core/puzzle/storage";

afterEach(() => {
  window.localStorage.clear();
});

describe("puzzle storage", () => {
  it("keeps puzzle progress out of board saves, autosave, and replay", () => {
    expect(
      writePuzzleSave("2048", JSON.stringify({ score: 4 }), { started: true, completed: false }),
    ).toBe(true);
    const save = readPuzzleSave("2048");
    expect(save?.gameId).toBe("2048");
    expect(save?.started).toBe(true);
    expect(hasPuzzleProgress("2048")).toBe(true);
    expect(hasAutosave("2048")).toBe(false);
    expect(listSaves("2048")).toEqual([]);
    expect(window.localStorage.getItem(puzzleSaveKey("2048"))).toContain("puzzle-v1");
    expect(window.localStorage.getItem("mbg-save:2048")).toBeNull();
    expect(window.localStorage.getItem("mbg-autosave:2048")).toBeNull();
  });

  it("does not treat a finished snapshot or a foreign game id as resumable", () => {
    writePuzzleSave("sudoku", "{\"grid\":[]}", { started: true, completed: true });
    expect(hasPuzzleProgress("sudoku")).toBe(false);
    expect(readPuzzleSave("sudoku")?.completed).toBe(true);

    window.localStorage.setItem(
      puzzleSaveKey("wordle"),
      JSON.stringify({ format: "puzzle-v1", gameId: "2048", state: "{}", started: true, completed: false, savedAt: "x" }),
    );
    expect(readPuzzleSave("wordle")).toBeNull();
    expect(hasPuzzleProgress("wordle")).toBe(false);
    clearPuzzleSave("sudoku");
    expect(readPuzzleSave("sudoku")).toBeNull();
  });

  it("round-trips statistics without using the board save list", () => {
    const stats: PuzzleStats = {
      format: "puzzle-stats-v1",
      gameId: "minesweeper",
      plays: 2,
      wins: 1,
      bestTimeMs: 12000,
      byDifficulty: { beginner: { plays: 2, wins: 1, bestTimeMs: 12000 } },
      records: [{ at: "2026-12-16T00:00:00.000Z", label: "beginner", won: true, timeMs: 12000 }],
    };
    expect(writePuzzleStats(stats)).toBe(true);
    expect(readPuzzleStats("minesweeper")).toEqual(stats);
    expect(listSaves()).toEqual([]);
    expect(readPuzzleStats("memory").plays).toBe(0);
  });
});
