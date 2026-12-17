import { describe, expect, it } from "vitest";
import type { ComponentType } from "react";
import type { GameId } from "../../src/core/game/types";
import { PluginRegistry } from "../../src/core/plugin/registry";
import { gomokuManifest } from "../../src/games/gomoku/manifest";
import { createPluginRegistry } from "../../src/games/plugins";
import type { BoardProps } from "../../src/ui/board-props";
import { loadPlayableGame } from "../../src/ui/load-playable-game";

describe("loadPlayableGame", () => {
  it("loads a runtime and a board for each current game", async () => {
    const registry = createPluginRegistry();
    for (const id of [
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
    ] as const) {
      const result = await loadPlayableGame(id, registry);
      expect(result.ok).toBe(true);
      if (!result.ok) continue;
      expect(result.runtime.engine.id).toBe(id);
      const puzzle = id === "2048" || id === "minesweeper" || id === "sudoku" || id === "memory" || id === "wordle";
      const realtime = id === "tetris" || id === "snake" || id === "breakout" || id === "pong";
      const hidden = id === "banqi" || id === "junqi";
      expect(result.runtime.kind).toBe(puzzle ? "puzzle" : realtime ? "realtime" : hidden ? "hidden-info" : "turn-based");
      expect(typeof result.Board).toBe("function");
    }
  });

  it("keeps the next game playable when one board fails to load", async () => {
    const registry = createPluginRegistry();
    const failed = await loadPlayableGame("xiangqi", registry, () => Promise.reject(new Error("board missing")));
    expect(failed.ok).toBe(false);
    if (!failed.ok) expect(failed.error.message).toBe("board missing");

    const gomoku = await loadPlayableGame("gomoku", registry);
    expect(gomoku.ok).toBe(true);
    if (gomoku.ok) expect(gomoku.runtime.kind).toBe("turn-based");
  });

  it("reports the engine failure when the engine and the board both fail", async () => {
    const registry = new PluginRegistry();
    registry.register({
      manifest: gomokuManifest,
      load: () => Promise.reject(new Error("engine down")),
    });
    const boards = (_id: GameId): Promise<ComponentType<BoardProps>> => Promise.reject(new Error("board down"));
    const result = await loadPlayableGame("gomoku", registry, boards);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toBe("engine down");
  });
});
