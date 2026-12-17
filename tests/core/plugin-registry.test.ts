import { describe, expect, it, vi } from "vitest";
import type { GameEngine } from "../../src/core/game/types";
import { PluginRegistry } from "../../src/core/plugin/registry";
import type { PluginManifest } from "../../src/core/plugin/manifest";
import { createBanqiEngine } from "../../src/games/banqi/engine";
import { banqiManifest } from "../../src/games/banqi/manifest";
import { createGomokuEngine } from "../../src/games/gomoku/engine";
import { gomokuManifest } from "../../src/games/gomoku/manifest";
import { createXiangqiEngine } from "../../src/games/xiangqi/engine";
import { xiangqiManifest } from "../../src/games/xiangqi/manifest";
import { createGameRegistry } from "../../src/games/registry";
import { createPluginRegistry } from "../../src/games/plugins";

function asEngine<State, Move, ViewState>(
  engine: GameEngine<State, Move, ViewState>,
): GameEngine<unknown, unknown, unknown> {
  return engine as GameEngine<unknown, unknown, unknown>;
}

describe("Plugin registry", () => {
  it("lists manifests in registration order and resolves a game", () => {
    const registry = new PluginRegistry();
    registry.register({
      manifest: xiangqiManifest,
      load: () => Promise.resolve(asEngine(createXiangqiEngine())),
    });
    registry.register({
      manifest: gomokuManifest,
      load: () => Promise.resolve(asEngine(createGomokuEngine())),
    });

    expect(registry.listManifests().map((manifest) => manifest.id)).toEqual(["xiangqi", "gomoku"]);
    expect(registry.getManifest("xiangqi")?.name).toBe("中國象棋");
    expect(registry.resolve("xiangqi")?.manifest.runtime).toBe("turn-based");
    expect(registry.getManifest("banqi")).toBeUndefined();
    expect(registry.resolve("banqi")).toBeUndefined();
    expect(registry.getLoadState("xiangqi")).toEqual({ status: "idle" });
  });

  it("rejects a duplicate id and an invalid manifest without keeping either", () => {
    const registry = new PluginRegistry();
    registry.register({
      manifest: xiangqiManifest,
      load: () => Promise.resolve(asEngine(createXiangqiEngine())),
    });

    expect(() =>
      registry.register({
        manifest: xiangqiManifest,
        load: () => Promise.resolve(asEngine(createXiangqiEngine())),
      }),
    ).toThrow("Plugin already registered: xiangqi");

    expect(() =>
      registry.register({
        manifest: { ...gomokuManifest, version: "nope" } as PluginManifest,
        load: () => Promise.resolve(asEngine(createGomokuEngine())),
      }),
    ).toThrow(/Invalid version/);

    expect(registry.listManifests().map((manifest) => manifest.id)).toEqual(["xiangqi"]);
  });

  it("returns a failure for an unknown id instead of throwing", async () => {
    const registry = new PluginRegistry();
    const outcome = await registry.load("xiangqi");
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.error.message).toBe("Plugin not registered: xiangqi");
  });

  it("selects turn-based for xiangqi and gomoku, and hidden-info for banqi", async () => {
    const registry = createPluginRegistry();
    const engines = createGameRegistry().list();
    const manifests = registry.listManifests();
    expect(
      manifests.filter((manifest) => manifest.runtime === "turn-based" || manifest.runtime === "hidden-info").map((manifest) => manifest.id),
    ).toEqual(engines.map((engine) => engine.id));
    expect(manifests.filter((manifest) => manifest.runtime === "puzzle").map((manifest) => manifest.id)).toEqual([
      "2048",
      "minesweeper",
      "sudoku",
      "memory",
      "wordle",
    ]);
    expect(manifests.filter((manifest) => manifest.runtime === "realtime").map((manifest) => manifest.id)).toEqual([
      "tetris",
      "snake",
      "breakout",
      "pong",
    ]);

    for (const manifest of manifests) {
      if (manifest.runtime === "puzzle" || manifest.runtime === "realtime") {
        expect(engines.some((engine) => engine.id === manifest.id)).toBe(false);
        continue;
      }
      const engine = engines.find((candidate) => candidate.id === manifest.id);
      expect(engine?.name).toBe(manifest.name);
      expect(engine?.latinName).toBe(manifest.latinName);
      expect(engine?.description).toBe(manifest.description);
      expect(engine?.descriptionEn).toBe(manifest.descriptionEn);
      expect(engine?.boardSize).toBe(manifest.boardSize);
      expect(engine?.accent).toBe(manifest.accent);
    }

    const xiangqi = await registry.load("xiangqi");
    const gomoku = await registry.load("gomoku");
    const banqi = await registry.load("banqi");
    const reversi = await registry.load("reversi");
    const connect4 = await registry.load("connect4");
    const checkers = await registry.load("chinese-checkers");
    const jungle = await registry.load("jungle");
    expect(xiangqi.ok && xiangqi.runtime.kind).toBe("turn-based");
    expect(gomoku.ok && gomoku.runtime.kind).toBe("turn-based");
    expect(banqi.ok && banqi.runtime.kind).toBe("hidden-info");
    expect(reversi.ok && reversi.runtime.kind).toBe("turn-based");
    expect(connect4.ok && connect4.runtime.kind).toBe("turn-based");
    expect(checkers.ok && checkers.runtime.kind).toBe("turn-based");
    expect(jungle.ok && jungle.runtime.kind).toBe("turn-based");
    expect(registry.getLoadState("banqi")?.status).toBe("ready");
  });

  it("loads a puzzle engine and a realtime engine, and rejects the wrong engine kind", async () => {
    const puzzle = {
      id: "2048" as const,
      name: "2048",
      initialize: () => ({ n: 1 }),
      input: (state: { n: number }) => state,
      validate: () => ({ ok: true }),
      complete: () => false,
      serialize: () => "{}",
      deserialize: () => ({ n: 1 }),
    };
    const loadPuzzle = vi.fn(() => Promise.resolve(puzzle));
    const puzzleRegistry = new PluginRegistry();
    puzzleRegistry.register({
      manifest: { ...xiangqiManifest, id: "2048", name: "2048", runtime: "puzzle", category: "puzzle" },
      load: loadPuzzle,
    });
    const loaded = await puzzleRegistry.load("2048");
    expect(loadPuzzle).toHaveBeenCalledOnce();
    expect(loaded.ok).toBe(true);
    if (loaded.ok && loaded.runtime.kind === "puzzle") {
      expect(loaded.runtime.engine.initialize()).toEqual({ n: 1 });
      expect("getLegalMoves" in loaded.runtime.engine).toBe(false);
    }

    const realtime = {
      id: "pong" as const,
      name: "乒乓球",
      stepMs: 16,
      initialize: () => ({ n: 1 }),
      input: (state: { n: number }) => state,
      update: (state: { n: number }) => state,
      render: (state: { n: number }) => state,
      pause: (state: { n: number }) => state,
      suspended: () => false,
      serialize: () => "{}",
      deserialize: () => ({ n: 1 }),
    };
    const loadRealtime = vi.fn(() => Promise.resolve(realtime));
    const realtimeRegistry = new PluginRegistry();
    realtimeRegistry.register({
      manifest: { ...xiangqiManifest, id: "pong", name: "乒乓球", runtime: "realtime", category: "arcade" },
      load: loadRealtime,
    });
    const realtimeLoaded = await realtimeRegistry.load("pong");
    expect(loadRealtime).toHaveBeenCalledOnce();
    expect(realtimeLoaded.ok).toBe(true);
    if (realtimeLoaded.ok && realtimeLoaded.runtime.kind === "realtime") {
      expect(realtimeLoaded.runtime.engine.initialize()).toEqual({ n: 1 });
      expect("getLegalMoves" in realtimeLoaded.runtime.engine).toBe(false);
    }

    const loadWrong = vi.fn(() => Promise.resolve(asEngine(createXiangqiEngine())));
    const wrongRegistry = new PluginRegistry();
    wrongRegistry.register({
      manifest: { ...xiangqiManifest, runtime: "realtime" },
      load: loadWrong,
    });
    const outcome = await wrongRegistry.load("xiangqi");
    expect(loadWrong).toHaveBeenCalledOnce();
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.error.message).toContain("did not provide a realtime engine");
    expect(wrongRegistry.getLoadState("xiangqi")?.status).toBe("failed");
  });

  it("rejects a puzzle manifest whose loader returns a board engine", async () => {
    const load = vi.fn(() => Promise.resolve(asEngine(createXiangqiEngine())));
    const registry = new PluginRegistry();
    registry.register({
      manifest: { ...xiangqiManifest, runtime: "puzzle" },
      load,
    });
    const outcome = await registry.load("xiangqi");
    expect(load).toHaveBeenCalledOnce();
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.error.message).toContain("did not provide a puzzle engine");
  });

  it("keeps the other games loadable when one loader throws", async () => {
    const registry = new PluginRegistry();
    registry.register({
      manifest: xiangqiManifest,
      load: () => Promise.resolve(asEngine(createXiangqiEngine())),
    });
    registry.register({
      manifest: gomokuManifest,
      load: () => {
        throw new Error("gomoku exploded");
      },
    });
    registry.register({
      manifest: banqiManifest,
      load: () => Promise.reject(new Error("banqi rejected")),
    });

    const reports = await registry.loadAll();
    expect(reports.map((report) => report.id)).toEqual(["xiangqi", "gomoku", "banqi"]);
    const xiangqi = reports[0]?.outcome;
    const gomoku = reports[1]?.outcome;
    const banqi = reports[2]?.outcome;
    expect(xiangqi?.ok).toBe(true);
    expect(gomoku?.ok).toBe(false);
    if (gomoku && !gomoku.ok) expect(gomoku.error.message).toBe("gomoku exploded");
    expect(banqi?.ok).toBe(false);
    if (banqi && !banqi.ok) expect(banqi.error.message).toBe("banqi rejected");
    expect(registry.listManifests()).toHaveLength(3);
    expect(registry.getManifest("gomoku")?.name).toBe("五子棋");
    expect(registry.getLoadState("xiangqi")?.status).toBe("ready");
    expect(registry.getLoadState("gomoku")?.status).toBe("failed");
  });

  it("caches a success and retries a failure", async () => {
    const registry = new PluginRegistry();
    let calls = 0;
    registry.register({
      manifest: xiangqiManifest,
      load: () => {
        calls += 1;
        if (calls === 1) return Promise.reject(new Error("try again"));
        return Promise.resolve(asEngine(createXiangqiEngine()));
      },
    });

    const failed = await registry.load("xiangqi");
    expect(failed.ok).toBe(false);
    const ready = await registry.load("xiangqi");
    expect(ready.ok).toBe(true);
    await registry.load("xiangqi");
    expect(calls).toBe(2);
    if (!ready.ok) throw new Error("expected xiangqi to load on retry");
    const again = await registry.load("xiangqi");
    if (!again.ok) throw new Error("expected the cached load to stay ready");
    expect(again.runtime).toBe(ready.runtime);
  });

  it("shares one in-flight load of the same game", async () => {
    let resolveLoad: (engine: GameEngine<unknown, unknown, unknown>) => void = () => {};
    const gate = new Promise<GameEngine<unknown, unknown, unknown>>((resolve) => {
      resolveLoad = resolve;
    });
    let calls = 0;
    const registry = new PluginRegistry();
    registry.register({
      manifest: xiangqiManifest,
      load: () => {
        calls += 1;
        return gate;
      },
    });

    const first = registry.load("xiangqi");
    const second = registry.load("xiangqi");
    expect(registry.getLoadState("xiangqi")?.status).toBe("loading");
    expect(calls).toBe(1);
    resolveLoad(asEngine(createXiangqiEngine()));
    const [left, right] = await Promise.all([first, second]);
    if (!left.ok || !right.ok) throw new Error("expected the shared load to succeed");
    expect(left.runtime).toBe(right.runtime);
  });

  it("fails the game when the loaded engine id does not match the manifest", async () => {
    const registry = new PluginRegistry();
    const engine = createXiangqiEngine();
    registry.register({
      manifest: xiangqiManifest,
      load: () => Promise.resolve(asEngine({ ...engine, id: "gomoku" })),
    });
    const outcome = await registry.load("xiangqi");
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.error.message).toContain("gomoku");
  });
});
