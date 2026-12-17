import { afterEach, describe, expect, it } from "vitest";
import { hasAutosave } from "../../src/core/persistence/autosave";
import { listSaves } from "../../src/core/persistence/local-storage";
import { hasPuzzleProgress } from "../../src/core/puzzle/storage";
import {
  arcadeSaveKey,
  clearArcadeSave,
  hasArcadeProgress,
  readArcadeSave,
  readArcadeStats,
  writeArcadeSave,
  writeArcadeStats,
  type ArcadeStats,
} from "../../src/core/realtime/storage";

afterEach(() => {
  window.localStorage.clear();
});

describe("arcade storage", () => {
  it("keeps arcade progress out of board saves, autosave, replay, and puzzle progress", () => {
    expect(writeArcadeSave("tetris", JSON.stringify({ score: 4 }), { started: true, completed: false })).toBe(true);
    const save = readArcadeSave("tetris");
    expect(save?.gameId).toBe("tetris");
    expect(save?.started).toBe(true);
    expect(hasArcadeProgress("tetris")).toBe(true);
    expect(hasPuzzleProgress("tetris")).toBe(false);
    expect(hasAutosave("tetris")).toBe(false);
    expect(listSaves("tetris")).toEqual([]);
    expect(window.localStorage.getItem(arcadeSaveKey("tetris"))).toContain("arcade-v1");
    expect(window.localStorage.getItem("mbg-save:tetris")).toBeNull();
    expect(window.localStorage.getItem("mbg-autosave:tetris")).toBeNull();
    expect(window.localStorage.getItem("mbg-puzzle:tetris")).toBeNull();
  });

  it("does not treat a finished snapshot or a foreign game id as resumable", () => {
    writeArcadeSave("snake", "{\"score\":1}", { started: true, completed: true });
    expect(hasArcadeProgress("snake")).toBe(false);
    expect(readArcadeSave("snake")?.completed).toBe(true);

    window.localStorage.setItem(
      arcadeSaveKey("breakout"),
      JSON.stringify({ format: "arcade-v1", gameId: "tetris", state: "{}", started: true, completed: false, savedAt: "x" }),
    );
    expect(readArcadeSave("breakout")).toBeNull();
    expect(hasArcadeProgress("breakout")).toBe(false);
    clearArcadeSave("snake");
    expect(readArcadeSave("snake")).toBeNull();
  });

  it("round-trips statistics without using the board save list", () => {
    const stats: ArcadeStats = { format: "arcade-stats-v1", gameId: "pong", plays: 3, wins: 1, bestScore: 7 };
    expect(writeArcadeStats(stats)).toBe(true);
    expect(readArcadeStats("pong")).toEqual(stats);
    expect(listSaves()).toEqual([]);
    expect(readArcadeStats("tetris").plays).toBe(0);
  });
});
