import { describe, expect, it } from "vitest";
import { GameSession } from "../../src/core/game/session";
import { SaveManager } from "../../src/core/persistence/save-manager";
import { ReplayManager } from "../../src/core/persistence/replay-manager";
import { createGameRegistry } from "../../src/games/registry";
import { createReversiEngine } from "../../src/games/reversi/engine";
import { reversiManifest } from "../../src/games/reversi/manifest";
import { createPluginRegistry } from "../../src/games/plugins";
import { boardFrom } from "./fixtures";

describe("Reversi engine, save, and replay", () => {
  it("registers a turn-based plugin whose presentation matches the engine", async () => {
    const engine = createReversiEngine();
    expect(engine.id).toBe("reversi");
    expect(engine.name).toBe("黑白棋");
    expect(engine.boardSize).toBe("8 × 8");
    expect(engine.latinName).toBe("Reversi");
    expect(engine.description).toBe(reversiManifest.description);
    expect(engine.accent).toBe("gold");

    const registry = createGameRegistry();
    expect(registry.get("reversi")?.name).toBe("黑白棋");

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
    expect(plugins.getManifest("reversi")?.runtime).toBe("turn-based");
    const loaded = await plugins.load("reversi");
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(loaded.runtime.kind).toBe("turn-based");
  });

  it("undoes a flip, and save/load plus replay reproduce it", () => {
    const engine = createReversiEngine();
    const session = new GameSession(engine);
    session.move({ type: "place", row: 3, col: 2 }, "c4");

    expect(session.getState().board[3][2]).toBe("black");
    expect(session.getState().board[3][3]).toBe("black");
    expect(session.getHistory()).toHaveLength(1);
    expect(session.getHistory()[0]?.player).toBe("black");

    const undone = session.undo();
    expect(undone.board[3][2]).toBeNull();
    expect(undone.board[3][3]).toBe("white");
    expect(session.getCurrentPlayer()).toBe("black");
    expect(session.getHistory()).toHaveLength(0);

    session.move({ type: "place", row: 3, col: 2 }, "c4");
    const raw = new SaveManager().save(session, engine);
    const restored = new GameSession(engine);
    new SaveManager().load(raw, restored, engine);
    expect(restored.getState().board[3][3]).toBe("black");
    expect(restored.getHistory()).toHaveLength(1);

    const replayManager = new ReplayManager();
    const replay = replayManager.loadReplay(replayManager.createReplay(restored, engine), engine);
    expect(replay.stepTo(0).board[3][2]).toBeNull();
    expect(replay.stepTo(0).board[3][3]).toBe("white");
    expect(replay.stepTo(1).board[3][2]).toBe("black");
    expect(replay.stepTo(1).board[3][3]).toBe("black");
  });

  it("records a pass so undo returns to the side that could not move", () => {
    const engine = createReversiEngine();
    const opening = engine.createInitialState();
    const stuck = {
      ...opening,
      board: boardFrom([
        "WWWWWWWW",
        "B.......",
        "........",
        "........",
        "........",
        "........",
        "........",
        "........",
      ]),
    };
    const session = new GameSession(engine);
    session.loadState(stuck);
    expect(engine.getLegalMoves(session.getState())).toEqual([{ type: "pass" }]);

    session.move({ type: "pass" }, "虛手");
    expect(session.getCurrentPlayer()).toBe("white");
    expect(session.getHistory()[0]?.notation).toBe("虛手");

    session.undo();
    expect(session.getCurrentPlayer()).toBe("black");
    expect(session.getState().board[1][0]).toBe("black");
  });
});
