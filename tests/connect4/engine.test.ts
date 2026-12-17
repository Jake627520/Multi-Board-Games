import { describe, expect, it } from "vitest";
import { GameSession } from "../../src/core/game/session";
import { ReplayManager } from "../../src/core/persistence/replay-manager";
import { SaveManager } from "../../src/core/persistence/save-manager";
import { createConnect4Engine } from "../../src/games/connect4/engine";
import { connect4Manifest } from "../../src/games/connect4/manifest";
import { createGameRegistry } from "../../src/games/registry";
import { createPluginRegistry } from "../../src/games/plugins";

describe("Connect Four engine, save, and replay", () => {
  it("registers a turn-based plugin after reversi", async () => {
    const engine = createConnect4Engine();
    expect(engine.id).toBe("connect4");
    expect(engine.name).toBe("四子棋");
    expect(engine.boardSize).toBe("7 × 6");
    expect(engine.latinName).toBe("Connect Four");
    expect(engine.description).toBe(connect4Manifest.description);
    expect(engine.accent).toBe("accent");

    const plugins = createPluginRegistry();
    expect(plugins.listManifests().map((manifest) => manifest.id)).toEqual([
      "xiangqi",
      "gomoku",
      "banqi",
      "reversi",
      "connect4",
      "chinese-checkers",
      "jungle",
      "chess",
      "go",
      "junqi",
      "2048",
      "minesweeper",
      "sudoku",
      "memory",
      "wordle",
      "tetris",
      "snake",
      "breakout",
      "pong",
    ]);
    expect(createGameRegistry().get("connect4")?.name).toBe("四子棋");
    const loaded = await plugins.load("connect4");
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(loaded.runtime.kind).toBe("turn-based");
  });

  it("undoes a drop, and save/load plus replay reproduce the stack", () => {
    const engine = createConnect4Engine();
    const session = new GameSession(engine);
    session.move({ row: 5, col: 3 }, "d");
    session.move({ row: 4, col: 3 }, "d");
    expect(session.getState().board[5][3]).toBe("red");
    expect(session.getState().board[4][3]).toBe("black");

    const undone = session.undo();
    expect(undone.board[4][3]).toBeNull();
    expect(undone.board[5][3]).toBe("red");
    expect(session.getCurrentPlayer()).toBe("black");

    session.move({ row: 4, col: 3 }, "d");
    const raw = new SaveManager().save(session, engine);
    const restored = new GameSession(engine);
    new SaveManager().load(raw, restored, engine);
    expect(restored.getState().board[4][3]).toBe("black");
    expect(restored.getHistory()).toHaveLength(2);

    const replayManager = new ReplayManager();
    const replay = replayManager.loadReplay(replayManager.createReplay(restored, engine), engine);
    expect(replay.stepTo(0).board[5][3]).toBeNull();
    expect(replay.stepTo(1).board[5][3]).toBe("red");
    expect(replay.stepTo(2).board[4][3]).toBe("black");
  });
});
