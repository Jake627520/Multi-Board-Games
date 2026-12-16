import { describe, expect, it } from "vitest";
import { GameSession } from "../../src/core/game/session";
import { ReplayManager } from "../../src/core/persistence/replay-manager";
import { SaveManager } from "../../src/core/persistence/save-manager";
import { cellId } from "../../src/games/chinese-checkers/board";
import { createChineseCheckersEngine } from "../../src/games/chinese-checkers/engine";
import { chineseCheckersManifest } from "../../src/games/chinese-checkers/manifest";
import { createPluginRegistry } from "../../src/games/plugins";
import { createGameRegistry } from "../../src/games/registry";

describe("Chinese Checkers engine, save, and replay", () => {
  it("registers a turn-based plugin", async () => {
    const engine = createChineseCheckersEngine();
    expect(engine.id).toBe("chinese-checkers");
    expect(engine.name).toBe("跳棋");
    expect(engine.boardSize).toBe("121 洞");
    expect(engine.latinName).toBe("Chinese Checkers");
    expect(engine.description).toBe(chineseCheckersManifest.description);
    expect(engine.accent).toBe("jade");
    expect(createGameRegistry().get("chinese-checkers")?.name).toBe("跳棋");
    const loaded = await createPluginRegistry().load("chinese-checkers");
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(loaded.runtime.kind).toBe("turn-based");
  });

  it("undoes a step, and save/load plus replay reproduce it", () => {
    const engine = createChineseCheckersEngine();
    const session = new GameSession(engine);
    const from = cellId(13, 0)!;
    const to = cellId(12, 4)!;
    session.move({ from, to, path: [to] }, "13,0-12,4");
    expect(session.getState().holes[to]).toBe("red");
    expect(session.getHistory()[0]?.player).toBe("red");

    const undone = session.undo();
    expect(undone.holes[to]).toBeNull();
    expect(undone.holes[from]).toBe("red");
    expect(session.getHistory()).toHaveLength(0);

    session.move({ from, to, path: [to] }, "13,0-12,4");
    const raw = new SaveManager().save(session, engine);
    const restored = new GameSession(engine);
    new SaveManager().load(raw, restored, engine);
    expect(restored.getState().holes[to]).toBe("red");

    const replayManager = new ReplayManager();
    const replay = replayManager.loadReplay(replayManager.createReplay(restored, engine), engine);
    expect(replay.stepTo(0).holes[from]).toBe("red");
    expect(replay.stepTo(1).holes[to]).toBe("red");
    expect(replay.stepTo(1).holes[from]).toBeNull();
  });
});
