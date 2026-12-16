import { describe, expect, it } from "vitest";
import { GameSession } from "../../src/core/game/session";
import { ReplayManager } from "../../src/core/persistence/replay-manager";
import { SaveManager } from "../../src/core/persistence/save-manager";
import { createJungleEngine } from "../../src/games/jungle/engine";
import { jungleManifest } from "../../src/games/jungle/manifest";
import { createPluginRegistry } from "../../src/games/plugins";
import { createGameRegistry } from "../../src/games/registry";

describe("Jungle engine, save, and replay", () => {
  it("registers a turn-based plugin", async () => {
    const engine = createJungleEngine();
    expect(engine.id).toBe("jungle");
    expect(engine.name).toBe("鬥獸棋");
    expect(engine.boardSize).toBe("7 × 9");
    expect(engine.latinName).toBe("Jungle");
    expect(engine.description).toBe(jungleManifest.description);
    expect(engine.accent).toBe("ink");
    expect(createGameRegistry().get("jungle")?.name).toBe("鬥獸棋");
    const loaded = await createPluginRegistry().load("jungle");
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(loaded.runtime.kind).toBe("turn-based");
  });

  it("undoes a step, and save/load plus replay reproduce it", () => {
    const engine = createJungleEngine();
    const session = new GameSession(engine);
    const move = { from: { row: 0, col: 0 }, to: { row: 1, col: 0 } };
    session.move(move, "虎 0,0-1,0");
    expect(session.getState().board[1][0]?.animal).toBe("tiger");
    expect(session.getHistory()[0]?.player).toBe("black");

    const undone = session.undo();
    expect(undone.board[1][0]).toBeNull();
    expect(undone.board[0][0]?.animal).toBe("tiger");

    session.move(move, "虎 0,0-1,0");
    const raw = new SaveManager().save(session, engine);
    const restored = new GameSession(engine);
    new SaveManager().load(raw, restored, engine);
    expect(restored.getState().board[1][0]?.animal).toBe("tiger");

    const replayManager = new ReplayManager();
    const replay = replayManager.loadReplay(replayManager.createReplay(restored, engine), engine);
    expect(replay.stepTo(0).board[0][0]?.animal).toBe("tiger");
    expect(replay.stepTo(1).board[1][0]?.animal).toBe("tiger");
    expect(replay.stepTo(1).board[0][0]).toBeNull();
  });
});
